import * as THREE from 'three';
import {
  createBloomCanTexture,
  createContactShadowTexture,
  createFabricTexture,
  createPBRTextureSet,
  createWoodGrainTexture,
  tileFbm2D,
} from './textures';
import { ensureUv1 } from './renderer';

export type CharacterId =
  | 'kylee'
  | 'crispy'
  | 'bazerk'
  | 'joe'
  | 'justin'
  | 'jd'
  | 'chloe'
  | 'jadih'
  | 'mysterious'
  | 'pedestrian';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turn'
  | 'jump'
  | 'land'
  | 'lookAround'
  | 'talk'
  | 'wave'
  | 'eat'
  | 'impress'
  | 'shock'
  | 'flying'
  | 'fall'
  | 'attack'
  | 'drySpoon'
  | 'sit'
  | 'lookUp'
  | 'blessed';

export interface CharacterAppearanceSpec {
  skinHex: number;
  shirtHex: number;
  sleeveHex: number;
  pantsHex: number;
  shoeHex: number;
  shoeAccent: number;
  soleHex: number;
  hairHex: number;
  browHex: number;
  irisHex: number;
  mouthHex: number;
  allBlackSuit: boolean;
  isCloaked: boolean;
  heightScale: number;
  torsoWidth: number;
  shoulderSpan: number;
  hipWidth: number;
  limbScale: number;
}

/**
 * Single canonical appearance specification reused across EVERY scene, level,
 * lighting condition, and cutscene:
 * - Chloe: BLACK hair (0x101014) everywhere.
 * - Joe: ENTIRELY BLACK outfit (0x08080a) with BROWN hair (0x5a3a24).
 * - JD: Black creator, deep brown skin, crisp dark fade, emerald/black hoodie + gold chain.
 * - Justin: Lean/standard build (NOT overweight), fair skin, casual brown hair, slate-blue crewneck.
 * - Crispy Concords: Backwards cap with peeking hair, mustard hoodie, charcoal joggers.
 * - Bazerk: Taller build, short casual blonde hair, olive tech utility vest + cargo pants.
 * - Kylee: Cohesive original stylized design, layered chestnut waves, coral/cream varsity jacket.
 */
export const CHARACTER_SPECS: Record<Exclude<CharacterId, 'pedestrian'>, CharacterAppearanceSpec> = {
  kylee: {
    skinHex: 0xf2c8a8,
    shirtHex: 0x8fd3f4,
    sleeveHex: 0x8fd3f4,
    pantsHex: 0x3b6796,
    shoeHex: 0xf8fafc,
    shoeAccent: 0x7cc4ee,
    soleHex: 0xf1f5f9,
    hairHex: 0x5c341d,
    browHex: 0x422414,
    irisHex: 0x5c341d,
    mouthHex: 0xb8384e,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 0.96,
    torsoWidth: 0.88,
    shoulderSpan: 0.27,
    hipWidth: 0.94,
    limbScale: 0.88,
  },
  crispy: {
    skinHex: 0xf0c4a0,
    shirtHex: 0xd9921c,
    sleeveHex: 0xbe7a10,
    pantsHex: 0x1f2736,
    shoeHex: 0xf4f5f7,
    shoeAccent: 0xd9921c,
    soleHex: 0xf8fafc,
    hairHex: 0x3b2618,
    browHex: 0x2c1b11,
    irisHex: 0x3b2618,
    mouthHex: 0x7c3430,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.02,
    torsoWidth: 1.04,
    shoulderSpan: 0.31,
    hipWidth: 0.98,
    limbScale: 1.0,
  },
  bazerk: {
    skinHex: 0xeec4a2,
    shirtHex: 0x2c3e34,
    sleeveHex: 0x22262d,
    pantsHex: 0x31363f,
    shoeHex: 0x1b1e24,
    shoeAccent: 0x4b5563,
    soleHex: 0x272b33,
    hairHex: 0xd9b96d,
    browHex: 0x9c7f43,
    irisHex: 0x3b82f6,
    mouthHex: 0x7c3430,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.09,
    torsoWidth: 0.98,
    shoulderSpan: 0.305,
    hipWidth: 0.94,
    limbScale: 0.96,
  },
  joe: {
    skinHex: 0xe5b896,
    shirtHex: 0x070709,
    sleeveHex: 0x070709,
    pantsHex: 0x070709,
    shoeHex: 0x070709,
    shoeAccent: 0x070709,
    soleHex: 0x070709,
    hairHex: 0x5c3c24,
    browHex: 0x452b18,
    irisHex: 0x3d2718,
    mouthHex: 0x7a3430,
    allBlackSuit: true,
    isCloaked: false,
    heightScale: 1.07,
    torsoWidth: 1.03,
    shoulderSpan: 0.315,
    hipWidth: 0.96,
    limbScale: 1.0,
  },
  justin: {
    skinHex: 0xf0c7a8,
    shirtHex: 0x3a6a9b,
    sleeveHex: 0x315c87,
    pantsHex: 0x2b3444,
    shoeHex: 0xe5e7eb,
    shoeAccent: 0x3b6ea5,
    soleHex: 0xf8fafc,
    hairHex: 0x523724,
    browHex: 0x3e281a,
    irisHex: 0x3e281a,
    mouthHex: 0x7c3430,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.0,
    torsoWidth: 0.89,
    shoulderSpan: 0.28,
    hipWidth: 0.88,
    limbScale: 0.89,
  },
  jd: {
    skinHex: 0x4e3020,
    shirtHex: 0x111827,
    sleeveHex: 0x065f46,
    pantsHex: 0x1e2430,
    shoeHex: 0xf8fafc,
    shoeAccent: 0x059669,
    soleHex: 0xf1f5f9,
    hairHex: 0x100d0c,
    browHex: 0x0d0a09,
    irisHex: 0x160f0c,
    mouthHex: 0x422119,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.04,
    torsoWidth: 0.97,
    shoulderSpan: 0.305,
    hipWidth: 0.94,
    limbScale: 0.96,
  },
  chloe: {
    skinHex: 0xf5cfb3,
    shirtHex: 0x8f77e0,
    sleeveHex: 0x7960d0,
    pantsHex: 0xe9e4f5,
    shoeHex: 0xf5f0fa,
    shoeAccent: 0x7960d0,
    soleHex: 0xf8fafc,
    hairHex: 0x0e0e12, // JET BLACK hair — kept black in every scene & lighting
    browHex: 0x101014,
    irisHex: 0x262633,
    mouthHex: 0xbe3a58,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 0.94,
    torsoWidth: 0.85,
    shoulderSpan: 0.26,
    hipWidth: 0.93,
    limbScale: 0.86,
  },
  jadih: {
    skinHex: 0xdba680, // Sun-kissed Vice City tan
    shirtHex: 0xf4f1ea, // Crisp fitted Vice City white tee/muscle shirt
    sleeveHex: 0x4b5d47, // Rugged olive short rolled sleeve trim
    pantsHex: 0x2c425d, // Faded coastal denim jeans
    shoeHex: 0x463426, // Rugged brown leather boots
    shoeAccent: 0x251b14,
    soleHex: 0x1a1714,
    hairHex: 0x3b2618, // Textured cropped dark-brown Vice City fade
    browHex: 0x2a1b11,
    irisHex: 0x4f6d63, // Hazel-green eyes
    mouthHex: 0x7c3b34,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.12, // Tall commanding presence
    torsoWidth: 1.18, // Broad jacked V-taper chest
    shoulderSpan: 0.355, // Wide chad shoulders
    hipWidth: 0.94, // Lean athletic waist/hips
    limbScale: 1.09, // Muscular arms & strong stance
  },
  mysterious: {
    skinHex: 0x211b2a,
    shirtHex: 0x14101c,
    sleeveHex: 0x14101c,
    pantsHex: 0x0f0c16,
    shoeHex: 0x0f0c14,
    shoeAccent: 0x1e1828,
    soleHex: 0x0f0c14,
    hairHex: 0x0e0c12,
    browHex: 0x0e0c12,
    irisHex: 0xfbbf24,
    mouthHex: 0x09070d,
    allBlackSuit: false,
    isCloaked: true,
    heightScale: 1.2,
    torsoWidth: 1.08,
    shoulderSpan: 0.33,
    hipWidth: 1.0,
    limbScale: 1.0,
  },
};

export interface StylizedCharacter {
  root: THREE.Group;
  body: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  eyelids: THREE.Mesh[];
  shadow: THREE.Mesh;
  propHand?: THREE.Object3D;
  spoonGroup?: THREE.Group;
  towelMesh?: THREE.Mesh;
  setExpression: (mood: 'neutral' | 'happy' | 'shock' | 'intense' | 'awkward' | 'blessed') => void;
  setLookTarget: (worldTarget: THREE.Vector3 | null) => void;
  animate: (elapsed: number, state: CharacterAnimState, speed?: number) => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTexture(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

function dampRot(obj: THREE.Object3D, tx: number, ty: number, tz: number, lambda: number, dt: number): void {
  obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, tx, lambda, dt);
  obj.rotation.y = THREE.MathUtils.damp(obj.rotation.y, ty, lambda, dt);
  obj.rotation.z = THREE.MathUtils.damp(obj.rotation.z, tz, lambda, dt);
}

const hairTexCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();
function getHairTextures(renderer: THREE.WebGLRenderer | undefined, baseHex: number, curly = false): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const key = `${baseHex.toString(16)}_${curly ? 'c' : 's'}`;
  const cached = hairTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;

  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = size;
  bmpCanvas.height = size;
  const bCtx = bmpCanvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const dark = base.clone().multiplyScalar(0.62);
  const light = base.clone().lerp(new THREE.Color(0xffffff), 0.16);

  cCtx.fillStyle = `#${base.getHexString()}`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  if (curly) {
    // Rich tight coil/curl texture for afro/textured fades
    for (let i = 0; i < 620; i++) {
      const cx = (i * 73.13) % size;
      const cy = (i * 139.71) % size;
      const r = 4 + (i % 5) * 1.4;
      const shade = i % 3 === 0 ? dark : i % 3 === 1 ? light : base;
      cCtx.strokeStyle = `rgba(${Math.round(shade.r * 255)},${Math.round(shade.g * 255)},${Math.round(shade.b * 255)},0.55)`;
      cCtx.lineWidth = 2.0;
      cCtx.beginPath();
      cCtx.arc(cx, cy, r, (i % 6) * 0.5, (i % 6) * 0.5 + Math.PI * 1.45);
      cCtx.stroke();

      const bv = i % 2 === 0 ? 205 : 62;
      bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.65)`;
      bCtx.lineWidth = 2.2;
      bCtx.beginPath();
      bCtx.arc(cx, cy, r, (i % 6) * 0.5, (i % 6) * 0.5 + Math.PI * 1.45);
      bCtx.stroke();
    }
  } else {
    // Fine vertical brushed hair fiber streaks with root-to-tip sheen
    const grad = cCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `#${dark.getHexString()}`);
    grad.addColorStop(0.28, `#${base.getHexString()}`);
    grad.addColorStop(0.55, `#${light.getHexString()}`);
    grad.addColorStop(1, `#${dark.getHexString()}`);
    cCtx.fillStyle = grad;
    cCtx.globalAlpha = 0.35;
    cCtx.fillRect(0, 0, size, size);
    cCtx.globalAlpha = 1;

    for (let i = 0; i < 360; i++) {
      const x = (i / 360) * size + Math.sin(i * 17.3) * 1.2;
      const w = 1 + (i % 3) * 0.7;
      const col = i % 4 === 0 ? light : i % 2 === 0 ? dark : base;
      cCtx.strokeStyle = `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.38)`;
      cCtx.lineWidth = w;
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.bezierCurveTo(
        x + Math.sin(i * 0.7) * 5,
        size * 0.35,
        x - Math.cos(i * 0.5) * 5,
        size * 0.7,
        x + Math.sin(i * 1.1) * 3,
        size
      );
      cCtx.stroke();

      const bv = i % 3 === 0 ? 198 : 84;
      bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.48)`;
      bCtx.lineWidth = w;
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.bezierCurveTo(
        x + Math.sin(i * 0.7) * 5,
        size * 0.35,
        x - Math.cos(i * 0.5) * 5,
        size * 0.7,
        x + Math.sin(i * 1.1) * 3,
        size
      );
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(curly ? 3 : 2, curly ? 2 : 1);
  map.userData = { persistent: true };
  if (renderer) map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const bump = new THREE.CanvasTexture(bmpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.copy(map.repeat);
  bump.userData = { persistent: true };
  if (renderer) bump.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const out = { map, bump };
  hairTexCache.set(key, out);
  return out;
}

const skinTexCache = new Map<string, THREE.CanvasTexture>();
function getSkinTexture(
  renderer: THREE.WebGLRenderer | undefined,
  skinHex: number,
  options: { hasStubble?: boolean; hasBlush?: boolean } = {}
): THREE.CanvasTexture {
  const key = `${skinHex.toString(16)}_${options.hasStubble ? 'st' : ''}_${options.hasBlush ? 'bl' : ''}`;
  const cached = skinTexCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(skinHex);
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, w, h);

  // Clean exact skin base so face matches ears, nose, neck & eyelids seamlessly!
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, w, h);

  // Extremely subtle natural pore grain only (no dark gradient mismatch!)
  for (let i = 0; i < 600; i++) {
    const px = (i * 97.37) % w;
    const py = (i * 53.89) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,246,0.025)' : 'rgba(80,45,32,0.022)';
    ctx.fillRect(px, py, 2, 2);
  }

  // On Three.js SphereGeometry: +Z faces u = 0.25 (x = 128 on 512px wide canvas), v = 0.5 (y = 128).
  if (options.hasBlush) {
    [103, 153].forEach((bx) => {
      const g = ctx.createRadialGradient(bx, 138, 2, bx, 138, 18);
      g.addColorStop(0, 'rgba(244, 114, 140, 0.28)');
      g.addColorStop(1, 'rgba(244, 114, 140, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(bx - 20, 118, 40, 40);
    });
  }

  if (options.hasStubble) {
    // Subtle clean rugged jaw stubble matching Jadih's exact skin tone (zero muddy patch!)
    const stubGrad = ctx.createRadialGradient(128, 174, 8, 128, 174, 52);
    stubGrad.addColorStop(0, 'rgba(54, 36, 26, 0.22)');
    stubGrad.addColorStop(0.65, 'rgba(54, 36, 26, 0.1)');
    stubGrad.addColorStop(1, 'rgba(54, 36, 26, 0)');
    ctx.fillStyle = stubGrad;
    ctx.fillRect(72, 142, 112, 72);

    for (let i = 0; i < 650; i++) {
      const fx = 82 + ((i * 41.3) % 92);
      const fy = 154 + ((i * 29.7) % 48);
      const dx = (fx - 128) / 46;
      const dy = (fy - 178) / 24;
      if (dx * dx + dy * dy <= 1.0 && !(Math.abs(fx - 128) < 14 && fy > 152 && fy < 164)) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(42,28,20,0.28)' : 'rgba(62,42,30,0.16)';
        ctx.fillRect(fx, fy, 1.2, 1.2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { persistent: true };
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  skinTexCache.set(key, tex);
  return tex;
}

const stripedSweaterCache = new Map<string, THREE.CanvasTexture>();
function getKyleeSweaterTexture(
  renderer: THREE.WebGLRenderer | undefined,
  stripeCount: number
): THREE.CanvasTexture {
  const key = `kylee_sweater_${stripeCount}`;
  const cached = stripedSweaterCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bandH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#93d2f3' : '#f8fafc';
    ctx.fillRect(0, Math.floor(i * bandH), w, Math.ceil(bandH) + 1);
  }

  // Subtle cozy knit-stitch grain across the light blue & white stripes
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(15, 23, 42, 0.045)' : 'rgba(255, 255, 255, 0.08)';
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, y, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { persistent: true };
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  stripedSweaterCache.set(key, tex);
  return tex;
}

const eyeTexCache = new Map<string, THREE.CanvasTexture>();
function getEyeTexture(renderer: THREE.WebGLRenderer | undefined, irisHex: number, isGirl: boolean): THREE.CanvasTexture {
  const key = `${irisHex.toString(16)}_${isGirl ? 'g' : 'b'}`;
  const cached = eyeTexCache.get(key);
  if (cached) return cached;

  // 2:1 equirectangular canvas so circular irises/pupils render 1:1 with ZERO oval distortion!
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // SphereGeometry front pole (+Z) is at u = 0.25 (x = 128), v = 0.5 (y = 128)
  ctx.fillStyle = '#f5f2ee';
  ctx.fillRect(0, 0, w, h);

  const cx = 128;
  const cy = 128;

  // Soft sclera shadow around socket edge
  const scleraShade = ctx.createRadialGradient(cx, cy, 24, cx, cy, 74);
  scleraShade.addColorStop(0, 'rgba(255,255,255,0)');
  scleraShade.addColorStop(0.75, 'rgba(218,200,192,0.18)');
  scleraShade.addColorStop(1, 'rgba(182,158,150,0.45)');
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, w, h);

  // Dark limbal ring
  const irisR = isGirl ? 34 : 29;
  const irisCol = new THREE.Color(irisHex);
  const irisDark = irisCol.clone().multiplyScalar(0.38);
  const irisBright = irisCol.clone().lerp(new THREE.Color(0xffffff), 0.34);

  ctx.beginPath();
  ctx.arc(cx, cy, irisR + 2.8, 0, Math.PI * 2);
  ctx.fillStyle = `#${irisDark.getHexString()}`;
  ctx.fill();

  const irisGrad = ctx.createRadialGradient(cx, cy + 4, 6, cx, cy, irisR);
  irisGrad.addColorStop(0, `#${irisBright.getHexString()}`);
  irisGrad.addColorStop(0.55, `#${irisCol.getHexString()}`);
  irisGrad.addColorStop(1, `#${irisDark.getHexString()}`);
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Radial iris fibers
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
    ctx.lineTo(cx + Math.cos(a) * (irisR - 2), cy + Math.sin(a) * (irisR - 2));
    ctx.stroke();
  }

  // Crisp deep pupil
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.48, 0, Math.PI * 2);
  ctx.fillStyle = '#090a0e';
  ctx.fill();

  // Sharp upper catchlight & tiny soft fill reflection
  ctx.beginPath();
  ctx.arc(cx + irisR * 0.32, cy - irisR * 0.32, irisR * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.26, cy + irisR * 0.24, irisR * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { persistent: true };
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  eyeTexCache.set(key, tex);
  return tex;
}

interface HeadShapeConfig {
  rx: number;
  ry: number;
  rz: number;
  isGirl: boolean;
}

function sculptHeadPoint(ux: number, uy: number, uz: number, cfg: HeadShapeConfig, out: THREE.Vector3): THREE.Vector3 {
  let x = ux * cfg.rx;
  let y = uy * cfg.ry;
  let z = uz * cfg.rz;

  const front = Math.max(0, uz);
  const back = Math.max(0, -uz);

  // Clean, smooth, appealing stylized jaw taper (no lumpy craters or brow bumps!)
  if (uy < 0.04) {
    const jawT = THREE.MathUtils.clamp((0.04 - uy) / 0.96, 0, 1);
    const jawNarrow = cfg.isGirl ? 0.19 : 0.12;
    x *= 1 - jawT * jawT * jawNarrow;
    const chinW = Math.exp(-Math.pow((uy + 0.72) / 0.28, 2)) * Math.pow(front, 2.0);
    z += chinW * 0.008;
  }

  // Very gentle soft cheek fullness
  const cheekW =
    Math.exp(-Math.pow((uy + 0.1) / 0.28, 2)) *
    Math.exp(-Math.pow((Math.abs(ux) - 0.56) / 0.28, 2)) *
    front;
  x += Math.sign(ux) * cheekW * 0.005;
  z += cheekW * 0.004;

  // Soft natural back-of-head rounding
  const backW = Math.exp(-Math.pow((uy - 0.14) / 0.5, 2)) * Math.pow(back, 1.4);
  z -= backW * 0.008;

  return out.set(x, y, z);
}

function sampleHeadFront(tx: number, ty: number, cfg: HeadShapeConfig, offset = 0): THREE.Vector3 {
  const ux = THREE.MathUtils.clamp(tx / cfg.rx, -0.92, 0.92);
  const uy = THREE.MathUtils.clamp(ty / cfg.ry, -0.92, 0.92);
  const uz = Math.sqrt(Math.max(0.02, 1 - ux * ux - uy * uy));
  const p = sculptHeadPoint(ux, uy, uz, cfg, new THREE.Vector3());
  if (offset !== 0) {
    const n = new THREE.Vector3(ux, uy, uz).normalize();
    p.addScaledVector(n, offset);
  }
  return p;
}

function buildSculptedHeadGeo(cfg: HeadShapeConfig): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 36, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const out = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    sculptHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i), cfg, out);
    pos.setXYZ(i, out.x, out.y, out.z);
  }
  geo.computeVertexNormals();
  return ensureUv1(geo);
}

/**
 * Watertight sculpted hair cap conforming strictly outside the head mesh.
 * Smoothly tucks vertices past the hairline into the scalp for a clean, rounded,
 * zero-gap, zero-Z-fight hairline from every camera angle!
 */
function buildSolidHairCap(
  cfg: HeadShapeConfig,
  opts: {
    frontLineY: number;
    backLineY: number;
    sideLineY: number;
    thickness: number;
    topBoost?: number;
    quiffBoost?: number;
    partOffset?: number;
    waveAmp?: number;
    curlyNoise?: boolean;
  }
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 44, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const out = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    sculptHeadPoint(ux, uy, uz, cfg, out);
    norm.set(ux, uy, uz).normalize();

    // Smooth curved hairline transitioning from high forehead -> temples -> low nape
    const frontFactor = THREE.MathUtils.smoothstep(uz, -0.15, 0.45);
    const sideFactor = Math.pow(Math.abs(ux), 1.6);
    const backFactor = THREE.MathUtils.smoothstep(-uz, 0.0, 0.55);

    let lineY = opts.sideLineY * (1 - frontFactor - backFactor) + opts.frontLineY * frontFactor + opts.backLineY * backFactor;
    if (frontFactor + backFactor > 1) {
      lineY = opts.frontLineY * frontFactor + opts.backLineY * backFactor;
    }
    // Slight realistic temple dip behind forehead edge
    const sideDip = sideFactor * Math.max(0, 1 - Math.abs(uz) * 1.4) * -0.08;
    // Slight side-part natural dip for swept styles
    const partDip =
      opts.partOffset != null && uz > 0.35
        ? -Math.abs(ux - opts.partOffset) * 0.055 * frontFactor
        : 0;
    const targetLine = lineY + sideDip + partDip;

    // Smoothly transition from full hair volume down to tucked edge inside skull
    const mask = THREE.MathUtils.smoothstep(uy - targetLine, -0.055, 0.055);
    let rOffset = THREE.MathUtils.lerp(-0.022, opts.thickness, mask);

    if (mask > 0.01) {
      if (opts.topBoost && uy > 0.45) {
        rOffset += opts.topBoost * mask * Math.pow(THREE.MathUtils.smoothstep(uy, 0.45, 0.95), 1.2);
      }
      if (opts.quiffBoost && uy > 0.35 && uz > 0.05) {
        const qW = Math.exp(-Math.pow((uz - 0.56) / 0.32, 2)) * Math.exp(-Math.pow(ux / 0.62, 2));
        rOffset += opts.quiffBoost * qW * mask;
      }
      if (opts.waveAmp) {
        const ang = Math.atan2(ux, uz);
        rOffset += (Math.sin(ang * 14 + uy * 4) * 0.5 + Math.cos(ang * 9 - uy * 6) * 0.5) * opts.waveAmp * mask;
      }
      if (opts.curlyNoise) {
        const n = tileFbm2D(ux * 2.2 + 0.5, uz * 2.2 + uy * 1.7 + 0.5, 5, 3, 29);
        rOffset += (n - 0.35) * 0.036 * mask;
      }
    }

    out.addScaledVector(norm, rOffset);
    pos.setXYZ(i, out.x, out.y, out.z);
  }
  geo.computeVertexNormals();
  return ensureUv1(geo);
}

/**
 * Plush overlapping sculpted hair locks cascading naturally behind the head
 * (smooth solid rounded locks — never a flat plane or flat-topped cylinder!).
 */
function buildLayeredBackHair(
  cfg: HeadShapeConfig,
  hairMat: THREE.Material,
  opts: { length: number; strands: number; thickness: number; waveAmp: number; flare: number }
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < opts.strands; i++) {
    const u = opts.strands > 1 ? i / (opts.strands - 1) : 0.5;
    const ang = THREE.MathUtils.lerp(Math.PI * 0.56, Math.PI * 1.44, u);
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const endDrop = Math.cos((u - 0.5) * Math.PI) * 0.045;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 4; s++) {
      const v = s / 4;
      const spread = 1 + v * opts.flare;
      const wv = Math.sin(v * Math.PI * 2.1 + u * 3.0) * opts.waveAmp;
      const px = sinA * (cfg.rx * 0.94 * spread + Math.abs(sinA) * 0.012);
      const py = THREE.MathUtils.lerp(0.11, 0.11 - opts.length - endDrop, v);
      const pz = cosA * (cfg.rz * 0.95 + v * 0.025) - wv - 0.012;
      pts.push(new THREE.Vector3(px, py, pz));
    }
    const lockGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, opts.thickness, 8, false);
    const lock = new THREE.Mesh(lockGeo, hairMat);
    lock.castShadow = true;
    g.add(lock);
  }
  return g;
}

/**
 * Rich overlapping sculpted curly hair volume (for Joe's curly brown hair, JD's tight curls, etc.)
 * Uses softly perturbed overlapping rounded curl tufts nestled cleanly on a base cap so there is
 * ZERO bowl-cut flatness AND ZERO floating grape spheres!
 */
function buildCurlyHairCluster(
  cfg: HeadShapeConfig,
  baseHex: number,
  opts: {
    count: number;
    minSize: number;
    maxSize: number;
    frontReach: number;
    sideReach: number;
    backReach: number;
    topLift: number;
    seed: number;
    tight?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const baseCol = new THREE.Color(baseHex);
  const singleMat = new THREE.MeshStandardMaterial({
    color: baseCol,
    roughness: 0.66,
    metalness: 0.04,
  });

  const curlGeo = new THREE.IcosahedronGeometry(1, 2);
  const cp = curlGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    const vx = cp.getX(i);
    const vy = cp.getY(i);
    const vz = cp.getZ(i);
    const n = tileFbm2D(vx * 1.4 + 0.5, vz * 1.4 + vy * 0.8 + 0.5, 4, 2, opts.seed);
    const s = 0.86 + n * (opts.tight ? 0.24 : 0.34);
    cp.setXYZ(i, vx * s, vy * s * (opts.tight ? 0.88 : 0.82), vz * s);
  }
  curlGeo.computeVertexNormals();

  // Golden-angle spiral distribution over upper hemisphere of skull for natural lush curl mass!
  const golden = 2.3999632;
  for (let i = 0; i < opts.count; i++) {
    const t = i / Math.max(1, opts.count - 1);
    const theta = Math.acos(1 - t * 1.22); // top -> mid-back/sides
    const phi = i * golden + opts.seed * 0.37;
    const ux = Math.sin(theta) * Math.sin(phi);
    const uy = Math.cos(theta);
    const uz = Math.sin(theta) * Math.cos(phi);

    // Keep front eyebrows & eyes 100% open while allowing rich front curls across upper forehead!
    if (uz > 0.25 && uy < opts.frontReach) continue;
    if (Math.abs(ux) > 0.5 && uy < opts.sideReach) continue;
    if (uz <= -0.1 && uy < opts.backReach) continue;

    const p = sculptHeadPoint(ux, uy, uz, cfg, new THREE.Vector3());
    const n = new THREE.Vector3(ux, uy, uz).normalize();
    const h = Math.sin(i * 19.3 + opts.seed) * 0.5 + 0.5;
    const r = THREE.MathUtils.lerp(opts.minSize, opts.maxSize, h);
    const lift = opts.tight ? 0.01 : opts.topLift * THREE.MathUtils.smoothstep(uy, 0.2, 0.95);
    p.addScaledVector(n, r * 0.34 + 0.008 + lift);

    const mesh = new THREE.Mesh(curlGeo, singleMat);
    mesh.position.copy(p);
    mesh.scale.set(r * (opts.tight ? 1.0 : 1.08), r * 0.88, r * (opts.tight ? 1.0 : 1.12));
    mesh.rotation.set(h * 1.4, phi, (i % 5) * 0.3);
    mesh.castShadow = true;
    g.add(mesh);
  }
  return g;
}

/**
 * Clean sculpted baseball cap with contoured curved visor bill.
 * direction = 1 (forward, +Z) or -1 (backwards, -Z for Crispy).
 */
function buildBaseballCap(
  cfg: HeadShapeConfig,
  crownColor: number,
  brimColor: number,
  direction: 1 | -1
): THREE.Group {
  const g = new THREE.Group();
  const crownMat = new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.78, side: THREE.DoubleSide });
  const brimMat = new THREE.MeshStandardMaterial({ color: brimColor, roughness: 0.72 });

  // Conforming fitted cap crown sitting slightly higher than hair
  const dome = new THREE.Mesh(
    buildSolidHairCap(cfg, {
      frontLineY: 0.34,
      backLineY: 0.08,
      sideLineY: 0.16,
      thickness: 0.036,
      topBoost: 0.034,
    }),
    crownMat
  );
  dome.castShadow = true;
  g.add(dome);

  // Top fabric button
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), brimMat);
  btn.scale.set(1, 0.55, 1);
  btn.position.set(0, cfg.ry + 0.068, -0.012);
  g.add(btn);

  // Curved ExtrudeGeometry baseball cap bill oriented cleanly in direction
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.175, 0);
  brimShape.quadraticCurveTo(-0.165, 0.175, 0, 0.215);
  brimShape.quadraticCurveTo(0.165, 0.175, 0.175, 0);
  brimShape.quadraticCurveTo(0, -0.04, -0.175, 0);

  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  // Curve brim across X like a real fitted visor
  const bp = brimGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const bx = bp.getX(i);
    const by = bp.getY(i);
    const bz = bp.getZ(i);
    const curveDrop = -(bx * bx) * 1.1;
    bp.setZ(i, bz + curveDrop);
    bp.setY(i, by);
  }
  brimGeo.computeVertexNormals();
  brimGeo.rotateX(Math.PI / 2);

  const brim = new THREE.Mesh(brimGeo, brimMat);
  const browAnchorZ = direction === 1 ? cfg.rz * 0.88 : -cfg.rz * 0.86;
  const browAnchorY = direction === 1 ? cfg.ry * 0.44 : cfg.ry * 0.26;
  brim.position.set(0, browAnchorY, browAnchorZ);
  if (direction === -1) {
    brim.rotation.y = Math.PI;
    brim.rotation.x = 0.08;
  } else {
    brim.rotation.x = 0.12;
  }
  brim.castShadow = true;
  g.add(brim);

  return g;
}

function buildSculptedEar(skinMat: THREE.Material, side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
  base.scale.set(0.46, 1.18, 0.78);
  const helix = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 14, Math.PI * 1.45), skinMat);
  helix.rotation.y = Math.PI / 2;
  helix.rotation.z = -0.35;
  helix.scale.set(0.76, 1.18, 0.7);
  helix.position.x = side * 0.006;
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), skinMat);
  lobe.position.set(side * 0.004, -0.032, 0.002);
  g.add(base, helix, lobe);
  g.rotation.y = side * -0.22;
  return g;
}

/**
 * Curved eyebrow arch hugging the exact sculpted forehead contour.
 */
function buildEyebrowArch(
  cfg: HeadShapeConfig,
  side: -1 | 1,
  isGirl: boolean,
  browMat: THREE.Material
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4; // 0 = inner, 1 = outer
    const lx = (t - 0.5) * 0.064;
    const arch = Math.sin(t * Math.PI) * (isGirl ? 0.012 : 0.006) - (t > 0.65 ? (t - 0.65) * 0.01 : 0);
    const wx = side * (0.068 + lx);
    const wy = 0.078 + arch;
    const sp = sampleHeadFront(wx, wy, cfg, 0.0065);
    // Store local to brow pivot at eye center (side*0.068, 0.078, ...)
    pts.push(sp);
  }
  const pivot = sampleHeadFront(side * 0.068, 0.078, cfg, 0.0065);
  const localPts = pts.map((p) => p.clone().sub(pivot));
  const curve = new THREE.CatmullRomCurve3(localPts);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 10, isGirl ? 0.0052 : 0.0074, 6, false),
    browMat
  );
  mesh.position.copy(pivot);
  return mesh;
}

function makeShoe(upperColor: number, accentColor: number, soleColor: number, isAllBlack: boolean): THREE.Group {
  const g = new THREE.Group();
  const soleMat = new THREE.MeshStandardMaterial({
    color: soleColor,
    roughness: isAllBlack ? 0.24 : 0.72,
    metalness: isAllBlack ? 0.12 : 0.0,
  });
  const upperMat = new THREE.MeshStandardMaterial({
    color: upperColor,
    roughness: isAllBlack ? 0.18 : 0.48,
    metalness: isAllBlack ? 0.16 : 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: isAllBlack ? 0.18 : 0.42 });

  // Sculpted sneaker side-profile extruded cleanly along width
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.095, 0);
  soleShape.lineTo(0.165, 0);
  soleShape.quadraticCurveTo(0.2, 0.008, 0.195, 0.036);
  soleShape.lineTo(-0.098, 0.042);
  soleShape.quadraticCurveTo(-0.112, 0.02, -0.095, 0);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.132,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  soleGeo.translate(0, -0.04, -0.066);
  soleGeo.rotateY(-Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.castShadow = true;

  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.09, 0.036);
  upperShape.lineTo(0.175, 0.032);
  upperShape.quadraticCurveTo(0.182, 0.068, 0.11, 0.088);
  upperShape.lineTo(0.03, 0.115);
  upperShape.quadraticCurveTo(-0.03, 0.125, -0.082, 0.115);
  upperShape.quadraticCurveTo(-0.1, 0.075, -0.09, 0.036);
  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.116,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  upperGeo.translate(0, -0.038, -0.058);
  upperGeo.rotateY(-Math.PI / 2);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.castShadow = true;

  // Ankle collar cuff
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.066, 0.018, 8, 14),
    isAllBlack ? upperMat : accentMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.076, -0.012);
  collar.scale.set(0.95, 1.18, 1);

  g.add(sole, upper, collar);

  if (!isAllBlack) {
    // Side swoosh/stripe & twin laces across the sloped vamp
    [-0.07, 0.07].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.13), accentMat);
      stripe.position.set(sx, 0.025, 0.025);
      stripe.rotation.x = -0.18;
      g.add(stripe);
    });
    const laceMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    [0.055, 0.082].forEach((lz, i) => {
      const lace = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.075, 4, 6), laceMat);
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.068 - i * 0.012, lz);
      g.add(lace);
    });
  }
  return g;
}

const CHARACTER_LABELS: Partial<Record<CharacterId, { label: string; accent: string }>> = {
  kylee: { label: 'Kylee', accent: '#f9a8d4' },
  crispy: { label: 'Crispy', accent: '#fde047' },
  bazerk: { label: 'Bazerk', accent: '#fb923c' },
  joe: { label: 'Joe', accent: '#a5b4fc' },
  justin: { label: 'Justin', accent: '#6ee7b7' },
  jd: { label: 'JD', accent: '#7dd3fc' },
  jadih: { label: 'Jadih', accent: '#38bdf8' },
};

function createCharacterNameTag(
  label: string,
  accent: string,
  renderer?: THREE.WebGLRenderer
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 72);
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText(label).width;
    const pillW = Math.min(240, Math.max(96, textWidth + 46));
    const pillH = 48;
    const x = (256 - pillW) / 2;
    const y = (72 - pillH) / 2;
    const r = pillH / 2;

    const drawPill = () => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + pillW - r, y);
      ctx.quadraticCurveTo(x + pillW, y, x + pillW, y + r);
      ctx.quadraticCurveTo(x + pillW, y + pillH, x + pillW - r, y + pillH);
      ctx.lineTo(x + r, y + pillH);
      ctx.quadraticCurveTo(x, y + pillH, x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.fillStyle = 'rgba(24, 10, 30, 0.78)';
    drawPill();
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    drawPill();
    ctx.stroke();

    ctx.fillStyle = '#fff7fa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 37);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  }
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.08, 0.305, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function createCharacter(
  id: CharacterId,
  renderer?: THREE.WebGLRenderer,
  pedestrianColor?: number
): StylizedCharacter {
  const root = new THREE.Group();
  const body = new THREE.Group(); // hip pivot at y = 0.80
  body.position.set(0, 0.8, 0);
  root.add(body);

  const labelInfo = CHARACTER_LABELS[id];
  if (labelInfo) {
    const nameTag = createCharacterNameTag(labelInfo.label, labelInfo.accent, renderer);
    nameTag.position.set(0, 1.48, 0);
    body.add(nameTag);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.46,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  let spec: CharacterAppearanceSpec;
  if (id === 'pedestrian') {
    const skins = [0xf2c8a8, 0xd49c74, 0x8f5b3a, 0x543422, 0xe8ba95];
    const skinHex = skins[Math.abs(pedestrianColor ?? 0) % skins.length];
    const shirtHex = pedestrianColor ?? 0x4b5563;
    spec = {
      skinHex,
      shirtHex,
      sleeveHex: shirtHex,
      pantsHex: 0x2c3442,
      shoeHex: 0x1e2430,
      shoeAccent: 0x6b7280,
      soleHex: 0xe5e7eb,
      hairHex: skinHex === 0x543422 ? 0x120e0c : 0x3b2618,
      browHex: 0x241812,
      irisHex: 0x1f1916,
      mouthHex: 0x6e3230,
      allBlackSuit: false,
      isCloaked: false,
      heightScale: 0.94 + Math.random() * 0.12,
      torsoWidth: 0.92 + Math.random() * 0.08,
      shoulderSpan: 0.285,
      hipWidth: 0.94,
      limbScale: 0.94,
    };
  } else {
    spec = CHARACTER_SPECS[id];
  }

  root.scale.setScalar(spec.heightScale);

  const shirtTex = spec.allBlackSuit
    ? undefined
    : createFabricTexture(renderer, spec.shirtHex, 'knit');
  const pantsTex = spec.allBlackSuit
    ? undefined
    : createFabricTexture(renderer, spec.pantsHex, id === 'kylee' || id === 'justin' ? 'denim' : 'knit');

  const fabricPBR = renderer ? createPBRTextureSet(renderer, 'fabric', 3, 3, 64) : undefined;
  const isGirl = id === 'kylee' || id === 'chloe';
  const headCfg: HeadShapeConfig = {
    rx: isGirl ? 0.194 : 0.2,
    ry: isGirl ? 0.218 : 0.224,
    rz: isGirl ? 0.196 : 0.202,
    isGirl,
  };
  const useFaceTex = isGirl || id === 'jadih';
  const headSkinTex = useFaceTex
    ? getSkinTexture(renderer, spec.skinHex, {
        hasStubble: id === 'jadih',
        hasBlush: isGirl,
      })
    : undefined;
  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.64, metalness: 0.0 });
  const headSkinMat = useFaceTex
    ? new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: headSkinTex,
        roughness: 0.64,
        metalness: 0.0,
      })
    : skinMat;
  const kyleeSweaterTex = id === 'kylee' ? getKyleeSweaterTexture(renderer, 10) : undefined;
  const setSweaterHeightUv = (geo: THREE.BufferGeometry, yOffset: number) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    if (!pos || !uv) return geo;
    for (let i = 0; i < pos.count; i++) {
      uv.setY(i, (pos.getY(i) + yOffset) / 0.605);
    }
    uv.needsUpdate = true;
    return geo;
  };
  const shirtMat = spec.allBlackSuit
    ? new THREE.MeshPhysicalMaterial({
        color: 0x060608,
        roughness: 0.22,
        metalness: 0.14,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    : id === 'kylee'
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: kyleeSweaterTex ?? null,
          normalMap: fabricPBR?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.45, 0.45),
          aoMap: fabricPBR?.aoMap ?? null,
          aoMapIntensity: 0.42,
          roughness: 0.88,
          metalness: 0.0,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: shirtTex ?? null,
          normalMap: fabricPBR?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.35, 0.35),
          aoMap: fabricPBR?.aoMap ?? null,
          aoMapIntensity: 0.45,
          roughness: spec.isCloaked ? 0.92 : 0.78,
          metalness: 0.01,
        });
  const sleeveMat = spec.allBlackSuit
    ? shirtMat
    : id === 'kylee'
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: kyleeSweaterTex ?? null,
          normalMap: fabricPBR?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughness: 0.88,
          metalness: 0.0,
        })
      : new THREE.MeshStandardMaterial({
          color: spec.sleeveHex,
          normalMap: fabricPBR?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughness: spec.isCloaked ? 0.92 : 0.76,
          metalness: 0.01,
        });
  const pantsMat = spec.allBlackSuit
    ? shirtMat
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pantsTex ?? null,
        normalMap: fabricPBR?.normalMap ?? null,
        normalScale: new THREE.Vector2(0.38, 0.38),
        aoMap: fabricPBR?.aoMap ?? null,
        aoMapIntensity: 0.45,
        roughness: 0.84,
        metalness: 0.01,
      });
  const isCurlyHair = id === 'jd' || id === 'joe' || (id === 'pedestrian' && Math.abs(pedestrianColor ?? 0) % 6 === 5);
  // Clean solid satin-matte hair shading — ZERO UV-pinching striped vortex on crown pole!
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairHex,
    roughness: id === 'chloe' || id === 'kylee' ? 0.44 : isCurlyHair ? 0.7 : 0.56,
    metalness: id === 'chloe' || id === 'kylee' ? 0.08 : 0.04,
    side: THREE.DoubleSide,
  });

  // Pelvis / Hips centered at body origin (pleated flared skirt for Chloe, tailored waistband for others)
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1526,
    normalMap: fabricPBR?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    aoMap: fabricPBR?.aoMap ?? null,
    aoMapIntensity: 0.72,
    roughness: 0.92,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const robeTrimMat = new THREE.MeshStandardMaterial({ color: 0x8b6b3e, metalness: 0.55, roughness: 0.42 });

  if (!spec.isCloaked) {
    const hipsGeo =
      id === 'chloe'
        ? new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, -0.22),
              new THREE.Vector2(0.35, -0.2),
              new THREE.Vector2(0.31, -0.06),
              new THREE.Vector2(0.24, 0.06),
              new THREE.Vector2(0.18, 0.14),
            ],
            24
          )
        : new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, -0.09),
              new THREE.Vector2(0.195 * spec.hipWidth, -0.09),
              new THREE.Vector2(0.215 * spec.hipWidth, 0.02),
              new THREE.Vector2(0.198 * spec.hipWidth, 0.115),
              new THREE.Vector2(0.0, 0.115),
            ],
            22
          );
    const hips = new THREE.Mesh(ensureUv1(hipsGeo), pantsMat);
    hips.position.y = 0.02;
    hips.scale.set(1, 1, 0.8);
    hips.castShadow = true;
    hips.receiveShadow = true;
    body.add(hips);

    // Subtle waistband / belt with metal buckle
    const beltMat = new THREE.MeshStandardMaterial({
      color: spec.allBlackSuit ? 0x09090b : id === 'kylee' || id === 'chloe' ? 0xfce7f3 : 0x261c17,
      roughness: spec.allBlackSuit ? 0.2 : 0.55,
      metalness: spec.allBlackSuit ? 0.2 : 0.08,
    });
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.192 * spec.hipWidth, 0.022, 8, 24), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.8, 1);
    belt.position.y = 0.105;
    body.add(belt);
    if (!spec.allBlackSuit && id !== 'crispy' && id !== 'jd') {
      const buckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 0.044, 0.02),
        new THREE.MeshStandardMaterial({ color: id === 'kylee' || id === 'chloe' ? 0xfbbf24 : 0x94a3b8, metalness: 0.85, roughness: 0.25 })
      );
      buckle.position.set(0, 0.105, 0.16 * spec.hipWidth);
      body.add(buckle);
    }
  } else {
    // Mysterious Figure: Full floor-length pleated draped lower robe reaching y = -0.80 (floor level)!
    const lowerRobeGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.49, -0.8),
        new THREE.Vector2(0.44, -0.62),
        new THREE.Vector2(0.36, -0.34),
        new THREE.Vector2(0.28, -0.08),
        new THREE.Vector2(0.24, 0.14),
      ],
      32
    );
    // Add natural vertical drapery folds so it looks like heavy cloth, not a smooth cone!
    const rPos = lowerRobeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const px = rPos.getX(i);
      const py = rPos.getY(i);
      const pz = rPos.getZ(i);
      const ang = Math.atan2(pz, px);
      const amp = (0.14 - py) * 0.042;
      const fold = Math.sin(ang * 9) * amp + Math.cos(ang * 5 + 0.7) * (amp * 0.45);
      const r = Math.hypot(px, pz);
      if (r > 0.01) {
        rPos.setX(i, px + (px / r) * fold);
        rPos.setZ(i, pz + (pz / r) * fold);
      }
    }
    lowerRobeGeo.computeVertexNormals();
    const lowerRobe = new THREE.Mesh(ensureUv1(lowerRobeGeo), robeMat);
    lowerRobe.castShadow = true;
    lowerRobe.receiveShadow = true;

    // Gold embroidered hem trim along bottom edge
    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.018, 8, 32), robeTrimMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = -0.78;

    // Twisted hemp waist rope belt + hanging knotted cords
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb68d54, roughness: 0.9 });
    const ropeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 8, 24), ropeMat);
    ropeBelt.rotation.x = Math.PI / 2;
    ropeBelt.scale.set(1, 0.88, 1);
    ropeBelt.position.y = 0.08;
    const knotCord = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), ropeMat);
    knotCord.position.set(0.08, 0.06, 0.24);
    [-0.03, 0.03].forEach((ox, idx) => {
      const cord = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.28 + idx * 0.07, 4, 8), ropeMat);
      cord.position.set(0.08 + ox, -0.1 - idx * 0.03, 0.26);
      cord.rotation.z = ox * 2.2;
      body.add(cord);
    });
    body.add(lowerRobe, hemTrim, ropeBelt, knotCord);
  }

  // Articulated upper torso / chest group with sculpted LatheGeometry contour
  const chest = new THREE.Group();
  chest.position.set(0, 0.1, 0);
  body.add(chest);

  const torsoGeo = spec.isCloaked
    ? new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.24, 0.0),
          new THREE.Vector2(0.23, 0.16),
          new THREE.Vector2(0.27, 0.36),
          new THREE.Vector2(0.32, 0.5),
          new THREE.Vector2(0.24, 0.58),
          new THREE.Vector2(0.14, 0.62),
          new THREE.Vector2(0.0, 0.62),
        ],
        24
      )
    : new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.195 * spec.torsoWidth, 0.0),
          new THREE.Vector2(0.178 * spec.torsoWidth, 0.15),
          new THREE.Vector2(0.208 * spec.torsoWidth, 0.3),
          new THREE.Vector2(0.248 * spec.torsoWidth, 0.46),
          new THREE.Vector2(0.232 * spec.torsoWidth, 0.56),
          new THREE.Vector2(0.118, 0.605),
          new THREE.Vector2(0.0, 0.605),
        ],
        24
      );
  if (id === 'kylee') {
    setSweaterHeightUv(torsoGeo, 0.0);
  }
  const torso = new THREE.Mesh(ensureUv1(torsoGeo), spec.isCloaked ? robeMat : shirtMat);
  torso.position.y = 0.0;
  torso.scale.set(1, 1, spec.isCloaked ? 0.86 : 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  chest.add(torso);

  // Sculpted shoulder girdle (or draped layered mantle capelet for Mysterious Figure)
  if (!spec.isCloaked) {
    const shoulderGeo = new THREE.CapsuleGeometry(0.092, spec.shoulderSpan * 1.54, 8, 14);
    shoulderGeo.rotateZ(Math.PI / 2);
    if (id === 'kylee') {
      setSweaterHeightUv(shoulderGeo, 0.545);
    }
    const shoulders = new THREE.Mesh(shoulderGeo, shirtMat);
    shoulders.position.y = 0.545;
    shoulders.scale.set(1, 1, 0.88);
    shoulders.castShadow = true;
    chest.add(shoulders);
  } else {
    // Layered draped shoulder mantle/capelet with bronze clasp & trim
    const mantleGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.41, 0.24),
        new THREE.Vector2(0.39, 0.36),
        new THREE.Vector2(0.34, 0.5),
        new THREE.Vector2(0.23, 0.6),
        new THREE.Vector2(0.16, 0.63),
      ],
      28
    );
    const mantle = new THREE.Mesh(mantleGeo, robeMat);
    mantle.scale.set(1.06, 1, 0.92);
    mantle.castShadow = true;
    const mantleTrim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.015, 8, 28), robeTrimMat);
    mantleTrim.rotation.x = Math.PI / 2;
    mantleTrim.scale.set(1.06, 0.92, 1);
    mantleTrim.position.y = 0.245;
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 16), robeTrimMat);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, 0.51, 0.26);
    chest.add(mantle, mantleTrim, clasp);
  }

  // Outfit details (seams, collars, lapels, pockets, hoods, drawstrings)
  if (id === 'kylee') {
    // Cozy ribbed white sweater crewneck collar & bottom hem matching her light blue & white stripes
    const ribWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.028, 10, 24), ribWhiteMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.59;
    const hemBand = new THREE.Mesh(new THREE.TorusGeometry(0.194 * spec.torsoWidth, 0.028, 10, 24), ribWhiteMat);
    hemBand.rotation.x = Math.PI / 2;
    hemBand.scale.set(1, 0.8, 1);
    hemBand.position.y = 0.018;
    chest.add(collar, hemBand);
  } else if (id === 'chloe') {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.024, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.6 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.585;
    const ribbon = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 })
    );
    ribbon.position.set(0, 0.54, 0.155);
    chest.add(collar, ribbon);
  } else if (id === 'crispy') {
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.056, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0xbe7a10, roughness: 0.82 })
    );
    hood.rotation.x = Math.PI / 2.25;
    hood.position.set(0, 0.58, -0.055);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.15, 0.055),
      new THREE.MeshStandardMaterial({ color: 0xa66509, roughness: 0.85 })
    );
    pocket.position.set(0, 0.13, 0.165);
    [-0.05, 0.05].forEach((dx) => {
      const ds = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.008, 0.17, 4, 6),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 })
      );
      ds.position.set(dx, 0.45, 0.195);
      chest.add(ds);
    });
    chest.add(hood, pocket);
  } else if (id === 'jd') {
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.05, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.8 })
    );
    hood.rotation.x = Math.PI / 2.3;
    hood.position.set(0, 0.58, -0.05);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.068, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 })
    );
    stripe.position.set(0, 0.38, 0.176);
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.013, 8, 22, Math.PI * 1.15),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.2 })
    );
    chain.position.set(0, 0.52, 0.1);
    chain.rotation.x = Math.PI * 0.65;
    chain.rotation.z = -Math.PI * 0.075;
    const pendant = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.025, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.2 })
    );
    pendant.position.set(0, 0.42, 0.19);
    chest.add(hood, stripe, chain, pendant);
  } else if (id === 'justin') {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.024, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x284e77, roughness: 0.78 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.59;
    const hem = new THREE.Mesh(
      new THREE.TorusGeometry(0.185 * spec.torsoWidth, 0.02, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x284e77, roughness: 0.8 })
    );
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1, 0.78, 1);
    hem.position.y = 0.02;
    chest.add(collar, hem);
  } else if (id === 'bazerk') {
    // Open-front curved olive utility vest revealing his charcoal tee & silver zipper!
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x354d3d, roughness: 0.8, side: THREE.DoubleSide });
    const vestProfile = [
      new THREE.Vector2(0.205 * spec.torsoWidth, 0.04),
      new THREE.Vector2(0.19 * spec.torsoWidth, 0.16),
      new THREE.Vector2(0.22 * spec.torsoWidth, 0.32),
      new THREE.Vector2(0.256 * spec.torsoWidth, 0.47),
      new THREE.Vector2(0.228 * spec.torsoWidth, 0.56),
      new THREE.Vector2(0.138, 0.585),
    ];
    // Open front gap around angle 0 (+Z) so shirt shows cleanly in middle!
    const vestShell = new THREE.Mesh(new THREE.LatheGeometry(vestProfile, 26, 0.24, Math.PI * 2 - 0.48), vestMat);
    vestShell.scale.set(1.01, 1.0, 0.8);
    vestShell.castShadow = true;
    const zipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0.165),
      new THREE.Vector3(0, 0.2, 0.162),
      new THREE.Vector3(0, 0.38, 0.192),
      new THREE.Vector3(0, 0.52, 0.184),
    ]);
    [-0.045, 0.045].forEach((ox) => {
      const zipTrim = new THREE.Mesh(
        new THREE.TubeGeometry(zipCurve, 12, 0.007, 6, false),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.26 })
      );
      zipTrim.position.x = ox;
      chest.add(zipTrim);
    });
    [-0.11, 0.11].forEach((px) => {
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.078, 0.076, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x24362a, roughness: 0.86 })
      );
      pocket.position.set(px, 0.35, 0.172);
      pocket.rotation.y = px < 0 ? -0.3 : 0.3;
      chest.add(pocket);
    });
    chest.add(vestShell);
  } else if (id === 'joe') {
    // Entirely black glossy bodysuit collar & tailored seam accents (zero non-black colors!)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.024, 8, 18), shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.6;
    const waistSeam = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 8, 22), shirtMat);
    waistSeam.rotation.x = Math.PI / 2;
    waistSeam.scale.set(spec.torsoWidth, 0.78, 1);
    waistSeam.position.y = 0.02;
    chest.add(collar, waistSeam);
  } else if (id === 'jadih') {
    // GTA 6 Jason absolute chad chest: rugged open crew collar, thick silver Cuban chain, leather belt & brushed steel buckle
    const crewCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.022, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.8 })
    );
    crewCollar.rotation.x = Math.PI / 2;
    crewCollar.position.y = 0.595;
    const chainMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.16 });
    const cubanChain = new THREE.Mesh(new THREE.TorusGeometry(0.124, 0.014, 8, 24), chainMat);
    cubanChain.rotation.x = Math.PI * 0.6;
    cubanChain.position.set(0, 0.505, 0.068);
    const beltStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.206, 0.024, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b2619, roughness: 0.72 })
    );
    beltStrap.rotation.x = Math.PI / 2;
    beltStrap.scale.set(spec.torsoWidth * 0.96, 0.8, 1);
    beltStrap.position.y = 0.025;
    const beltBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.062, 0.036),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.2 })
    );
    beltBuckle.position.set(0, 0.025, 0.188);
    chest.add(crewCollar, cubanChain, beltStrap, beltBuckle);
  } else if (id === 'pedestrian') {
    // Deterministic civilian jacket lapel / scarf / backpack variety
    const seed = Math.abs(pedestrianColor ?? 0);
    if (seed % 3 === 0) {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.36, 0.15),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      pack.position.set(0, 0.32, -0.2);
      pack.castShadow = true;
      chest.add(pack);
    } else if (seed % 3 === 1) {
      const scarf = new THREE.Mesh(
        new THREE.TorusGeometry(0.132, 0.034, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
      );
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.58;
      chest.add(scarf);
    }
  }

  // Articulated Neck & Smooth Stylized Head (clean appealing proportions, zero uncanny valleys!)
  const neck = new THREE.Group();
  neck.position.set(0, 0.62, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.086, 0.16, 16),
    spec.isCloaked ? robeMat : skinMat
  );
  neckMesh.position.y = 0.055;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.246, 0);
  neck.add(head);

  if (spec.isCloaked) {
    const shadowHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0x06040a, roughness: 1.0 })
    );
    shadowHead.scale.set(0.92, 1.04, 0.94);
    head.add(shadowHead);
  } else {
    const cranium = new THREE.Mesh(buildSculptedHeadGeo(headCfg), headSkinMat);
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    head.add(cranium);

    const earL = buildSculptedEar(skinMat, -1);
    earL.position.set(-headCfg.rx + 0.008, -0.006, -0.014);
    const earR = buildSculptedEar(skinMat, 1);
    earR.position.set(headCfg.rx - 0.008, -0.006, -0.014);
    head.add(earL, earR);
  }

  // Clean, Friendly, NON-Cross-Eyed Expressive Eyes!
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: spec.irisHex, roughness: 0.18 });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: spec.isCloaked ? 0xfbbf24 : 0x0d0f14,
    emissive: spec.isCloaked ? 0xf59e0b : 0x000000,
    emissiveIntensity: spec.isCloaked ? 1.1 : 0,
    roughness: 0.12,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: spec.browHex, roughness: 0.55 });
  const eyelids: THREE.Mesh[] = [];

  [-1, 1].forEach((sideNum) => {
    const side = sideNum as -1 | 1;
    const eyeRadius = spec.isCloaked ? 0.029 : isGirl ? 0.039 : 0.034;
    const eyePos = spec.isCloaked
      ? new THREE.Vector3(side * 0.064, 0.022, 0.168)
      : sampleHeadFront(side * 0.068, 0.022, headCfg, 0.001);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.copy(eyePos);
    // Positive rotation.y turns +Z toward +X (outward on RIGHT side +1, outward on LEFT side -1)!
    eyeGroup.rotation.y = side * 0.28;
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(eyeRadius, 20, 14),
      spec.isCloaked ? pupilMat : eyeWhiteMat
    );
    sclera.scale.set(1.06, isGirl ? 1.04 : 0.94, 0.28);
    eyeGroup.add(sclera);

    if (!spec.isCloaked) {
      const frontZ = eyeRadius * 0.28;
      // Nudge iris slightly inward relative to curved sclera angle so BOTH eyes look straight ahead!
      const iris = new THREE.Mesh(new THREE.CircleGeometry(isGirl ? 0.025 : 0.021, 18), irisMat);
      iris.position.set(side * -0.0035, -0.001, frontZ + 0.0022);
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(isGirl ? 0.0135 : 0.0115, 16), pupilMat);
      pupil.position.set(0, 0, 0.0015);
      const shineBig = new THREE.Mesh(new THREE.CircleGeometry(0.0058, 10), catchlightMat);
      shineBig.position.set(0.0075, 0.0075, 0.0025);
      const shineSm = new THREE.Mesh(new THREE.CircleGeometry(0.003, 8), catchlightMat);
      shineSm.position.set(-0.006, -0.0055, 0.0025);
      iris.add(pupil, shineBig, shineSm);
      eyeGroup.add(iris);

      // Clean thin curved upper lash line hugging top edge of eye
      const upperLash = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius * 0.99, isGirl ? 0.0052 : 0.0036, 6, 16, Math.PI * 0.88),
        lashMat
      );
      upperLash.position.set(0, 0.003, frontZ + 0.0028);
      upperLash.rotation.z = Math.PI * 0.06;
      eyeGroup.add(upperLash);

      if (isGirl) {
        const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.014, 3, 6), lashMat);
        wing.position.set(side * (eyeRadius * 0.96), 0.012, frontZ + 0.002);
        wing.rotation.z = side * -0.78;
        eyeGroup.add(wing);
      }

      // Clean thin skin-toned blink disc flush on eye front (hidden when open — zero hooded visor!)
      const lid = new THREE.Mesh(new THREE.CircleGeometry(eyeRadius * 1.1, 18), skinMat);
      lid.position.set(0, 0.003, frontZ + 0.006);
      lid.scale.set(1.12, 0.01, 1.0);
      lid.visible = false;
      eyeGroup.add(lid);
      eyelids.push(lid);
    }
  });

  // Clean anatomical eyebrow arches hugging forehead contour
  const browMat = new THREE.MeshStandardMaterial({ color: spec.browHex, roughness: 0.68 });
  const leftBrow = buildEyebrowArch(headCfg, -1, isGirl, browMat);
  const rightBrow = buildEyebrowArch(headCfg, 1, isGirl, browMat);
  const baseLeftBrowY = leftBrow.position.y;
  const baseRightBrowY = rightBrow.position.y;
  if (spec.isCloaked) {
    leftBrow.visible = false;
    rightBrow.visible = false;
  }
  head.add(leftBrow, rightBrow);

  if (!spec.isCloaked) {
    // Clean single subtle sculpted nose (exact same skinMat — no sausage tube or extra balls!)
    const nosePos = sampleHeadFront(0, -0.022, headCfg, 0.005);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.017 : 0.021, 14, 12), skinMat);
    nose.position.copy(nosePos);
    nose.scale.set(id === 'jd' ? 1.15 : 0.92, 1.05, 0.72);
    head.add(nose);
  }

  // Clean expressive smile arc + rounded dark inner mouth cavity (zero worm lips / buck-tooth box!)
  const mouthAnchor = sampleHeadFront(0, -0.068, headCfg, 0.004);
  const mouthGroup = new THREE.Group();
  mouthGroup.position.copy(mouthAnchor);
  head.add(mouthGroup);

  const lipMat = new THREE.MeshStandardMaterial({ color: spec.mouthHex, roughness: isGirl ? 0.36 : 0.44 });
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(isGirl ? 0.03 : 0.032, isGirl ? 0.0062 : 0.0056, 8, 18, Math.PI * 0.84),
    lipMat
  );
  mouth.rotation.z = Math.PI * 1.08;
  mouth.position.set(0, 0.012, 0.002);

  const mouthOpen = new THREE.Mesh(
    new THREE.CircleGeometry(isGirl ? 0.02 : 0.022, 16),
    new THREE.MeshBasicMaterial({ color: 0x3b0f18 })
  );
  mouthOpen.position.set(0, -0.008, 0.001);
  mouthOpen.scale.set(1.25, 0.01, 1);
  mouthOpen.visible = false;

  if (!spec.isCloaked) {
    mouthGroup.add(mouthOpen, mouth);
  }

  // Clean, lush, non-glitched hairstyles (zero UV vortex, zero bowl cuts, zero clipping!)
  if (id === 'kylee') {
    const crown = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.46,
        backLineY: -0.66,
        sideLineY: -0.1,
        thickness: 0.022,
        topBoost: 0.014,
        partOffset: -0.18,
      }),
      hairMat
    );
    crown.castShadow = true;
    head.add(crown);

    // Lush layered chestnut waves down her back (overlapping sculpted rounded locks!)
    const backWaves = buildLayeredBackHair(headCfg, hairMat, {
      length: 0.56,
      strands: 11,
      thickness: 0.044,
      waveAmp: 0.018,
      flare: 0.18,
    });
    head.add(backWaves);

    // Side-parted curtain locks framing temples cleanly behind eye plane
    [-1, 1].forEach((side) => {
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.115, 0.165, 0.08),
        new THREE.Vector3(side * 0.192, 0.04, 0.025),
        new THREE.Vector3(side * 0.19, -0.12, -0.01),
        new THREE.Vector3(side * 0.17, -0.3, 0.0),
        new THREE.Vector3(side * 0.188, -0.44, -0.02),
      ]);
      const wave = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 16, 0.036, 10, false), hairMat);
      wave.scale.set(0.84, 1.0, 1.04);
      wave.castShadow = true;
      head.add(wave);
    });

    // Cute blush-pink satin bow nestled flush on hair crown
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xff85a9, roughness: 0.42 });
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0.118, 0.205, 0.03);
    bowGroup.rotation.set(-0.22, 0.36, -0.32);
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), bowMat);
    loopL.scale.set(1.15, 0.62, 0.52);
    loopL.position.x = -0.039;
    const loopR = loopL.clone();
    loopR.position.x = 0.039;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), bowMat);
    bowGroup.add(loopL, loopR, knot);
    head.add(bowGroup);
  } else if (id === 'chloe') {
    // CHLOE: JET-BLACK (0x0e0e12) chic layered bob
    const crown = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.48,
        backLineY: -0.62,
        sideLineY: -0.08,
        thickness: 0.022,
        topBoost: 0.012,
        partOffset: 0.12,
      }),
      hairMat
    );
    crown.castShadow = true;
    head.add(crown);

    const bobWaves = buildLayeredBackHair(headCfg, hairMat, {
      length: 0.34,
      strands: 10,
      thickness: 0.042,
      waveAmp: 0.008,
      flare: 0.08,
    });
    head.add(bobWaves);

    [-1, 1].forEach((side) => {
      const bobCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.13, 0.155, 0.068),
        new THREE.Vector3(side * 0.194, 0.02, 0.012),
        new THREE.Vector3(side * 0.19, -0.13, -0.01),
        new THREE.Vector3(side * 0.168, -0.23, 0.01),
      ]);
      const bobLock = new THREE.Mesh(new THREE.TubeGeometry(bobCurve, 14, 0.035, 10, false), hairMat);
      bobLock.scale.set(0.76, 1, 1.06);
      bobLock.castShadow = true;
      head.add(bobLock);
    });

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(headCfg.rx + 0.024, 0.017, 10, 28, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.36 })
    );
    band.position.set(0, 0.038, 0.01);
    band.scale.set(1.0, 1.15, 1.0);
    band.rotation.x = -0.28;
    head.add(band);
  } else if (id === 'crispy') {
    const underHair = new THREE.Mesh(
      buildSolidHairCap(headCfg, { frontLineY: 0.38, backLineY: -0.45, sideLineY: -0.04, thickness: 0.016 }),
      hairMat
    );
    head.add(underHair);
    head.add(buildBaseballCap(headCfg, 0x111827, 0xd9921c, -1));
  } else if (id === 'bazerk') {
    // Bazerk: short crisp blonde layered cut with sculpted swept front quiff
    const baseHair = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.46,
        backLineY: -0.54,
        sideLineY: -0.06,
        thickness: 0.02,
        topBoost: 0.018,
      }),
      hairMat
    );
    baseHair.castShadow = true;
    head.add(baseHair);
    // Clean sculpted swept blonde texture locks across top front
    [-0.08, -0.02, 0.04, 0.09].forEach((lx, i) => {
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx * 0.9, 0.21, -0.04),
        new THREE.Vector3(lx, 0.245 + (i % 2) * 0.01, 0.055),
        new THREE.Vector3(lx + 0.035, 0.2 + (i % 2) * 0.008, 0.135),
      ]);
      const lock = new THREE.Mesh(new THREE.TubeGeometry(lockCurve, 10, 0.032 - Math.abs(lx) * 0.06, 8, false), hairMat);
      lock.castShadow = true;
      head.add(lock);
    });
  } else if (id === 'joe') {
    // JOE: Soft, loosely curled/wavy SINGLE-COLOR brown hair (not overly tight/puffy, not a bowl cut!)
    const joeHairBase = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.48,
        backLineY: -0.52,
        sideLineY: -0.06,
        thickness: 0.022,
        topBoost: 0.014,
        quiffBoost: 0.014,
        waveAmp: 0.008,
        partOffset: 0.06,
      }),
      hairMat
    );
    joeHairBase.castShadow = true;
    head.add(joeHairBase);

    // Subtle loose S-curved wave locks across the crown & forehead hairline (same exact single hairMat!)
    const waveLockSpecs = [
      { x0: -0.105, x1: -0.12, x2: -0.095, z2: 0.145, yPeak: 0.242, yEnd: 0.155, r: 0.029 },
      { x0: -0.055, x1: -0.04, x2: -0.06, z2: 0.162, yPeak: 0.252, yEnd: 0.152, r: 0.032 },
      { x0: 0.0, x1: -0.018, x2: 0.012, z2: 0.168, yPeak: 0.256, yEnd: 0.15, r: 0.033 },
      { x0: 0.055, x1: 0.072, x2: 0.048, z2: 0.162, yPeak: 0.25, yEnd: 0.154, r: 0.031 },
      { x0: 0.105, x1: 0.122, x2: 0.102, z2: 0.142, yPeak: 0.24, yEnd: 0.158, r: 0.028 },
    ];
    waveLockSpecs.forEach((l, i) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(l.x0 * 0.9, 0.205, -0.09),
        new THREE.Vector3(l.x0 + (i % 2 === 0 ? -0.012 : 0.012), 0.244, -0.01),
        new THREE.Vector3(l.x1, l.yPeak, 0.08),
        new THREE.Vector3(l.x2, l.yEnd, l.z2),
      ]);
      const lock = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, l.r, 8, false), hairMat);
      lock.castShadow = true;
      head.add(lock);
    });

    // Soft side/back loose wave contour so the silhouette feels softly tousled from every angle
    [-1, 1].forEach((side) => {
      const sideWave = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.145, 0.19, -0.06),
        new THREE.Vector3(side * 0.175, 0.165, 0.015),
        new THREE.Vector3(side * 0.168, 0.125, 0.09),
        new THREE.Vector3(side * 0.145, 0.105, 0.135),
      ]);
      const sLock = new THREE.Mesh(new THREE.TubeGeometry(sideWave, 10, 0.026, 8, false), hairMat);
      sLock.castShadow = true;
      head.add(sLock);

      const crownSide = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.065, 0.17, -0.15),
        new THREE.Vector3(side * 0.115, 0.215, -0.085),
        new THREE.Vector3(side * 0.14, 0.21, 0.005),
      ]);
      const cLock = new THREE.Mesh(new THREE.TubeGeometry(crownSide, 8, 0.028, 8, false), hairMat);
      cLock.castShadow = true;
      head.add(cLock);
    });

    // Sleek sculpted dark sunglasses with temple arms over ears
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x050508, roughness: 0.06, metalness: 0.85, clearcoat: 0.9 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.28, metalness: 0.35 });
    const gZ = sampleHeadFront(0, 0.022, headCfg, 0.022).z;

    [-1, 1].forEach((side) => {
      const lensShape = new THREE.Shape();
      lensShape.moveTo(-0.044, 0.022);
      lensShape.quadraticCurveTo(0, 0.028, 0.044, 0.022);
      lensShape.quadraticCurveTo(0.048, -0.022, 0.02, -0.026);
      lensShape.lineTo(-0.02, -0.026);
      lensShape.quadraticCurveTo(-0.048, -0.022, -0.044, 0.022);
      const lens = new THREE.Mesh(
        new THREE.ExtrudeGeometry(lensShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 }),
        glassMat
      );
      lens.position.set(side * 0.068, 0.022, gZ - 0.004);
      lens.rotation.y = side * 0.2;
      head.add(lens);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.114, 0.03, gZ - 0.012),
        new THREE.Vector3(side * (headCfg.rx + 0.012), 0.03, 0.07),
        new THREE.Vector3(side * (headCfg.rx + 0.012), 0.022, -0.02),
      ]);
      head.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.0045, 6, false), frameMat));
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.01, 0.01), frameMat);
    bridge.position.set(0, 0.034, gZ + 0.003);
    head.add(bridge);
  } else if (id === 'justin') {
    // Justin: clean casual brown side-parted cut
    const baseHair = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.46,
        backLineY: -0.56,
        sideLineY: -0.08,
        thickness: 0.02,
        topBoost: 0.016,
        partOffset: -0.22,
      }),
      hairMat
    );
    baseHair.castShadow = true;
    head.add(baseHair);
    const sweep = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 0.2, 0.09),
      new THREE.Vector3(-0.01, 0.215, 0.125),
      new THREE.Vector3(0.095, 0.185, 0.12),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(sweep, 10, 0.034, 8, false), hairMat));
  } else if (id === 'jadih') {
    // Jadih (GTA 6 Jason absolute chad): textured swept-back short fade, sculpted jawline, and gold-rimmed aviators WORN OVER HIS EYES!
    const baseHair = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.43,
        backLineY: -0.58,
        sideLineY: -0.08,
        thickness: 0.022,
        topBoost: 0.024,
        quiffBoost: 0.028,
        waveAmp: 0.006,
        partOffset: 0.05,
      }),
      hairMat
    );
    baseHair.castShadow = true;
    head.add(baseHair);

    // Subtle brushed-back textured crown locks for sharp GTA 6 Jason silhouette
    const crownSpecs = [
      { x: -0.065, yPeak: 0.258, zEnd: 0.135, r: 0.03 },
      { x: -0.015, yPeak: 0.268, zEnd: 0.148, r: 0.034 },
      { x: 0.04, yPeak: 0.262, zEnd: 0.142, r: 0.032 },
      { x: 0.088, yPeak: 0.246, zEnd: 0.125, r: 0.028 },
    ];
    crownSpecs.forEach((l) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(l.x * 0.85, 0.21, -0.09),
        new THREE.Vector3(l.x, l.yPeak, 0.03),
        new THREE.Vector3(l.x * 1.05, 0.215, l.zEnd),
      ]);
      const lock = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, l.r, 8, false), hairMat);
      lock.castShadow = true;
      head.add(lock);
    });

    // Subtle sculpted chad jawline accent
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.068, 0.105), headSkinMat);
    jaw.position.set(0, -0.145, 0.072);
    head.add(jaw);

    // Classic Vice City gold-rimmed teardrop aviator sunglasses worn RIGHT OVER HIS EYES
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1520,
      roughness: 0.05,
      metalness: 0.92,
      clearcoat: 1.0,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2b85b, metalness: 0.92, roughness: 0.18 });
    const eyeAnchorZ = sampleHeadFront(0, 0.026, headCfg, 0.024).z;

    [-1, 1].forEach((side) => {
      const avShape = new THREE.Shape();
      avShape.moveTo(-0.046, 0.024);
      avShape.quadraticCurveTo(0, 0.031, 0.046, 0.024);
      avShape.quadraticCurveTo(0.054, -0.012, 0.022, -0.034);
      avShape.quadraticCurveTo(-0.01, -0.04, -0.038, -0.016);
      avShape.quadraticCurveTo(-0.05, 0.004, -0.046, 0.024);

      const lensGeo = new THREE.ExtrudeGeometry(avShape, { depth: 0.007, bevelEnabled: false });
      const rimGeo = new THREE.ExtrudeGeometry(avShape, {
        depth: 0.005,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.005,
        bevelSegments: 2,
      });

      const lens = new THREE.Mesh(lensGeo, glassMat);
      lens.position.set(side * 0.062, 0.022, eyeAnchorZ + 0.004);
      lens.rotation.y = side * 0.16;

      const rim = new THREE.Mesh(rimGeo, frameMat);
      rim.position.set(side * 0.062, 0.022, eyeAnchorZ + 0.002);
      rim.rotation.y = side * 0.16;

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.11, 0.034, eyeAnchorZ - 0.004),
        new THREE.Vector3(side * (headCfg.rx + 0.016), 0.04, 0.06),
        new THREE.Vector3(side * (headCfg.rx + 0.014), 0.03, -0.032),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.0042, 6, false), frameMat);
      head.add(rim, lens, arm);
    });

    const avBridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.007, 0.009), frameMat);
    avBridge.position.set(0, 0.029, eyeAnchorZ + 0.012);
    const avBrowBar = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.006, 0.008), frameMat);
    avBrowBar.position.set(0, 0.05, eyeAnchorZ + 0.008);
    head.add(avBridge, avBrowBar);
  } else if (id === 'jd') {
    // JD: crisp low fade + lush dense tight-curl crown (fused organic coils, NOT polka-dot grapes!)
    const fadeMat = new THREE.MeshStandardMaterial({
      color: 0x16100e,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const fade = new THREE.Mesh(
      buildSolidHairCap(headCfg, {
        frontLineY: 0.46,
        backLineY: -0.56,
        sideLineY: -0.06,
        thickness: 0.012,
      }),
      fadeMat
    );
    const tightCurls = buildCurlyHairCluster(headCfg, spec.hairHex, {
      count: 48,
      minSize: 0.038,
      maxSize: 0.052,
      frontReach: 0.46,
      sideReach: 0.34,
      backReach: 0.04,
      topLift: 0.016,
      seed: 41,
      tight: true,
    });
    head.add(fade, tightCurls);
  } else if (spec.isCloaked) {
    const cowlProfile = [
      new THREE.Vector2(0.29, -0.14),
      new THREE.Vector2(0.3, 0.02),
      new THREE.Vector2(0.285, 0.16),
      new THREE.Vector2(0.23, 0.27),
      new THREE.Vector2(0.14, 0.34),
      new THREE.Vector2(0.04, 0.38),
      new THREE.Vector2(0.0, 0.39),
    ];
    const cowl = new THREE.Mesh(new THREE.LatheGeometry(cowlProfile, 26), robeMat);
    cowl.scale.set(1.02, 1.0, 1.18);
    cowl.position.set(0, 0.0, -0.08);
    cowl.rotation.x = -0.18;
    cowl.castShadow = true;

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, -0.16),
      new THREE.Vector3(0, 0.22, -0.34),
      new THREE.Vector3(0, 0.05, -0.44),
    ]);
    const tailTip = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.1, 10, false), robeMat);

    const hoodArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, -0.1, 0.04),
      new THREE.Vector3(-0.23, 0.09, 0.14),
      new THREE.Vector3(0, 0.25, 0.19),
      new THREE.Vector3(0.23, 0.09, 0.14),
      new THREE.Vector3(0.24, -0.1, 0.04),
    ]);
    const hoodArch = new THREE.Mesh(new THREE.TubeGeometry(hoodArchCurve, 18, 0.058, 10, false), robeMat);
    const hoodTrim = new THREE.Mesh(new THREE.TubeGeometry(hoodArchCurve, 18, 0.015, 8, false), robeTrimMat);
    hoodTrim.position.z = 0.042;
    head.add(cowl, tailTip, hoodArch, hoodTrim);
  } else {
    // 6 clean, varied, non-clipping pedestrian hairstyles & properly seated hats
    const seed = Math.abs(pedestrianColor ?? 0);
    const style = seed % 6;
    if (style === 0) {
      const hair = new THREE.Mesh(
        buildSolidHairCap(headCfg, {
          frontLineY: 0.46,
          backLineY: -0.56,
          sideLineY: -0.06,
          thickness: 0.02,
          topBoost: 0.014,
          quiffBoost: 0.016,
        }),
        hairMat
      );
      hair.castShadow = true;
      head.add(hair);
    } else if (style === 1) {
      const crown = new THREE.Mesh(
        buildSolidHairCap(headCfg, {
          frontLineY: 0.46,
          backLineY: -0.62,
          sideLineY: -0.1,
          thickness: 0.02,
          topBoost: 0.012,
        }),
        hairMat
      );
      const back = buildLayeredBackHair(headCfg, hairMat, {
        length: 0.42,
        strands: 9,
        thickness: 0.04,
        waveAmp: 0.012,
        flare: 0.12,
      });
      crown.castShadow = true;
      head.add(crown, back);
    } else if (style === 2) {
      const base = new THREE.Mesh(
        buildSolidHairCap(headCfg, { frontLineY: 0.46, backLineY: -0.52, sideLineY: -0.06, thickness: 0.018 }),
        hairMat
      );
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), hairMat);
      bun.position.set(0, 0.155, -headCfg.rz * 0.9);
      bun.scale.set(1.06, 0.94, 0.96);
      base.castShadow = true;
      head.add(base, bun);
    } else if (style === 3) {
      const under = new THREE.Mesh(
        buildSolidHairCap(headCfg, { frontLineY: 0.46, backLineY: -0.52, sideLineY: -0.04, thickness: 0.015 }),
        hairMat
      );
      const beanieColors = [0x334155, 0x7c2d12, 0x14532d, 0x4c1d95, 0x831843];
      const beanieMat = new THREE.MeshStandardMaterial({
        color: beanieColors[seed % beanieColors.length],
        roughness: 0.92,
        side: THREE.DoubleSide,
      });
      const bCap = new THREE.Mesh(
        buildSolidHairCap(headCfg, {
          frontLineY: 0.36,
          backLineY: -0.1,
          sideLineY: 0.14,
          thickness: 0.032,
          topBoost: 0.042,
        }),
        beanieMat
      );
      const bRim = new THREE.Mesh(new THREE.TorusGeometry(headCfg.rx + 0.028, 0.024, 8, 28), beanieMat);
      bRim.rotation.x = Math.PI / 2 - 0.18;
      bRim.position.set(0, 0.105, -0.008);
      head.add(under, bCap, bRim);
    } else if (style === 4) {
      const under = new THREE.Mesh(
        buildSolidHairCap(headCfg, { frontLineY: 0.42, backLineY: -0.46, sideLineY: -0.04, thickness: 0.015 }),
        hairMat
      );
      head.add(under);
      const capColors = [0x1e293b, 0x7f1d1d, 0x1e3a8a, 0x064e3b];
      head.add(buildBaseballCap(headCfg, capColors[seed % capColors.length], 0xf8fafc, 1));
    } else {
      const base = new THREE.Mesh(
        buildSolidHairCap(headCfg, { frontLineY: 0.48, backLineY: -0.52, sideLineY: -0.06, thickness: 0.014 }),
        hairMat
      );
      const curls = buildCurlyHairCluster(headCfg, spec.hairHex, {
        count: 34,
        minSize: 0.042,
        maxSize: 0.056,
        frontReach: 0.36,
        sideReach: 0.24,
        backReach: -0.14,
        topLift: 0.02,
        seed: (seed % 11) + 5,
      });
      head.add(base, curls);
    }
  }

  // Articulated Arms with smooth joint spheres, tapered LatheGeometry sleeves, cuffs & sculpted hands!
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (spec.isCloaked ? 0.32 : spec.shoulderSpan), 0.545, 0);

    const sCapGeo = new THREE.SphereGeometry(0.068 * spec.limbScale, 12, 10);
    if (id === 'kylee') setSweaterHeightUv(sCapGeo, 0.545);
    const sCap = new THREE.Mesh(sCapGeo, spec.isCloaked ? robeMat : sleeveMat);
    shoulder.add(sCap);

    const upperGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.28),
        new THREE.Vector2(0.056 * spec.limbScale, -0.28),
        new THREE.Vector2(0.068 * spec.limbScale, -0.1),
        new THREE.Vector2(0.066 * spec.limbScale, 0.0),
        new THREE.Vector2(0.0, 0.0),
      ],
      14
    );
    if (id === 'kylee') setSweaterHeightUv(upperGeo, 0.545);
    const upper = new THREE.Mesh(upperGeo, spec.isCloaked ? robeMat : sleeveMat);
    upper.castShadow = true;
    shoulder.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.275, 0);
    const fullSleeve = spec.allBlackSuit || spec.isCloaked || id === 'crispy' || id === 'jd' || id === 'justin' || id === 'kylee';
    const elbowGeo = new THREE.SphereGeometry(0.054 * spec.limbScale, 10, 8);
    if (id === 'kylee') setSweaterHeightUv(elbowGeo, 0.27);
    const elbow = new THREE.Mesh(
      elbowGeo,
      spec.isCloaked ? robeMat : fullSleeve ? sleeveMat : skinMat
    );
    forearm.add(elbow);

    const lowerGeo = spec.isCloaked
      ? new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.115, -0.26),
            new THREE.Vector2(0.095, -0.14),
            new THREE.Vector2(0.065, -0.02),
            new THREE.Vector2(0.06, 0.0),
          ],
          16
        )
      : new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, -0.255),
            new THREE.Vector2(0.044 * spec.limbScale, -0.255),
            new THREE.Vector2(0.054 * spec.limbScale, -0.08),
            new THREE.Vector2(0.052 * spec.limbScale, 0.0),
            new THREE.Vector2(0.0, 0.0),
          ],
          14
        );
    if (id === 'kylee') setSweaterHeightUv(lowerGeo, 0.27);
    const lower = new THREE.Mesh(lowerGeo, spec.isCloaked ? robeMat : fullSleeve ? sleeveMat : skinMat);
    lower.castShadow = true;
    forearm.add(lower);

    // Ribbed sleeve cuff ring (full sleeves at wrist, OR rolled short-sleeve hem at elbow!)
    if (fullSleeve && !spec.allBlackSuit) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(spec.isCloaked ? 0.11 : 0.046 * spec.limbScale, 0.014, 8, 16),
        spec.isCloaked ? robeTrimMat : id === 'kylee' ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 }) : sleeveMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.245;
      forearm.add(cuff);
    } else if (!fullSleeve && !spec.isCloaked) {
      const elbowCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.058 * spec.limbScale, 0.012, 8, 14),
        sleeveMat
      );
      elbowCuff.rotation.x = Math.PI / 2;
      elbowCuff.position.y = -0.26;
      shoulder.add(elbowCuff);
    }

    // Crisp silver wristwatch on Jadih's left wrist
    if (id === 'jadih' && side === -1) {
      const watchMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.18 });
      const watchBand = new THREE.Mesh(new THREE.TorusGeometry(0.048 * spec.limbScale, 0.012, 8, 16), watchMat);
      watchBand.rotation.x = Math.PI / 2;
      watchBand.position.y = -0.215;
      const watchDial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6 })
      );
      watchDial.rotation.x = Math.PI / 2;
      watchDial.position.set(0, -0.215, 0.052 * spec.limbScale);
      forearm.add(watchBand, watchDial);
    }

    // Sculpted Hand (palm + thumb + curved fingers silhouette)
    const handMat = spec.allBlackSuit ? sleeveMat : spec.isCloaked ? new THREE.MeshStandardMaterial({ color: 0x16121e, roughness: 0.75 }) : skinMat;
    const hand = new THREE.Group();
    hand.position.set(0, -0.27, 0);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), handMat);
    palm.scale.set(0.86, 1.05, 0.64);
    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.042, 4, 8), handMat);
    fingers.position.set(0, -0.042, 0.008);
    fingers.scale.set(1.22, 1.0, 0.72);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 4, 6), handMat);
    thumb.position.set(side * -0.038, -0.01, 0.018);
    thumb.rotation.z = side * 0.55;
    hand.add(palm, fingers, thumb);
    forearm.add(hand);
    shoulder.add(forearm);
    return { shoulder, forearm, hand };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);
  chest.add(lArm.shoulder, rArm.shoulder);

  // Articulated Legs with smooth knee caps, tapered thighs/calves, rolled pant hems & sculpted shoes!
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.112 * spec.hipWidth, -0.02, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);
    const foot = new THREE.Group();
    foot.position.set(0, -0.388, 0);
    if (!spec.isCloaked) {
      const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.08 * spec.limbScale, 10, 8), pantsMat);
      const thigh = new THREE.Mesh(
        ensureUv1(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, -0.35),
              new THREE.Vector2(0.072 * spec.limbScale, -0.35),
              new THREE.Vector2(0.082 * spec.limbScale, -0.14),
              new THREE.Vector2(0.088 * spec.limbScale, 0.0),
              new THREE.Vector2(0.0, 0.0),
            ],
            14
          )
        ),
        pantsMat
      );
      thigh.castShadow = true;

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.07 * spec.limbScale, 10, 8), pantsMat);
      const shin = new THREE.Mesh(
        ensureUv1(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, -0.365),
              new THREE.Vector2(0.056 * spec.limbScale, -0.365),
              new THREE.Vector2(0.068 * spec.limbScale, -0.17),
              new THREE.Vector2(0.072 * spec.limbScale, 0.0),
              new THREE.Vector2(0.0, 0.0),
            ],
            14
          )
        ),
        pantsMat
      );
      shin.castShadow = true;

      if (!spec.allBlackSuit) {
        const pantCuff = new THREE.Mesh(
          new THREE.TorusGeometry(0.06 * spec.limbScale, 0.015, 8, 16),
          pantsMat
        );
        pantCuff.rotation.x = Math.PI / 2;
        pantCuff.position.y = -0.345;
        knee.add(pantCuff);
      }

      const shoe = makeShoe(spec.shoeHex, spec.shoeAccent, spec.soleHex, spec.allBlackSuit);
      foot.add(shoe);
      knee.add(kneeCap, shin, foot);
      hip.add(hipCap, thigh, knee);
    }
    return { hip, knee, foot };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  body.add(lLeg.hip, rLeg.hip);

  // Props attached cleanly to wrists
  let propHand: THREE.Object3D | undefined;
  let spoonGroup: THREE.Group | undefined;
  let towelMesh: THREE.Mesh | undefined;

  if (id === 'bazerk') {
    const controller = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.07, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.38, metalness: 0.35 })
    );
    const antL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
    );
    antL.position.set(-0.065, 0.09, -0.035);
    const antR = antL.clone();
    antR.position.x = 0.065;
    controller.add(box, antL, antR);
    controller.position.set(0, -0.02, 0.08);
    rArm.hand.add(controller);
    propHand = controller;
  } else if (id === 'justin') {
    const fries = new THREE.Group();
    const carton = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    for (let i = 0; i < 5; i++) {
      const fry = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.12, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.65 })
      );
      fry.position.set(-0.044 + i * 0.022, 0.11, 0);
      fries.add(fry);
    }
    fries.add(carton);
    fries.position.set(0, 0.02, 0.09);
    rArm.hand.add(fries);
    propHand = fries;
  } else if (id === 'jd') {
    const burger = new THREE.Group();
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xd99141, roughness: 0.78 });
    const botBun = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.045, 12), bunMat);
    const patty = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.036, 12),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
    );
    patty.position.y = 0.04;
    const topBun = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      bunMat
    );
    topBun.position.y = 0.068;
    burger.add(botBun, patty, topBun);
    burger.position.set(0, 0.02, 0.09);
    rArm.hand.add(burger);
    propHand = burger;
  } else if (id === 'chloe') {
    const nugget = createChickenNugget();
    nugget.scale.setScalar(1.05);
    nugget.position.set(0, 0.02, 0.08);
    rArm.hand.add(nugget);
    propHand = nugget;
  } else if (id === 'mysterious') {
    spoonGroup = createWoodenSpoon(renderer);
    spoonGroup.scale.setScalar(1.42);
    spoonGroup.position.set(0, 0.08, 0.16);
    spoonGroup.rotation.set(0.32, 0, -0.25);
    lArm.hand.add(spoonGroup);

    // Draped folded kitchen dish towel with cream woven texture & red stripe
    const towelShape = new THREE.Shape();
    towelShape.moveTo(-0.14, 0.16);
    towelShape.quadraticCurveTo(0, 0.21, 0.14, 0.16);
    towelShape.lineTo(0.16, -0.18);
    towelShape.quadraticCurveTo(0.05, -0.21, 0, -0.16);
    towelShape.quadraticCurveTo(-0.08, -0.21, -0.15, -0.17);
    towelShape.closePath();
    const towelGeo = new THREE.ExtrudeGeometry(towelShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    towelMesh = new THREE.Mesh(
      towelGeo,
      new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.92 })
    );
    const towelStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.036, 0.042),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
    );
    towelStripe.position.set(0, -0.1, 0.012);
    towelMesh.add(towelStripe);
    towelMesh.position.set(0, 0.02, 0.13);
    towelMesh.castShadow = true;
    rArm.hand.add(towelMesh);
  }

  let currentMood: 'neutral' | 'happy' | 'shock' | 'intense' | 'awkward' | 'blessed' = 'neutral';
  let lookTarget: THREE.Vector3 | null = null;
  let lastElapsed = 0;

  const setExpression = (mood: 'neutral' | 'happy' | 'shock' | 'intense' | 'awkward' | 'blessed') => {
    currentMood = mood;
    if (mood === 'neutral') {
      leftBrow.rotation.z = 0.04;
      rightBrow.rotation.z = -0.04;
      leftBrow.position.y = baseLeftBrowY;
      rightBrow.position.y = baseRightBrowY;
      mouth.visible = true;
      mouthOpen.visible = false;
      mouthGroup.scale.set(1, 1, 1);
    } else if (mood === 'happy' || mood === 'blessed') {
      leftBrow.rotation.z = 0.1;
      rightBrow.rotation.z = -0.1;
      leftBrow.position.y = baseLeftBrowY + 0.01;
      rightBrow.position.y = baseRightBrowY + 0.01;
      mouth.visible = true;
      mouthOpen.visible = false;
      mouthGroup.scale.set(1.22, 1.18, 1);
    } else if (mood === 'shock') {
      leftBrow.rotation.z = 0.18;
      rightBrow.rotation.z = -0.18;
      leftBrow.position.y = baseLeftBrowY + 0.022;
      rightBrow.position.y = baseRightBrowY + 0.022;
      mouth.visible = false;
      mouthOpen.visible = true;
      mouthOpen.scale.set(0.85, 1.05, 1);
      mouthGroup.scale.set(1, 1, 1);
    } else if (mood === 'intense') {
      leftBrow.rotation.z = -0.22;
      rightBrow.rotation.z = 0.22;
      leftBrow.position.y = baseLeftBrowY - 0.009;
      rightBrow.position.y = baseRightBrowY - 0.009;
      mouth.visible = true;
      mouthOpen.visible = false;
      mouthGroup.scale.set(0.95, 0.7, 1);
    } else if (mood === 'awkward') {
      leftBrow.rotation.z = 0.18;
      rightBrow.rotation.z = -0.04;
      leftBrow.position.y = baseLeftBrowY + 0.012;
      rightBrow.position.y = baseRightBrowY - 0.004;
      mouth.visible = true;
      mouthOpen.visible = false;
      mouthGroup.scale.set(0.76, 0.85, 1);
    }
  };

  const blinkOffset = Math.random() * 6;
  const tmpHeadWorld = new THREE.Vector3();

  /**
   * Smoothly damped articulated animation state machine — never snaps between poses!
   */
  const animate = (elapsed: number, state: CharacterAnimState, speed = 1) => {
    const dt = lastElapsed === 0 ? 0.016 : THREE.MathUtils.clamp(elapsed - lastElapsed, 0.001, 0.05);
    lastElapsed = elapsed;
    const t = elapsed * speed;
    const blend = state === 'flying' ? 18 : 10;

    // Clean eye blink (hidden completely when open — zero hovering visor!)
    const blinkCycle = (elapsed + blinkOffset) % 4.1;
    const isBlink = blinkCycle > 3.96;
    for (const lid of eyelids) {
      lid.visible = isBlink;
      lid.scale.y = isBlink ? 1.05 : 0.01;
    }

    // Target pose variables
    let bY = 0.8;
    let bRx = 0, bRy = 0, bRz = 0;
    let cRx = 0, cRy = 0, cRz = 0;
    let nRx = 0, nRy = 0;
    let hRx = 0, hRy = 0, hRz = 0;
    let laX = 0, laZ = -0.06, lfaX = -0.14, lhZ = 0;
    let raX = 0, raZ = 0.06, rfaX = -0.14, rhZ = 0;
    let llX = 0, llZ = 0, lkX = 0, lfX = 0;
    let rlX = 0, rlZ = 0, rkX = 0, rfX = 0;

    const breath = Math.sin(t * 2.1);

    if (state === 'idle') {
      bY = 0.8 + breath * 0.016;
      cRx = breath * 0.025;
      cRy = Math.sin(t * 0.7) * 0.05;
      bRz = Math.sin(t * 0.85) * 0.018;
      laZ = -0.08 + breath * 0.025;
      raZ = 0.08 - breath * 0.025;
      lfaX = -0.18 + Math.sin(t * 1.4) * 0.05;
      rfaX = -0.18 + Math.cos(t * 1.3) * 0.05;
      hRy = Math.sin(t * 0.75) * 0.1;
      nRx = breath * 0.02;
    } else if (state === 'lookAround') {
      bY = 0.8 + breath * 0.016;
      cRy = Math.sin(t * 0.9) * 0.18;
      hRy = Math.sin(t * 1.2) * 0.42;
      hRx = Math.sin(t * 0.6) * 0.08;
      laZ = -0.1;
      raZ = 0.1;
    } else if (state === 'walk') {
      const s = Math.sin(t * 7.4);
      const c = Math.cos(t * 7.4);
      bY = 0.8 + Math.abs(s) * 0.045;
      bRz = s * 0.032;
      cRy = -s * 0.09;
      cRx = 0.06;
      llX = s * 0.54;
      rlX = -s * 0.54;
      lkX = Math.max(0, -c) * 0.56;
      rkX = Math.max(0, c) * 0.56;
      lfX = Math.max(0, c) * -0.25;
      rfX = Math.max(0, -c) * -0.25;
      laX = -s * 0.42;
      raX = s * 0.42;
      lfaX = -0.26 - Math.max(0, -s) * 0.25;
      rfaX = -0.26 - Math.max(0, s) * 0.25;
    } else if (state === 'run') {
      const s = Math.sin(t * 12.6);
      const c = Math.cos(t * 12.6);
      bY = 0.8 + Math.abs(s) * 0.09;
      cRx = 0.2;
      cRy = -s * 0.14;
      llX = s * 0.9;
      rlX = -s * 0.9;
      lkX = Math.max(0, -c) * 1.08;
      rkX = Math.max(0, c) * 1.08;
      lfX = c * 0.28;
      rfX = -c * 0.28;
      laX = -s * 0.82;
      raX = s * 0.82;
      lfaX = -0.95;
      rfaX = -0.95;
    } else if (state === 'turn') {
      cRy = Math.sin(t * 3.0) * 0.2;
      hRy = Math.sin(t * 3.0) * 0.28;
      llX = 0.15 * Math.sin(t * 6.0);
      rlX = -0.15 * Math.sin(t * 6.0);
    } else if (state === 'jump') {
      cRx = -0.12;
      laZ = -0.82;
      raZ = 0.82;
      lfaX = -0.45;
      rfaX = -0.45;
      llX = -0.42;
      lkX = 0.85;
      rlX = 0.24;
      rkX = 0.42;
      lfX = 0.35;
      rfX = 0.2;
    } else if (state === 'land') {
      bY = 0.7;
      cRx = 0.24;
      llX = -0.35;
      rlX = -0.35;
      lkX = 0.65;
      rkX = 0.65;
      laZ = -0.25;
      raZ = 0.25;
    } else if (state === 'talk') {
      bY = 0.8 + breath * 0.02;
      cRy = Math.sin(t * 1.6) * 0.07;
      nRx = Math.sin(t * 4.4) * 0.05;
      hRx = Math.sin(t * 5.6) * 0.045;
      laX = -0.36 + Math.sin(t * 3.4) * 0.14;
      raX = -0.44 + Math.cos(t * 3.2) * 0.18;
      lfaX = -0.5 + Math.sin(t * 4.1) * 0.15;
      rfaX = -0.56 + Math.cos(t * 3.8) * 0.18;
      lhZ = Math.sin(t * 4.0) * 0.12;
      rhZ = Math.cos(t * 4.0) * 0.12;
      const talkAmt = Math.abs(Math.sin(t * 11.5)) * (currentMood === 'shock' ? 0.92 : 0.6);
      mouthOpen.visible = talkAmt > 0.2;
      mouth.visible = !mouthOpen.visible;
      mouthOpen.scale.set(1.05, 0.25 + talkAmt * 0.72, 1);
    } else if (state === 'wave') {
      bY = 0.8 + breath * 0.022;
      raZ = 2.45 + Math.sin(t * 8.5) * 0.22;
      raX = -0.2;
      rfaX = -0.25;
      rhZ = Math.sin(t * 8.5) * 0.28;
      laZ = -0.14;
      hRz = -0.06;
    } else if (state === 'impress') {
      bY = 0.8 + breath * 0.025;
      cRz = Math.sin(t * 1.6) * 0.05;
      raX = -0.78 + Math.sin(t * 2.8) * 0.18;
      raZ = 0.22;
      rfaX = -0.48;
      laX = -0.28;
      laZ = -0.36;
      hRz = Math.sin(t * 1.6) * 0.08;
    } else if (state === 'eat') {
      const chew = Math.sin(t * 4.8);
      raX = -0.78 - Math.max(0, chew) * 0.25;
      rfaX = -0.82 - Math.max(0, chew) * 0.34;
      raZ = -0.14;
      laX = -0.2;
      hRx = Math.max(0, chew) * 0.07;
      const chewAmt = Math.abs(Math.sin(t * 9.5)) * 0.55;
      mouthOpen.visible = chewAmt > 0.25;
      mouth.visible = !mouthOpen.visible;
      mouthOpen.scale.set(0.85, 0.2 + chewAmt * 0.55, 1);
    } else if (state === 'shock') {
      bY = 0.8 + Math.abs(Math.sin(t * 6.5)) * 0.035;
      cRx = -0.12;
      laX = -1.9;
      raX = -1.9;
      laZ = -0.4;
      raZ = 0.4;
      lfaX = -0.4;
      rfaX = -0.4;
      hRz = Math.sin(t * 14) * 0.04;
    } else if (state === 'flying') {
      bRx = t * 3.8;
      bRz = t * 2.8;
      laZ = -2.1;
      raZ = 2.1;
      llX = Math.sin(t * 13) * 0.6;
      rlX = -Math.sin(t * 13) * 0.6;
    } else if (state === 'fall') {
      bRx = -Math.PI / 2;
      bY = 0.32;
      laZ = -1.1;
      raZ = 1.1;
    } else if (state === 'attack') {
      cRx = 0.36;
      raX = -2.2 + Math.sin(t * 16) * 0.45;
      laX = -0.95;
      llX = -0.35;
      rlX = 0.4;
      lkX = 0.35;
    } else if (state === 'drySpoon') {
      bY = 0.8 + Math.sin(t * 1.4) * 0.015;
      nRx = 0.12;
      hRx = 0.14;
      laX = -0.72;
      laZ = 0.24;
      lfaX = -0.62;
      raX = -0.82 + Math.sin(t * 3.6) * 0.12;
      raZ = -0.22 + Math.cos(t * 3.6) * 0.1;
      rfaX = -0.68;
      if (towelMesh) {
        towelMesh.position.x = Math.sin(t * 4.5) * 0.075;
        towelMesh.rotation.z = Math.cos(t * 4.5) * 0.2;
      }
      if (spoonGroup) {
        spoonGroup.rotation.y = Math.sin(t * 2.2) * 0.18;
      }
    } else if (state === 'sit') {
      bY = 0.46;
      llX = -1.35;
      rlX = -1.35;
      lkX = 1.25;
      rkX = 1.25;
      raX = -0.45;
      rfaX = -0.35;
    } else if (state === 'lookUp') {
      nRx = -0.32;
      hRx = -0.36;
      cRx = -0.08;
    } else if (state === 'blessed') {
      cRx = -0.1;
      hRx = -0.14;
      laZ = -1.32 + Math.sin(t * 7.5) * 0.12;
      raZ = 1.32 - Math.sin(t * 7.5) * 0.12;
      lfaX = -0.4;
      rfaX = -0.4;
      bY = 0.8 + Math.abs(Math.sin(t * 4.5)) * 0.03;
    }

    // Apply optional look-at target (for dialogue focus)
    if (lookTarget) {
      head.getWorldPosition(tmpHeadWorld);
      const dx = lookTarget.x - tmpHeadWorld.x;
      const dz = lookTarget.z - tmpHeadWorld.z;
      const worldYaw = Math.atan2(dx, dz);
      let rel = worldYaw - root.rotation.y;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      hRy = THREE.MathUtils.clamp(rel, -0.85, 0.85);
      nRy = hRy * 0.25;
    }

    body.position.y = THREE.MathUtils.damp(body.position.y, bY, blend, dt);
    dampRot(body, bRx, bRy, bRz, blend, dt);
    dampRot(chest, cRx, cRy, cRz, blend, dt);
    dampRot(neck, nRx, nRy, 0, blend, dt);
    dampRot(head, hRx, hRy, hRz, blend, dt);

    dampRot(lArm.shoulder, laX, 0, laZ, blend, dt);
    dampRot(rArm.shoulder, raX, 0, raZ, blend, dt);
    dampRot(lArm.forearm, lfaX, 0, 0, blend, dt);
    dampRot(rArm.forearm, rfaX, 0, 0, blend, dt);
    dampRot(lArm.hand, 0, 0, lhZ, blend, dt);
    dampRot(rArm.hand, 0, 0, rhZ, blend, dt);

    dampRot(lLeg.hip, llX, 0, llZ, blend, dt);
    dampRot(rLeg.hip, rlX, 0, rlZ, blend, dt);
    dampRot(lLeg.knee, lkX, 0, 0, blend, dt);
    dampRot(rLeg.knee, rkX, 0, 0, blend, dt);
    dampRot(lLeg.foot, lfX, 0, 0, blend, dt);
    dampRot(rLeg.foot, rfX, 0, 0, blend, dt);
  };

  return {
    root,
    body,
    chest,
    neck,
    head,
    leftArm: lArm.shoulder,
    rightArm: rArm.shoulder,
    leftForearm: lArm.forearm,
    rightForearm: rArm.forearm,
    leftHand: lArm.hand,
    rightHand: rArm.hand,
    leftLeg: lLeg.hip,
    rightLeg: rLeg.hip,
    leftKnee: lLeg.knee,
    rightKnee: rLeg.knee,
    leftFoot: lLeg.foot,
    rightFoot: rLeg.foot,
    leftBrow,
    rightBrow,
    mouth,
    eyelids,
    shadow,
    propHand,
    spoonGroup,
    towelMesh,
    setExpression,
    setLookTarget: (target) => {
      lookTarget = target ? target.clone() : null;
    },
    animate,
  };
}

export interface BirdRig {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tail: THREE.Mesh;
  animate: (elapsed: number, flapSpeed?: number) => void;
}

export function createStylizedBird(): BirdRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.58 });
  const chestMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e2, roughness: 0.64 });
  const neckMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.28,
    roughness: 0.28,
    iridescence: 0.85,
  });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x4b5a6e, roughness: 0.66 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe8931a, roughness: 0.38 });
  const cereMat = new THREE.MeshStandardMaterial({ color: 0xf4a8b8, roughness: 0.55 });

  // Streamlined LatheGeometry pigeon torso (rotated forward along +Z)
  const bodyPts = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.14, -0.58),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.4, -0.02),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.24, 0.48),
    new THREE.Vector2(0.0, 0.54),
  ];
  const torsoGeo = new THREE.LatheGeometry(bodyPts, 18);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.scale.set(0.95, 0.82, 1.0);
  torso.castShadow = true;
  root.add(torso);

  // Subtle puffed breast plumage
  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), chestMat);
  breast.position.set(0, -0.06, 0.26);
  breast.scale.set(0.95, 0.9, 1.05);
  root.add(breast);

  // Iridescent collar neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.28, 14), neckMat);
  neck.position.set(0, 0.22, 0.38);
  neck.rotation.x = 0.28;
  root.add(neck);

  // Sculpted head + brow ridge + hooked beak + nostril cere
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), bodyMat);
  head.scale.set(0.92, 0.96, 1.12);
  head.position.set(0, 0.38, 0.54);
  head.castShadow = true;
  root.add(head);

  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), cereMat);
  cere.scale.set(1.2, 0.65, 0.9);
  cere.position.set(0, 0.38, 0.75);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.26, 10), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.14;
  beak.position.set(0, 0.34, 0.86);
  root.add(cere, beak);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.18 });
  const eyeBlack = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.08 });
  [-0.125, 0.125].forEach((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), eyeWhite);
    e.position.set(x, 0.43, 0.66);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeBlack);
    p.position.set(x > 0 ? 0.014 : -0.014, 0, 0.046);
    e.add(p);
    root.add(e);
  });

  // Fanned multi-feather tail (ExtrudeGeometry silhouette)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.14, 0);
  tailShape.lineTo(-0.38, -0.62);
  tailShape.lineTo(-0.14, -0.7);
  tailShape.lineTo(0, -0.74);
  tailShape.lineTo(0.14, -0.7);
  tailShape.lineTo(0.38, -0.62);
  tailShape.lineTo(0.14, 0);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
  tailGeo.rotateX(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, wingMat);
  tail.position.set(0, 0.06, -0.58);
  tail.rotation.x = 0.14;
  tail.castShadow = true;
  root.add(tail);

  // Layered articulated wings with fanned ExtrudeGeometry primary flight feathers!
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0.14);
  featherShape.quadraticCurveTo(0.55, 0.24, 1.05, 0.04);
  featherShape.quadraticCurveTo(1.25, -0.06, 1.38, -0.22);
  featherShape.lineTo(1.06, -0.28);
  featherShape.lineTo(1.16, -0.38);
  featherShape.lineTo(0.8, -0.34);
  featherShape.lineTo(0.86, -0.44);
  featherShape.lineTo(0.45, -0.34);
  featherShape.lineTo(0, -0.26);
  featherShape.closePath();

  const makeWing = (side: -1 | 1): THREE.Group => {
    const w = new THREE.Group();
    w.position.set(side * 0.28, 0.14, 0.08);
    const wingGeo = new THREE.ExtrudeGeometry(featherShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    wingGeo.rotateX(-Math.PI / 2);
    if (side < 0) wingGeo.scale(-1, 1, 1);
    const main = new THREE.Mesh(wingGeo, bodyMat);
    main.castShadow = true;
    // Secondary dark wing-bar plumage stripes
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.09), wingMat);
    bar1.position.set(side * 0.48, 0.025, -0.14);
    bar1.rotation.y = side * -0.12;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.11), tipMat);
    bar2.position.set(side * 1.04, 0.02, -0.2);
    bar2.rotation.y = side * -0.22;
    w.add(main, bar1, bar2);
    return w;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  root.add(leftWing, rightWing);

  // Articulated legs & splayed toes tucked back in flight
  const footMat = new THREE.MeshStandardMaterial({ color: 0xee6a44, roughness: 0.55 });
  [-0.13, 0.13].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.24, 6), footMat);
    leg.position.set(x, -0.28, -0.26);
    leg.rotation.x = 0.8;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.14), footMat);
    claw.position.set(x, -0.35, -0.36);
    root.add(leg, claw);
  });

  return {
    root,
    leftWing,
    rightWing,
    tail,
    animate: (elapsed: number, flapSpeed = 10) => {
      const f = Math.sin(elapsed * flapSpeed);
      leftWing.rotation.z = -0.14 + f * 0.58;
      rightWing.rotation.z = 0.14 - f * 0.58;
      tail.rotation.x = 0.12 + Math.sin(elapsed * flapSpeed * 0.5) * 0.08;
    },
  };
}

export interface DroneRig {
  root: THREE.Group;
  rotors: THREE.Group[];
  windCone: THREE.Mesh;
  animate: (elapsed: number, windStrength?: number) => void;
}

export function createDrone(): DroneRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.62,
    roughness: 0.28,
    clearcoat: 0.85,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.35 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.3 });

  // Beveled octagonal carbon-fiber chassis (ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.22, -0.32);
  hullShape.lineTo(0.22, -0.32);
  hullShape.lineTo(0.36, -0.14);
  hullShape.lineTo(0.36, 0.16);
  hullShape.lineTo(0.2, 0.34);
  hullShape.lineTo(-0.2, 0.34);
  hullShape.lineTo(-0.36, 0.16);
  hullShape.lineTo(-0.36, -0.14);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  hullGeo.center();
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.castShadow = true;
  root.add(hull);

  // Top battery canopy + cooling vents
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.72, clearcoat: 1.0 })
  );
  canopy.position.set(0, 0.1, 0.02);
  canopy.scale.set(1.18, 0.48, 1.15);
  root.add(canopy);

  // Front stabilized camera gimbal pod + glass lens
  const gimbalMount = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), metalMat);
  gimbalMount.position.set(0, -0.12, -0.26);
  const lensBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.12, 14), bodyMat);
  lensBody.rotation.x = Math.PI / 2;
  lensBody.position.set(0, -0.14, -0.34);
  const lensGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.052, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.06, metalness: 0.9, clearcoat: 1.0 })
  );
  lensGlass.position.set(0, -0.14, -0.402);
  lensGlass.rotation.y = Math.PI;
  root.add(gimbalMount, lensBody, lensGlass);

  // Skid landing gear rails
  [-0.28, 0.28].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -0.22, 0);
    [-0.18, 0.18].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), metalMat);
      strut.position.set(sx * 0.85, -0.12, sz);
      strut.rotation.z = sx > 0 ? -0.32 : 0.32;
      root.add(strut);
    });
    root.add(skid);
  });

  const rotors: THREE.Group[] = [];
  const corners: [number, number][] = [
    [-0.6, -0.46],
    [0.6, -0.46],
    [-0.6, 0.46],
    [0.6, 0.46],
  ];

  corners.forEach(([cx, cz]) => {
    // Curved TubeGeometry aerodynamic arm boom
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.35, 0.0, cz * 0.35),
      new THREE.Vector3(cx * 0.68, 0.04, cz * 0.68),
      new THREE.Vector3(cx, 0.06, cz),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.036, 8, false), bodyMat);
    arm.castShadow = true;
    root.add(arm);

    // Ribbed brushless motor bell
    const motorBell = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.085, 0.08, 14), metalMat);
    motorBell.position.set(cx, 0.08, cz);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 22), metalMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(cx, 0.1, cz);
    root.add(motorBell, guard);

    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      cz > 0 ? new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.55 }) : accentMat
    );
    led.position.set(cx, -0.01, cz);
    root.add(led);

    const rotor = new THREE.Group();
    rotor.position.set(cx, 0.13, cz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.04, 10), metalMat);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.056), bladeMat);
    const b2 = b1.clone();
    b2.rotation.y = Math.PI / 2;
    rotor.add(cap, b1, b2);
    root.add(rotor);
    rotors.push(rotor);
  });

  const windCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 4.8, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  windCone.rotation.x = Math.PI / 2;
  windCone.position.set(0, 0, -2.5);
  root.add(windCone);

  return {
    root,
    rotors,
    windCone,
    animate: (elapsed: number, windStrength = 0) => {
      rotors.forEach((r, i) => {
        r.rotation.y = elapsed * (i % 2 === 0 ? 36 : -36);
      });
      const mat = windCone.material as THREE.MeshBasicMaterial;
      mat.opacity = windStrength * (0.18 + 0.06 * Math.sin(elapsed * 22));
      windCone.rotation.z = elapsed * 14;
      windCone.scale.setScalar(0.85 + windStrength * 0.42);
    },
  };
}

export function createWoodenSpoon(renderer?: THREE.WebGLRenderer): THREE.Group {
  const g = new THREE.Group();
  const woodPBR = renderer ? createPBRTextureSet(renderer, 'wood', 2, 3, 64) : undefined;
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xc2854d,
    map: renderer ? createWoodGrainTexture(renderer) : null,
    normalMap: woodPBR?.normalMap ?? null,
    aoMap: woodPBR?.aoMap ?? null,
    aoMapIntensity: 0.65,
    roughness: 0.72,
    metalness: 0.04,
  });
  // Turned LatheGeometry handle with ergonomic taper & flared pommel
  const hPts = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.036, -0.42),
    new THREE.Vector2(0.048, -0.32),
    new THREE.Vector2(0.036, -0.1),
    new THREE.Vector2(0.028, 0.16),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.0, 0.38),
  ];
  const handle = new THREE.Mesh(ensureUv1(new THREE.LatheGeometry(hPts, 16)), woodMat);
  handle.castShadow = true;

  const bowl = new THREE.Mesh(ensureUv1(new THREE.SphereGeometry(0.165, 22, 16)), woodMat);
  bowl.scale.set(0.86, 1.28, 0.36);
  bowl.position.set(0, 0.46, 0.02);
  bowl.castShadow = true;

  const hollow = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x6e3e18, roughness: 0.88 })
  );
  hollow.scale.set(0.8, 1.14, 0.24);
  hollow.position.set(0, 0.46, 0.068);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 14), woodMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.28;

  g.add(handle, bowl, hollow, collar);
  return g;
}

export function createChickenNugget(): THREE.Group {
  const g = new THREE.Group();
  const nugPBR = createPBRTextureSet(undefined, 'nugget', 2, 2, 64);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    normalMap: nugPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    aoMap: nugPBR.aoMap,
    aoMapIntensity: 0.72,
    roughnessMap: nugPBR.roughnessMap,
    roughness: 0.9,
    metalness: 0.01,
  });
  // Organically perturbed crispy breaded geometry (never a plain sphere!)
  const geo = ensureUv1(new THREE.IcosahedronGeometry(0.115, 2));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = tileFbm2D(vx * 3.1 + 0.5, vz * 3.1 + 0.5, 4, 3, 77);
    const scale = 0.86 + n * 0.34;
    pos.setXYZ(i, vx * scale * 1.24, vy * scale * 0.56, vz * scale * 0.94);
  }
  geo.computeVertexNormals();
  const main = new THREE.Mesh(geo, mat);
  main.castShadow = true;
  g.add(main);
  return g;
}

/**
 * Modeled park tree with tapered curved trunk, forked branches, and multi-layered organic leaf clusters.
 */
export function createParkTree(scale = 1, tintOffset = 0): THREE.Group {
  const g = new THREE.Group();
  const barkPBR = createPBRTextureSet(undefined, 'bark', 2, 3, 64);
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    normalMap: barkPBR.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    aoMap: barkPBR.aoMap,
    aoMapIntensity: 0.72,
    roughness: 0.94,
  });

  // Root flare buttresses grounding the trunk organically
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + tintOffset;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 0.52, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.34, 0.16, Math.sin(a) * 0.34),
      new THREE.Vector3(Math.cos(a) * 0.58, 0.0, Math.sin(a) * 0.58),
    ]);
    const root = new THREE.Mesh(ensureUv1(new THREE.TubeGeometry(rootCurve, 8, 0.085, 6, false)), barkMat);
    g.add(root);
  }

  // Curved organic multi-segment main trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 1.0, 0.03),
    new THREE.Vector3(-0.08, 2.2, 0.06),
    new THREE.Vector3(0.02, 3.05, -0.02),
  ]);
  const trunk = new THREE.Mesh(ensureUv1(new THREE.TubeGeometry(trunkCurve, 12, 0.22, 10, false)), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Forked secondary branches
  [
    [0.02, 2.0, 0.04, 0.95, 2.95, 0.22],
    [-0.04, 2.1, 0.0, -0.92, 2.85, -0.2],
    [0.0, 2.35, -0.04, 0.16, 3.1, -0.88],
    [0.02, 2.45, 0.06, -0.14, 3.25, 0.85],
  ].forEach(([x0, y0, z0, x1, y1, z1]) => {
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) * 0.55, (y0 + y1) * 0.52, (z0 + z1) * 0.55),
      new THREE.Vector3(x1, y1, z1),
    ]);
    const b = new THREE.Mesh(new THREE.TubeGeometry(bc, 8, 0.075, 7, false), barkMat);
    b.castShadow = true;
    g.add(b);
  });

  const greens = [0x3d7a42, 0x4c8c4c, 0x336939, 0x5a9652];
  const baseCol = new THREE.Color(greens[Math.abs(Math.floor(tintOffset * 4)) % greens.length]);
  const leafPBR = createPBRTextureSet(undefined, 'grass', 2, 2, 64);
  const matMain = new THREE.MeshStandardMaterial({
    color: baseCol,
    normalMap: leafPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    aoMap: leafPBR.aoMap,
    aoMapIntensity: 0.65,
    roughness: 0.86,
  });
  const matLight = new THREE.MeshStandardMaterial({
    color: baseCol.clone().offsetHSL(0.02, 0.02, 0.07),
    normalMap: leafPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.84,
  });

  const clusters: [number, number, number, number, boolean][] = [
    [0, 3.35, 0, 1.16, false],
    [-0.95, 2.85, 0.3, 0.82, false],
    [0.95, 2.9, -0.22, 0.86, false],
    [0.2, 3.9, 0.22, 0.76, true],
    [-0.38, 3.6, -0.46, 0.72, true],
    [0.55, 3.4, 0.55, 0.66, true],
    [-0.12, 3.15, -0.92, 0.64, false],
    [0.12, 3.25, 0.92, 0.64, true],
  ];
  clusters.forEach(([x, y, z, r, light]) => {
    const geo = ensureUv1(new THREE.IcosahedronGeometry(r, 2));
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const vx = p.getX(k);
      const vy = p.getY(k);
      const vz = p.getZ(k);
      const n = tileFbm2D(vx + 0.5, vz + 0.5, 4, 2, 19);
      const s = 0.86 + n * 0.28;
      p.setXYZ(k, vx * s * 1.14, vy * s * 0.8, vz * s * 1.06);
    }
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, light ? matLight : matMain);
    c.position.set(x, y, z);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  });
  g.scale.setScalar(scale);
  return g;
}

export function createPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkPBR = createPBRTextureSet(undefined, 'bark', 2, 4, 64);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x926b47,
    normalMap: barkPBR.normalMap,
    aoMap: barkPBR.aoMap,
    aoMapIntensity: 0.72,
    roughness: 0.9,
  });

  // Smooth organically curving tapered palm trunk along CatmullRomCurve3
  const leanX = 1.05 + Math.random() * 0.55;
  const leanZ = (Math.random() - 0.5) * 0.55;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.18, 1.9, leanZ * 0.18),
    new THREE.Vector3(leanX * 0.55, 3.9, leanZ * 0.5),
    new THREE.Vector3(leanX * 0.9, 5.5, leanZ * 0.85),
    new THREE.Vector3(leanX, 6.6, leanZ),
  ]);

  const radialSegs = 12;
  const heightSegs = 20;
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, heightSegs, 0.24, radialSegs, false);
  // Taper radius smoothly from flared root base to slender crown shaft with subtle growth rings
  const posAttr = trunkGeo.attributes.position as THREE.BufferAttribute;
  const tmpPt = new THREE.Vector3();
  const centerPt = new THREE.Vector3();
  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs;
    trunkCurve.getPointAt(t, centerPt);
    const flare = t < 0.1 ? 1.45 - t * 4.5 : 1.0;
    const taper = (1.12 - t * 0.46) * flare;
    const ring = 1.0 + Math.sin(t * Math.PI * 18) * 0.055;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      tmpPt.fromBufferAttribute(posAttr, idx).sub(centerPt).multiplyScalar(taper * ring).add(centerPt);
      posAttr.setXYZ(idx, tmpPt.x, tmpPt.y, tmpPt.z);
    }
  }
  trunkGeo.computeVertexNormals();
  ensureUv1(trunkGeo);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Crown shaft collar at top of trunk
  const crown = new THREE.Group();
  const topPt = trunkCurve.getPointAt(1);
  crown.position.copy(topPt);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.78 })
  );
  shaft.position.y = -0.15;
  crown.add(shaft);

  // 14 gracefully arched tropical fronds built with tapered drooping curved leaf ribbons
  const frondPalette = [0x267339, 0x2f8541, 0x3b9b49, 0x4aad4c];
  const frondCount = 14;
  for (let i = 0; i < frondCount; i++) {
    const tier = i < 5 ? 0 : i < 10 ? 1 : 2;
    const frondGroup = new THREE.Group();
    frondGroup.rotation.y = (i / frondCount) * Math.PI * 2 + tier * 0.31;
    const frondLen = tier === 0 ? 2.55 : tier === 1 ? 3.25 : 3.55;
    const archPeak = tier === 0 ? 1.15 : tier === 1 ? 0.8 : 0.42;
    const tipDrop = tier === 0 ? 0.35 : tier === 1 ? -0.42 : -1.25;

    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(frondLen * 0.32, archPeak, 0),
      new THREE.Vector3(frondLen * 0.68, archPeak * 0.55 + tipDrop * 0.35, 0),
      new THREE.Vector3(frondLen, tipDrop, 0),
    ]);
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x4a8f45, roughness: 0.76 });
    const rib = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 10, 0.028, 5, false), ribMat);
    frondGroup.add(rib);

    // Tapered curved frond canopy sheet (split V-fold left/right so sunlight catches both faces!)
    const segsU = 10;
    const leafGeo = new THREE.PlaneGeometry(frondLen, 1, segsU, 2);
    const lp = leafGeo.attributes.position as THREE.BufferAttribute;
    const spPt = new THREE.Vector3();
    for (let v = 0; v <= 2; v++) {
      const side = v === 0 ? -1 : v === 2 ? 1 : 0;
      for (let u = 0; u <= segsU; u++) {
        const t = u / segsU;
        spineCurve.getPointAt(t, spPt);
        const width = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.68;
        const droopY = side !== 0 ? -Math.abs(width) * 0.42 : 0.03;
        lp.setXYZ(v * (segsU + 1) + u, spPt.x, spPt.y + droopY, side * width);
      }
    }
    leafGeo.computeVertexNormals();
    const leafMat = new THREE.MeshStandardMaterial({
      color: frondPalette[i % frondPalette.length],
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const frondSheet = new THREE.Mesh(leafGeo, leafMat);
    frondSheet.castShadow = true;
    frondGroup.add(frondSheet);

    crown.add(frondGroup);
  }

  // Clustered coconuts nestled cleanly beneath crown
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.86 });
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + 0.3;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), cocoMat);
    coco.scale.set(0.95, 1.12, 0.95);
    coco.position.set(Math.cos(a) * 0.22, -0.22, Math.sin(a) * 0.22);
    crown.add(coco);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function createMcChaosBag(): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xc29258, roughness: 0.88 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.28), bagMat);
  bag.position.y = 0.28;
  bag.castShadow = true;
  // Folded crinkled top cuff
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.1, 0.3), new THREE.MeshStandardMaterial({ color: 0xb18249, roughness: 0.92 }));
  cuff.position.set(0, 0.54, 0);
  cuff.rotation.z = 0.04;
  // Red stripe & golden arches
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.495, 0.12, 0.295),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.58 })
  );
  stripe.position.y = 0.33;
  const archMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 });
  const a1 = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), archMat);
  a1.position.set(-0.055, 0.29, 0.15);
  const a2 = a1.clone();
  a2.position.x = 0.055;
  // Cute fries carton peeking out of top
  const fryBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.1), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
  fryBox.position.set(0.11, 0.62, 0);
  fryBox.rotation.z = -0.18;
  const fryMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const fry = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.024), fryMat);
    fry.position.set(0.08 + i * 0.028, 0.72 + (i % 2) * 0.025, 0);
    fry.rotation.z = -0.16 + (i - 1.5) * 0.08;
    g.add(fry);
  }
  g.add(bag, cuff, stripe, a1, a2, fryBox);
  return g;
}

export function createCollectibleStar(color = 0xfbbf24): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.72,
    })
  );
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.036, 8, 24),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.58 })
  );
  g.add(core, halo);
  return g;
}

export function createCollectibleCap(color = 0xd9921c): THREE.Group {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: 0x111827, emissive: color, emissiveIntensity: 0.2, roughness: 0.5 })
  );
  const brim = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.032, 0.22),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, roughness: 0.45 })
  );
  brim.position.set(0, 0.01, 0.26);
  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.028, 6, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  glowRing.rotation.x = Math.PI / 2;
  g.add(dome, brim, glowRing);
  return g;
}

/**
 * Modeled modern city sedan/taxi with extruded profile, sloped glass cabin, wheel arches, rims, bumpers, mirrors, and lamps.
 */
export function createStylizedCar(bodyColor = 0xeab308, isTaxi = false): THREE.Group {
  const car = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x182230,
    roughness: 0.1,
    metalness: 0.72,
    clearcoat: 1.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.6 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.9 });

  // Curved extruded side profile with real wheel arch cutouts & beveled roof arch
  const shape = new THREE.Shape();
  shape.moveTo(-2.22, 0.32);
  shape.lineTo(-1.74, 0.32);
  shape.absarc(-1.32, 0.36, 0.42, Math.PI, 0, true);
  shape.lineTo(0.9, 0.32);
  shape.absarc(1.32, 0.36, 0.42, Math.PI, 0, true);
  shape.lineTo(2.22, 0.34);
  shape.quadraticCurveTo(2.26, 0.72, 2.08, 0.86);
  shape.quadraticCurveTo(1.52, 0.94, 1.32, 0.95);
  shape.quadraticCurveTo(0.98, 1.48, 0.46, 1.52);
  shape.lineTo(-0.48, 1.52);
  shape.quadraticCurveTo(-1.02, 1.48, -1.42, 0.94);
  shape.quadraticCurveTo(-2.06, 0.88, -2.22, 0.68);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.72,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  extrudeGeo.center();
  extrudeGeo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(extrudeGeo, paintMat);
  body.position.y = 0.88;
  body.castShadow = true;
  car.add(body);

  // Curved glass cabin band & flush sloped front/rear windshields
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.36, 1.24), glassMat);
  sideGlass.position.set(0, 1.22, -0.02);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.06), glassMat);
  frontGlass.position.set(0, 1.2, 0.96);
  frontGlass.rotation.x = -0.72;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 0.06), glassMat);
  rearGlass.position.set(0, 1.2, -0.96);
  rearGlass.rotation.x = 0.74;
  car.add(sideGlass, frontGlass, rearGlass);

  // Rounded front & rear bumpers
  const frontBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 14), trimMat);
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.42, 2.2);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -2.2;
  car.add(frontBumper, rearBumper);

  // Front radiator grille slats & rear twin chrome exhausts
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.22, 0.06), trimMat);
  grille.position.set(0, 0.58, 2.22);
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  [-0.06, 0.0, 0.06].forEach((gy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.024, 0.07), chromeMat);
    slat.position.set(0, 0.58 + gy, 2.225);
    car.add(slat);
  });
  [-0.52, 0.52].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 14), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.34, -2.26);
    car.add(pipe);
  });

  // Sculpted side mirrors & chrome door handles
  [-1.02, 1.02].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), paintMat);
    mirror.scale.set(1.2, 0.72, 0.9);
    mirror.position.set(mx, 1.02, 0.65);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.16, 4, 8), chromeMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(mx > 0 ? 0.98 : -0.98, 0.88, 0.12);
    car.add(mirror, handle);
  });

  // Wheels with contoured sidewalls, wheel arch flares & multi-spoke alloy rims
  const wCoords: [number, number, number][] = [
    [-0.96, 0.36, 1.32],
    [0.96, 0.36, 1.32],
    [-0.96, 0.36, -1.32],
    [0.96, 0.36, -1.32],
  ];
  wCoords.forEach(([x, y, z]) => {
    const flare = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 8, 18, Math.PI), paintMat);
    flare.rotation.y = Math.PI / 2;
    flare.position.set(x > 0 ? x - 0.02 : x + 0.02, y, z);
    car.add(flare);

    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 28), tireMat);
    tire.rotation.z = Math.PI / 2;
    const sidewall = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 24), tireMat);
    sidewall.rotation.y = Math.PI / 2;
    sidewall.position.x = x > 0 ? 0.095 : -0.095;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 20), rimMat);
    rim.rotation.z = Math.PI / 2;
    for (let sp = 0; sp < 5; sp++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.38, 6), rimMat);
      spoke.rotation.x = (sp / 5) * Math.PI;
      spoke.position.x = x > 0 ? 0.12 : -0.12;
      wg.add(spoke);
    }
    wg.add(tire, sidewall, rim);
    car.add(wg);
  });

  // Sculpted headlights & taillights (restrained emissive so bloom stays clean)
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffe4a0, emissiveIntensity: 1.4 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.35 });
  [-0.62, 0.62].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hlMat);
    hl.scale.set(1.4, 0.58, 0.45);
    hl.position.set(lx, 0.72, 2.2);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), tlMat);
    tl.position.set(lx, 0.72, -2.2);
    car.add(hl, tl);
  });

  // Optional glowing roof taxi sign
  if (isTaxi) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.19, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.25 })
    );
    sign.position.set(0, 1.66, 0);
    car.add(sign);
  }

  return car;
}

/**
 * Modeled metallic Bloom sparkling energy drink can (Kylee's favorite drink!)
 * with custom pastel wrap label, metallic lid, pull-tab, and optional striped straw.
 */
export function createBloomCan(renderer?: THREE.WebGLRenderer, withStraw = true): THREE.Group {
  const g = new THREE.Group();
  const labelTex = createBloomCanTexture(renderer);

  const canMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    roughness: 0.24,
    metalness: 0.28,
    clearcoat: 0.85,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  });

  // Sculpted beverage can body (bottom at y = 0)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.44, 24), canMat);
  body.position.y = 0.24;
  body.rotation.y = Math.PI * 0.5; // face "Bloom" forward cleanly
  body.castShadow = true;
  g.add(body);

  // Tapered metallic bottom rim & upper shoulder
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.032, 24), metalMat);
  base.position.y = 0.016;
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.115, 0.048, 24), metalMat);
  shoulder.position.y = 0.484;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.01, 8, 24), metalMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.508;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.075), metalMat);
  tab.position.set(0, 0.514, -0.02);
  g.add(base, shoulder, rim, tab);

  if (withStraw) {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xff85a9, roughness: 0.35 });
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 10), strawMat);
    straw.position.set(0.02, 0.62, 0.02);
    straw.rotation.z = -0.18;
    g.add(straw);
  }
  return g;
}

/**
 * Cute modeled iced coffee cup with clear tumbler, pink cozy sleeve, ice cubes, domed lid & straw.
 */
export function createCuteCoffeeCup(): THREE.Group {
  const g = new THREE.Group();
  const drink = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.16, 0.48, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xc89b72, roughness: 0.25, clearcoat: 0.85 })
  );
  drink.position.y = 0.25;
  drink.castShadow = true;

  const milkLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.2, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef3e2, roughness: 0.55 })
  );
  milkLayer.position.y = 0.42;

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.178, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: 0.78 })
  );
  sleeve.position.y = 0.26;

  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.214, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.15, transparent: true, opacity: 0.72 })
  );
  lid.position.y = 0.48;

  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 })
  );
  straw.position.set(0.02, 0.66, 0);
  straw.rotation.z = -0.14;

  g.add(drink, milkLayer, sleeve, lid, straw);
  return g;
}

/**
 * Stylized glossy bird poop projectile with organic teardrop profile, pale olive-brown core swirl,
 * curled tip, and tiny trailing satellite droplets so it unmistakably reads as bird poop.
 */
export function createBirdPoop(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xfaf7ef,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const oliveCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x6f7354,
    roughness: 0.22,
    clearcoat: 0.9,
  });

  // Sculpted Lathe teardrop falling downward (rounded heavy bottom, tapered swirling tail pointing UP)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.58),
    new THREE.Vector2(0.32, -0.5),
    new THREE.Vector2(0.48, -0.26),
    new THREE.Vector2(0.44, 0.04),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.14, 0.62),
    new THREE.Vector2(0.04, 0.92),
    new THREE.Vector2(0.0, 1.02),
  ];
  const dropGeo = new THREE.LatheGeometry(pts, 20);
  const mainDrop = new THREE.Mesh(dropGeo, whiteMat);
  mainDrop.castShadow = true;
  g.add(mainDrop);

  // Soft olive-gray-brown organic center dollop nested inside the white base
  const coreBlob = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), oliveCoreMat);
  coreBlob.scale.set(1.05, 0.78, 1.05);
  coreBlob.position.set(0.08, -0.24, 0.16);
  g.add(coreBlob);

  // Curled side lobe so silhouette is asymmetrical & organic
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteMat);
  lobe.scale.set(1.2, 0.85, 0.9);
  lobe.position.set(-0.28, -0.18, -0.06);
  g.add(lobe);

  // Trailing mini splatter droplets
  [
    [0.24, 0.78, 0.16, 0.11],
    [-0.18, 1.15, -0.1, 0.085],
    [0.08, 1.42, 0.05, 0.065],
    [-0.28, 0.56, 0.22, 0.09],
  ].forEach(([dx, dy, dz, r], idx) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), idx === 3 ? oliveCoreMat : whiteMat);
    d.scale.set(0.9, 1.35, 0.9);
    d.position.set(dx, dy, dz);
    g.add(d);
  });

  return g;
}

/**
 * Organic multi-lobe bird poop splat for ground impact — glossy creamy splatter lobes,
 * olive-gray-brown center swirl, and flung satellite droplets (never a flat circle!).
 */
export function createBirdPoopSplat(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9f6ec,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const oliveMat = new THREE.MeshPhysicalMaterial({
    color: 0x6c7050,
    roughness: 0.22,
    clearcoat: 0.9,
  });

  // Irregular wavy splatter silhouette
  const shape = new THREE.Shape();
  const spikes = 16;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const rad = i % 2 === 0 ? 1.05 + Math.sin(i * 2.1) * 0.22 : 0.62 + Math.cos(i * 1.7) * 0.12;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const splatGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  splatGeo.rotateX(-Math.PI / 2);
  const splatMesh = new THREE.Mesh(splatGeo, whiteMat);
  g.add(splatMesh);

  // Raised creamy mound + olive-brown swirl core
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), whiteMat);
  mound.scale.set(1.2, 0.34, 1.1);
  mound.position.set(0.05, 0.08, -0.04);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), oliveMat);
  core.scale.set(1.15, 0.42, 0.92);
  core.position.set(-0.04, 0.12, 0.06);
  const coreTwist = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), oliveMat);
  coreTwist.scale.set(1.0, 0.55, 1.0);
  coreTwist.position.set(0.08, 0.18, -0.02);
  g.add(mound, core, coreTwist);

  // Radial flung satellite droplets
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const dist = 1.2 + (i % 3) * 0.28;
    const r = 0.09 + (i % 3) * 0.045;
    const droplet = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i % 4 === 0 ? oliveMat : whiteMat);
    droplet.scale.set(1.25, 0.28, 0.95);
    droplet.position.set(Math.cos(a) * dist, 0.035, Math.sin(a) * dist);
    droplet.rotation.y = -a;
    g.add(droplet);
  }
  return g;
}

