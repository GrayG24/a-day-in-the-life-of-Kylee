import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { isSoftwareGl } from './renderer';

export interface GradeParams {
  saturation?: number;
  contrast?: number;
  exposure?: number;
  tint?: THREE.Color;
  tintStrength?: number;
  vignette?: number;
  /** Subtle surreal fever-dream chromatic split & gentle warp (0 = off). */
  dreamAmount?: number;
  /** Subtle selective HDR bloom strength (0 = off). */
  bloomStrength?: number;
  bloomThreshold?: number;
  bloomRadius?: number;
}

const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.06 },
    uContrast: { value: 1.04 },
    uExposure: { value: 1.0 },
    uTint: { value: new THREE.Color(0xffffff) },
    uTintStrength: { value: 0.04 },
    uVignette: { value: 0.2 },
    uDream: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uExposure;
    uniform vec3 uTint;
    uniform float uTintStrength;
    uniform float uVignette;
    uniform float uDream;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float dist = length(centered);

      // Gentle breathing UV ripple & chromatic aberration in fever-dream moments
      if (uDream > 0.001) {
        float wave = sin(uv.y * 14.0 + uTime * 2.1) * cos(uv.x * 10.0 - uTime * 1.4);
        uv += vec2(wave, sin(uv.x * 12.0 + uTime * 1.8)) * 0.0038 * uDream;
      }

      vec3 col;
      if (uDream > 0.001) {
        float shift = dist * 0.009 * uDream;
        col.r = texture2D(tDiffuse, uv + centered * shift).r;
        col.g = texture2D(tDiffuse, uv).g;
        col.b = texture2D(tDiffuse, uv - centered * shift).b;
      } else {
        col = texture2D(tDiffuse, uv).rgb;
      }

      col *= uExposure;

      // Saturation around perceptual luma (operating cleanly in post-tonemap display space)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Subtle filmic contrast pivot
      col = (col - 0.5) * uContrast + 0.5;

      // Cinematic color tint grade
      col = mix(col, col * uTint, uTintStrength);

      // Soft lens vignette
      float vig = 1.0 - smoothstep(0.45, 0.96, dist) * uVignette;
      col *= max(0.32, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export interface PostEffectsController {
  render: (elapsed: number) => void;
  resize: (width: number, height: number) => void;
  setGrade: (params: GradeParams) => void;
  dispose: () => void;
}

/**
 * Post-processing pipeline with tightly calibrated HDR selective bloom (threshold > 1.0 so ONLY true
 * glowing emitters bloom — never skies, walls, or white UI-adjacent geometry!), ACES OutputPass,
 * and subtle display-space color grading. Safely falls back to direct render on software WebGL.
 */
export function createPostEffects(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initial: GradeParams = {}
): PostEffectsController {
  if (isSoftwareGl) {
    return {
      render: () => renderer.render(scene, camera),
      resize: () => {},
      setGrade: () => {},
      dispose: () => {},
    };
  }

  const size = new THREE.Vector2();
  renderer.getSize(size);
  const target = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), {
    type: THREE.HalfFloatType,
    samples: 0,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));

  // Strict HDR threshold (> 1.35) & very subtle strength so scenes stay crisp and never wash out!
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, size.x / 2), Math.max(1, size.y / 2)),
    Math.min(0.08, initial.bloomStrength ?? 0.055),
    Math.min(0.26, initial.bloomRadius ?? 0.22),
    Math.max(1.38, initial.bloomThreshold ?? 1.55)
  );
  composer.addPass(bloomPass);

  // Tone-map & encode linear HDR -> sRGB FIRST before display-space color grading
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradePass = new ShaderPass(ColorGradeShader);
  composer.addPass(gradePass);

  const setGrade = (params: GradeParams) => {
    const u = gradePass.uniforms;
    if (params.saturation != null) u.uSaturation.value = params.saturation;
    if (params.contrast != null) u.uContrast.value = params.contrast;
    if (params.exposure != null) u.uExposure.value = params.exposure;
    if (params.tint != null) (u.uTint.value as THREE.Color).copy(params.tint);
    if (params.tintStrength != null) u.uTintStrength.value = params.tintStrength;
    if (params.vignette != null) u.uVignette.value = params.vignette;
    if (params.dreamAmount != null) u.uDream.value = params.dreamAmount;
    if (params.bloomStrength != null) bloomPass.strength = Math.min(0.085, params.bloomStrength * 0.45);
    if (params.bloomThreshold != null) bloomPass.threshold = Math.max(1.42, params.bloomThreshold);
    if (params.bloomRadius != null) bloomPass.radius = Math.min(0.26, params.bloomRadius);
  };
  setGrade(initial);

  return {
    render: (elapsed: number) => {
      gradePass.uniforms.uTime.value = elapsed;
      composer.render();
    },
    resize: (width: number, height: number) => {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      composer.setSize(w, h);
      bloomPass.resolution.set(w / 2, h / 2);
    },
    setGrade,
    dispose: () => {
      bloomPass.dispose();
      target.dispose();
      composer.dispose();
    },
  };
}

/**
 * Realistic soft volumetric light shaft using smooth Fresnel silhouette falloff,
 * soft inverse-square distance dissipation, and subtle wispy atmospheric scatter.
 */
export function createVolumetricBeam(
  color: number,
  topRadius: number,
  bottomRadius: number,
  height: number,
  opacity = 0.08
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 36, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        // Strong grazing-angle fade eliminates hard geometric cone edges
        float facing = abs(dot(n, v));
        float softEdge = pow(facing, 3.2);
        // Smooth inverse fade from light source (top) down to soft air dissipation (bottom)
        float vertFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        // Subtle organic air-haze streak breakup so beam reads as real scattered light
        float streak = 0.84 + 0.16 * sin(vUv.x * 37.699 + vUv.y * 4.5);
        float alpha = uOpacity * softEdge * vertFade * streak;
        // Slight warm bright core transitioning to soft colored outer scatter
        vec3 coreCol = mix(uColor, vec3(1.0), smoothstep(0.65, 1.0, facing) * 0.32);
        gl_FragColor = vec4(coreCol * 0.9, clamp(alpha, 0.0, 0.42));
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
