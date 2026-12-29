import * as THREE from 'three';

export interface CameraShot {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov?: number;
  roll?: number;
  /** Higher values transition snappier; 0 snaps immediately. */
  damp?: number;
  shake?: number;
}

/**
 * Reusable cinematic camera controller supporting smooth wide shots, close-ups,
 * low-angle hero framing, orbits, dollies, dutch tilts, shake, and dynamic FOV shifts.
 */
export class CinematicCamera {
  readonly camera: THREE.PerspectiveCamera;
  private currentPos = new THREE.Vector3();
  private currentLook = new THREE.Vector3();
  private currentFov = 50;
  private currentRoll = 0;
  private shakeIntensity = 0;
  private shakeTime = 0;
  private initialized = false;
  private readonly tmpTarget = new THREE.Vector3();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.currentFov = camera.fov;
  }

  snap(position: THREE.Vector3, lookAt: THREE.Vector3, fov = this.currentFov, roll = 0): void {
    this.currentPos.copy(position);
    this.currentLook.copy(lookAt);
    this.currentFov = fov;
    this.currentRoll = roll;
    this.initialized = true;
    this.applyToCamera(0);
  }

  addShake(amount: number): void {
    this.shakeIntensity = Math.min(2.0, Math.max(this.shakeIntensity, amount));
  }

  /**
   * Smoothly damps toward the requested shot.
   */
  follow(shot: CameraShot, dt: number): void {
    const d = shot.damp ?? 4.5;
    if (!this.initialized || d <= 0) {
      this.currentPos.copy(shot.position);
      this.currentLook.copy(shot.lookAt);
      this.currentFov = shot.fov ?? this.currentFov;
      this.currentRoll = shot.roll ?? 0;
      this.initialized = true;
    } else {
      const safeDt = Math.max(0.0001, dt);
      this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, shot.position.x, d, safeDt);
      this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, shot.position.y, d, safeDt);
      this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, shot.position.z, d, safeDt);

      this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, shot.lookAt.x, d * 1.15, safeDt);
      this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, shot.lookAt.y, d * 1.15, safeDt);
      this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, shot.lookAt.z, d * 1.15, safeDt);

      if (shot.fov != null) {
        this.currentFov = THREE.MathUtils.damp(this.currentFov, shot.fov, d * 0.9, safeDt);
      }
      const targetRoll = shot.roll ?? 0;
      this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, d * 0.9, safeDt);
    }

    if (shot.shake && shot.shake > 0) {
      this.addShake(shot.shake);
    }

    this.applyToCamera(dt);
  }

  /**
   * Smoothly orbits around a focal point.
   */
  orbit(
    center: THREE.Vector3,
    radius: number,
    height: number,
    angleRad: number,
    dt: number,
    opts?: { fov?: number; damp?: number; roll?: number; lookOffsetY?: number; shake?: number }
  ): void {
    this.tmpPos.set(
      center.x + Math.sin(angleRad) * radius,
      center.y + height,
      center.z + Math.cos(angleRad) * radius
    );
    this.tmpTarget.set(center.x, center.y + (opts?.lookOffsetY ?? 1.25), center.z);
    this.follow(
      {
        position: this.tmpPos,
        lookAt: this.tmpTarget,
        fov: opts?.fov,
        damp: opts?.damp ?? 3.8,
        roll: opts?.roll,
        shake: opts?.shake,
      },
      dt
    );
  }

  /**
   * Low-angle hero or close-up framing relative to a subject position and facing yaw.
   */
  frameSubject(
    subjectPos: THREE.Vector3,
    subjectYaw: number,
    localOffset: { right: number; up: number; forward: number },
    lookHeight: number,
    dt: number,
    opts?: { fov?: number; damp?: number; roll?: number; shake?: number }
  ): void {
    const sinY = Math.sin(subjectYaw);
    const cosY = Math.cos(subjectYaw);
    this.tmpPos.set(
      subjectPos.x + sinY * localOffset.forward + cosY * localOffset.right,
      subjectPos.y + localOffset.up,
      subjectPos.z + cosY * localOffset.forward - sinY * localOffset.right
    );
    this.tmpTarget.set(subjectPos.x, subjectPos.y + lookHeight, subjectPos.z);
    this.follow(
      {
        position: this.tmpPos,
        lookAt: this.tmpTarget,
        fov: opts?.fov,
        damp: opts?.damp ?? 4.2,
        roll: opts?.roll,
        shake: opts?.shake,
      },
      dt
    );
  }

  /**
   * Interpolates linearly between two poses (useful for crane/dolly reveals).
   */
  dolly(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    fromLook: THREE.Vector3,
    toLook: THREE.Vector3,
    alpha: number,
    dt: number,
    opts?: { fromFov?: number; toFov?: number; damp?: number; roll?: number }
  ): void {
    const t = THREE.MathUtils.clamp(alpha, 0, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    this.tmpPos.lerpVectors(fromPos, toPos, eased);
    this.tmpTarget.lerpVectors(fromLook, toLook, eased);
    const fov =
      opts?.fromFov != null && opts?.toFov != null
        ? THREE.MathUtils.lerp(opts.fromFov, opts.toFov, eased)
        : opts?.toFov ?? this.currentFov;
    this.follow(
      {
        position: this.tmpPos,
        lookAt: this.tmpTarget,
        fov,
        damp: opts?.damp ?? 6.5,
        roll: opts?.roll,
      },
      dt
    );
  }

  syncFromCamera(): void {
    this.currentPos.copy(this.camera.position);
    this.currentFov = this.camera.fov;
    this.initialized = true;
  }

  private applyToCamera(dt: number): void {
    this.shakeTime += dt * 42;
    let ox = 0;
    let oy = 0;
    let oz = 0;
    if (this.shakeIntensity > 0.002) {
      ox = Math.sin(this.shakeTime * 1.13) * this.shakeIntensity * 0.28;
      oy = Math.cos(this.shakeTime * 1.47) * this.shakeIntensity * 0.22;
      oz = Math.sin(this.shakeTime * 0.91) * this.shakeIntensity * 0.16;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 5.2, Math.max(0.0001, dt));
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.currentPos.x + ox, this.currentPos.y + oy, this.currentPos.z + oz);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    this.tmpUp.set(Math.sin(this.currentRoll), Math.cos(this.currentRoll), 0).normalize();
    this.camera.up.copy(this.tmpUp);
    this.camera.lookAt(this.currentLook);
  }
}
