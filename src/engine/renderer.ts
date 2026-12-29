import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { GameSettings } from '../types/game';

export const isSoftwareGl: boolean = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

let rapierPromise: Promise<typeof RAPIER> | null = null;

export function ensureRapier(): Promise<typeof RAPIER> {
  if (!rapierPromise) {
    rapierPromise = RAPIER.init().then(() => RAPIER);
  }
  return rapierPromise;
}

export function createGameRenderer(container: HTMLElement, settings: GameSettings): THREE.WebGLRenderer {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && settings.quality === 'high',
      powerPreference: 'high-performance',
    });
  } catch {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      failIfMajorPerformanceCaveat: false,
    });
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  const maxDpr = isSoftwareGl ? 1 : settings.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1.25;
  renderer.setPixelRatio(maxDpr);
  renderer.shadowMap.enabled = !isSoftwareGl && settings.quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);
  return renderer;
}

/**
 * Copies uv -> uv1 so Three.js MeshStandardMaterial aoMap samples reliably on procedural geometries.
 */
export function ensureUv1<T extends THREE.BufferGeometry>(geo: T): T {
  const uv = geo.getAttribute('uv');
  if (uv && !geo.getAttribute('uv1')) {
    geo.setAttribute('uv1', uv.clone());
  }
  return geo;
}

/**
 * Applies soft directional shadow settings (PCFSoftShadowMap blur radius, tight frustum, clean bias).
 */
export function configureSoftShadow(
  light: THREE.DirectionalLight,
  halfExtent: number,
  far = 260,
  radius = 4
): void {
  light.castShadow = true;
  const size = isSoftwareGl ? 1024 : 2048;
  light.shadow.mapSize.set(size, size);
  light.shadow.camera.left = -halfExtent;
  light.shadow.camera.right = halfExtent;
  light.shadow.camera.top = halfExtent;
  light.shadow.camera.bottom = -halfExtent;
  light.shadow.camera.near = 1;
  light.shadow.camera.far = far;
  light.shadow.radius = radius;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.035;
}

export function applyStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
    return envTex;
  } catch (err) {
    console.warn('Skipping PMREM environment setup:', err);
    return null;
  }
}

export function disposeSceneResources(scene: THREE.Scene): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of matList) {
        materials.add(m);
        for (const val of Object.values(m)) {
          if (val && (val as THREE.Texture).isTexture && !(val as THREE.Texture).userData?.persistent) {
            textures.add(val as THREE.Texture);
          }
        }
      }
    }
  });

  if (scene.environment && scene.environment.isTexture) {
    textures.add(scene.environment);
  }
  if (scene.background && (scene.background as THREE.Texture).isTexture) {
    textures.add(scene.background as THREE.Texture);
  }

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

export function afterDraw(renderer: THREE.WebGLRenderer, cb: () => void, setTimer: (id: number) => void): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setTimer(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      setTimer(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(cb, 80));
    }
  };
  setTimer(window.setTimeout(poll, 5));
}

export function configureTexture(tex: THREE.CanvasTexture, renderer: THREE.WebGLRenderer, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}
