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
    shirtHex: 0xf46b82,
    sleeveHex: 0xf8f3eb,
    pantsHex: 0x3b6796,
    shoeHex: 0xf8fafc,
    shoeAccent: 0xf46b82,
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
    skinHex: 0xdfb08c,
    shirtHex: 0xe6e1d6, // Off-white rugged fitted tee/tank (Vice City Jason look)
    sleeveHex: 0x55604c, // Olive short rolled sleeves / trim contrast
    pantsHex: 0x334863, // Faded coastal denim jeans
    shoeHex: 0x4b3b2e, // Rugged brown leather boots
    shoeAccent: 0x2a211a,
    soleHex: 0x1e1b18,
    hairHex: 0x3d281a, // Short cropped dark-brown hair
    browHex: 0x2f1e13,
    irisHex: 0x4f6d63, // Hazel-green eyes
    mouthHex: 0x7c3b34,
    allBlackSuit: false,
    isCloaked: false,
    heightScale: 1.08,
    torsoWidth: 1.06,
    shoulderSpan: 0.325,
    hipWidth: 0.95,
    limbScale: 1.02,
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

export function createCharacter(
  id: CharacterId,
  renderer?: THREE.WebGLRenderer,
  pedestrianColor?: number
): StylizedCharacter {
  const root = new THREE.Group();
  const body = new THREE.Group(); // hip pivot at y = 0.80
  body.position.set(0, 0.8, 0);
  root.add(body);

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
  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.62, metalness: 0.0 });
  const shirtMat = spec.allBlackSuit
    ? new THREE.MeshPhysicalMaterial({
        color: 0x060608,
        roughness: 0.16,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: shirtTex,
        normalMap: fabricPBR?.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        aoMap: fabricPBR?.aoMap,
        aoMapIntensity: 0.45,
        roughness: spec.isCloaked ? 0.92 : 0.78,
        metalness: 0.01,
      });
  const sleeveMat = spec.allBlackSuit
    ? shirtMat
    : new THREE.MeshStandardMaterial({
        color: spec.sleeveHex,
        normalMap: fabricPBR?.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: spec.isCloaked ? 0.92 : 0.76,
        metalness: 0.01,
      });
  const pantsMat = spec.allBlackSuit
    ? shirtMat
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pantsTex,
        normalMap: fabricPBR?.normalMap,
        normalScale: new THREE.Vector2(0.38, 0.38),
        aoMap: fabricPBR?.aoMap,
        aoMapIntensity: 0.45,
        roughness: 0.84,
        metalness: 0.01,
      });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairHex,
    roughness: id === 'chloe' ? 0.56 : 0.68,
    metalness: id === 'chloe' ? 0.06 : 0.03,
  });

  // Pelvis / Hips centered at body origin (pleated flared skirt for Chloe, tailored waistband for others)
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1526,
    normalMap: fabricPBR?.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    aoMap: fabricPBR?.aoMap,
    aoMapIntensity: 0.72,
    roughness: 0.92,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const robeTrimMat = new THREE.MeshStandardMaterial({ color: 0x8b6b3e, metalness: 0.55, roughness: 0.42 });

  if (!spec.isCloaked) {
    const hips = new THREE.Mesh(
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
          ),
      pantsMat
    );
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
  const torso = new THREE.Mesh(ensureUv1(torsoGeo), spec.isCloaked ? robeMat : shirtMat);
  torso.position.y = 0.0;
  torso.scale.set(1, 1, spec.isCloaked ? 0.86 : 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  chest.add(torso);

  // Sculpted shoulder girdle (or draped layered mantle capelet for Mysterious Figure)
  if (!spec.isCloaked) {
    const shoulders = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.092, spec.shoulderSpan * 1.54, 8, 14),
      shirtMat
    );
    shoulders.rotation.z = Math.PI / 2;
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
    const tee = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.52, 0.075),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 })
    );
    tee.position.set(0, 0.29, 0.155);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.028, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.59;
    const hemBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.192 * spec.torsoWidth, 0.026, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.68 })
    );
    hemBand.rotation.x = Math.PI / 2;
    hemBand.scale.set(1, 0.78, 1);
    hemBand.position.y = 0.02;
    chest.add(tee, collar, hemBand);
    [-0.072, 0.072].forEach((bx) => {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.46, 0.032),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.68 })
      );
      trim.position.set(bx, 0.29, 0.186);
      chest.add(trim);
    });
    // Cute varsity letter patch
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(0.044, 14),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
    );
    patch.position.set(0.13, 0.39, 0.185);
    patch.rotation.y = 0.28;
    chest.add(patch);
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
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x27352c, roughness: 0.78 });
    const vestL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.34), vestMat);
    vestL.position.set(-0.105, 0.3, 0.005);
    vestL.castShadow = true;
    const vestR = vestL.clone();
    vestR.position.x = 0.105;
    const zip = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.52, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.26 })
    );
    zip.position.set(0, 0.3, 0.175);
    [-0.105, 0.105].forEach((px) => {
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.1, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x1f2b24, roughness: 0.82 })
      );
      pocket.position.set(px, 0.36, 0.18);
      chest.add(pocket);
    });
    chest.add(vestL, vestR, zip);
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
    // Rugged ribbed collar, subtle silver chain, and wristwatch vibe
    const henleyCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.02, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xd6d0c4, roughness: 0.82 })
    );
    henleyCollar.rotation.x = Math.PI / 2;
    henleyCollar.position.y = 0.595;
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.008, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.2 })
    );
    chain.rotation.x = Math.PI * 0.62;
    chain.position.set(0, 0.52, 0.055);
    const beltBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.055, 0.032),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.85, roughness: 0.28 })
    );
    beltBuckle.position.set(0, 0.02, 0.165);
    chest.add(henleyCollar, chain, beltBuckle);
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

  // Articulated Neck & Smooth Sculpted LatheGeometry Head (no awkward floating jaw sphere!)
  const neck = new THREE.Group();
  neck.position.set(0, 0.62, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.086, 0.145, 14),
    spec.isCloaked ? robeMat : skinMat
  );
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.255, 0);
  neck.add(head);

  if (spec.isCloaked) {
    // Deep shadowed cowl face recess — no goofy floating skin ball!
    const shadowHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0x06040a, roughness: 1.0 })
    );
    shadowHead.scale.set(0.92, 1.04, 0.94);
    head.add(shadowHead);
  } else {
    const headProfile = [
      new THREE.Vector2(0.0, -0.2),
      new THREE.Vector2(0.065, -0.188),
      new THREE.Vector2(0.138, -0.138),
      new THREE.Vector2(0.188, -0.06),
      new THREE.Vector2(0.212, 0.03),
      new THREE.Vector2(0.214, 0.12),
      new THREE.Vector2(0.186, 0.195),
      new THREE.Vector2(0.12, 0.236),
      new THREE.Vector2(0.0, 0.246),
    ];
    const cranium = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 26), skinMat);
    cranium.scale.set(0.96, 1.0, 0.98);
    cranium.castShadow = true;
    head.add(cranium);

    // Sculpted ears with soft curved rim
    const earGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.204, 0.005, -0.008);
    earL.scale.set(0.54, 1.12, 0.78);
    const earR = earL.clone();
    earR.position.x = 0.204;
    head.add(earL, earR);
  }

  // Eyes, Expressive Catchlights, Cute Lashes, Blush & Curved Eyelids
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.14 });
  const irisMat = new THREE.MeshStandardMaterial({ color: spec.irisHex, roughness: 0.16 });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: spec.isCloaked ? 0xfbbf24 : 0x090b10,
    emissive: spec.isCloaked ? 0xf59e0b : 0x000000,
    emissiveIntensity: spec.isCloaked ? 1.1 : 0,
    roughness: 0.08,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const isGirl = id === 'kylee' || id === 'chloe';
  const eyelids: THREE.Mesh[] = [];
  [-0.068, 0.068].forEach((ex, sideIdx) => {
    const eyeAngle = sideIdx === 0 ? -0.32 : 0.32;
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.024, 0.197);
    eyeGroup.rotation.y = eyeAngle;
    head.add(eyeGroup);

    const eyeRadius = spec.isCloaked ? 0.032 : isGirl ? 0.044 : 0.038;
    const sclera = new THREE.Mesh(
      new THREE.CircleGeometry(eyeRadius, 18),
      spec.isCloaked ? pupilMat : eyeWhiteMat
    );
    sclera.scale.set(1.06, isGirl ? 1.05 : 0.96, 1.0);
    eyeGroup.add(sclera);

    if (!spec.isCloaked) {
      // Dark upper lash-line rim for crisp readable expression on all characters
      const upperLine = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius * 0.98, isGirl ? 0.007 : 0.0048, 6, 16, Math.PI * 0.88),
        new THREE.MeshStandardMaterial({ color: spec.browHex, roughness: 0.55 })
      );
      upperLine.position.set(0, 0.004, 0.003);
      upperLine.rotation.z = Math.PI * 0.06;
      eyeGroup.add(upperLine);

      const iris = new THREE.Mesh(new THREE.CircleGeometry(isGirl ? 0.028 : 0.024, 16), irisMat);
      iris.position.set(0, -0.001, 0.004);
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(isGirl ? 0.015 : 0.013, 14), pupilMat);
      pupil.position.set(0, 0, 0.003);
      const shineBig = new THREE.Mesh(new THREE.CircleGeometry(0.0068, 10), catchlightMat);
      shineBig.position.set(0.009, 0.009, 0.005);
      const shineSm = new THREE.Mesh(new THREE.CircleGeometry(0.0036, 8), catchlightMat);
      shineSm.position.set(-0.007, -0.006, 0.005);
      iris.add(pupil, shineBig, shineSm);
      eyeGroup.add(iris);

      // Smooth thin curved eyelid disc (replaces blocky floating skin box!)
      const lid = new THREE.Mesh(new THREE.CircleGeometry(eyeRadius * 1.12, 16), skinMat);
      lid.position.set(0, 0.008, 0.009);
      lid.scale.set(1.12, 0.01, 1.0);
      eyeGroup.add(lid);
      eyelids.push(lid);
    }
  });

  // Soft rosy blush cheeks for Kylee & Chloe
  if (isGirl) {
    const blushMat = new THREE.MeshBasicMaterial({
      color: id === 'kylee' ? 0xfb7185 : 0xf472b6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    [-0.12, 0.12].forEach((bx) => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), blushMat);
      blush.position.set(bx, -0.036, 0.186);
      blush.rotation.y = bx < 0 ? -0.46 : 0.46;
      blush.scale.set(1.25, 0.72, 1);
      head.add(blush);
    });
  }

  const browMat = new THREE.MeshStandardMaterial({ color: spec.browHex, roughness: 0.72 });
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(isGirl ? 0.006 : 0.008, 0.056, 4, 8), browMat);
  leftBrow.position.set(-0.068, 0.072, 0.2);
  leftBrow.rotation.set(0, -0.28, Math.PI / 2 + 0.08);
  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(isGirl ? 0.006 : 0.008, 0.056, 4, 8), browMat);
  rightBrow.position.set(0.068, 0.072, 0.2);
  rightBrow.rotation.set(0, 0.28, Math.PI / 2 - 0.08);
  if (spec.isCloaked) {
    leftBrow.visible = false;
    rightBrow.visible = false;
  }
  head.add(leftBrow, rightBrow);

  if (!spec.isCloaked) {
    // Soft smooth sculpted button/bridge nose resting cleanly on face surface
    const nose = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.02 : 0.025, 12, 10), skinMat);
    nose.position.set(0, -0.022, 0.211);
    nose.scale.set(id === 'jd' ? 1.15 : 0.92, 0.95, 0.75);
    head.add(nose);
  }

  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(isGirl ? 0.032 : 0.035, isGirl ? 0.0072 : 0.0068, 8, 16, Math.PI * 0.85),
    new THREE.MeshStandardMaterial({ color: spec.mouthHex, roughness: 0.36 })
  );
  mouth.rotation.z = Math.PI * 1.075;
  mouth.position.set(0, -0.062, 0.203);
  if (spec.isCloaked) mouth.visible = false;
  head.add(mouth);

  // Layered hair sculpting — ALL hairlines pulled clearly ABOVE brows & eyes!
  if (id === 'kylee') {
    // Crown tilted cleanly back so her forehead, brows, lashes & eyes are 100% unobstructed!
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.226, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    crown.position.set(0, 0.078, -0.028);
    crown.rotation.x = -0.34;
    crown.castShadow = true;

    // Long silky layered chestnut waves cascading down back
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.225, 0.5, 16), hairMat);
    back.position.set(0, -0.1, -0.12);
    back.scale.set(1.06, 1, 0.72);
    back.castShadow = true;
    head.add(crown, back);

    // Side-parted curtain hair framing cheeks/temples safely BEHIND the eye plane (z <= -0.01)
    [-1, 1].forEach((side) => {
      const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.34, 8, 12), hairMat);
      wave.position.set(side * 0.186, -0.095, -0.015);
      wave.rotation.z = side * -0.12;
      wave.rotation.x = 0.06;
      wave.castShadow = true;
      head.add(wave);

      // Soft upper curtain sweep lifted high above temples
      const sweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.13, 6, 10), hairMat);
      sweep.position.set(side * 0.115, 0.185, 0.088);
      sweep.rotation.z = side * 0.78;
      sweep.rotation.x = -0.32;
      head.add(sweep);
    });

    // Cute dainty blush-pink hair bow on top side!
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xff85a9, roughness: 0.45 });
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0.12, 0.215, 0.025);
    bowGroup.rotation.set(-0.2, 0.35, -0.28);
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bowMat);
    loopL.scale.set(1.15, 0.65, 0.55);
    loopL.position.x = -0.042;
    const loopR = loopL.clone();
    loopR.position.x = 0.042;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), bowMat);
    bowGroup.add(loopL, loopR, knot);
    head.add(bowGroup);
  } else if (id === 'chloe') {
    // CHLOE: JET-BLACK (0x0e0e12) chic layered bob — pulled cleanly back ABOVE brows & eyes!
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.228, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    hairTop.position.set(0, 0.078, -0.028);
    hairTop.rotation.x = -0.32;
    hairTop.castShadow = true;

    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.205, 0.4, 16), hairMat);
    backHair.position.set(0, -0.085, -0.115);
    backHair.scale.set(1.08, 1, 0.72);
    backHair.castShadow = true;

    // Face-framing bob locks tucked neatly beside ears/temples (clear of eyes & brows)
    const bobL = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.26, 8, 12), hairMat);
    bobL.position.set(-0.188, -0.075, -0.022);
    bobL.rotation.z = -0.08;
    const bobR = bobL.clone();
    bobR.position.x = 0.188;
    bobR.rotation.z = 0.08;

    // Cute swept mini hairline tucked well above her eyebrows
    const hairline = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 6, 10), hairMat);
    hairline.position.set(-0.025, 0.192, 0.095);
    hairline.rotation.z = Math.PI / 2 - 0.12;
    hairline.rotation.x = -0.3;

    // Pretty satin pastel-rose headband sitting cleanly above her forehead
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.214, 0.022, 8, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.38 })
    );
    band.position.set(0, 0.095, 0.0);
    band.rotation.x = -0.25;
    head.add(hairTop, backHair, bobL, bobR, hairline, band);
  } else if (id === 'crispy') {
    const sideHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.222, 16, 12, 0, Math.PI * 2, Math.PI * 0.26, Math.PI * 0.24),
      hairMat
    );
    sideHair.position.set(0, 0.048, -0.02);
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 })
    );
    capDome.position.set(0, 0.075, -0.018);
    capDome.rotation.x = -0.18;
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.024, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xd9921c, roughness: 0.58 })
    );
    brim.position.set(0, 0.075, -0.228);
    brim.rotation.x = 0.14;
    head.add(sideHair, capDome, brim);
  } else if (id === 'bazerk') {
    // Bazerk: short casual blonde textured hair cleanly above brows
    const baseHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.226, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    baseHair.position.set(0, 0.074, -0.022);
    baseHair.rotation.x = -0.24;
    const topWave = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), hairMat);
    topWave.scale.set(1.24, 0.46, 1.04);
    topWave.position.set(0, 0.22, 0.02);
    head.add(baseHair, topWave);
  } else if (id === 'joe') {
    // JOE: BROWN hair (0x5c3c24) + black sunglasses + all-black suit!
    const brownHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.226, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    brownHair.position.set(0, 0.072, -0.02);
    brownHair.rotation.x = -0.22;
    const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 6, 10), hairMat);
    quiff.rotation.z = Math.PI / 2;
    quiff.position.set(0, 0.214, 0.095);
    const backFade = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.175, 0.14, 14), hairMat);
    backFade.position.set(0, 0.02, -0.06);
    head.add(brownHair, quiff, backFade);

    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: 0.05, metalness: 0.9, clearcoat: 1.0 });
    const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.064, 0.026), glassMat);
    lLens.position.set(-0.072, 0.022, 0.218);
    const rLens = lLens.clone();
    rLens.position.x = 0.072;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.022), glassMat);
    bridge.position.set(0, 0.032, 0.22);
    head.add(lLens, rLens, bridge);
  } else if (id === 'justin') {
    // Justin: clean casual brown textured cut above brows
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.226, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    );
    hairCap.position.set(0, 0.07, -0.024);
    hairCap.rotation.x = -0.24;
    const frontLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 6, 10), hairMat);
    frontLock.rotation.z = Math.PI / 2 - 0.15;
    frontLock.position.set(-0.015, 0.186, 0.115);
    head.add(hairCap, frontLock);
  } else if (id === 'jadih') {
    // Jadih: short cropped textured brown hair + subtle rugged stubble jaw tint
    const cropCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.224, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      hairMat
    );
    cropCap.position.set(0, 0.068, -0.022);
    cropCap.rotation.x = -0.22;
    const frontBrush = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.09), hairMat);
    frontBrush.position.set(0, 0.196, 0.088);
    frontBrush.rotation.x = -0.18;
    const backTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.17, 0.13, 14), hairMat);
    backTrim.position.set(0, 0.025, -0.062);
    // Light stubble overlay across jaw
    const stubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.196, 16, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.3),
      new THREE.MeshStandardMaterial({
        color: 0x4b3527,
        transparent: true,
        opacity: 0.22,
        roughness: 0.96,
      })
    );
    stubble.scale.set(0.95, 0.88, 0.98);
    stubble.position.set(0, -0.042, 0.032);
    // Aviator sunglasses perched up on forehead
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.88, clearcoat: 1.0 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4a652, metalness: 0.85, roughness: 0.25 });
    const avL = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), glassMat);
    avL.position.set(-0.068, 0.155, 0.192);
    avL.rotation.x = -0.58;
    const avR = avL.clone();
    avR.position.x = 0.068;
    const avBridge = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.012), frameMat);
    avBridge.position.set(0, 0.168, 0.19);
    head.add(cropCap, frontBrush, backTrim, stubble, avL, avR, avBridge);
  } else if (id === 'jd') {
    // JD: crisp low fade + rich short dark textured curls
    const fadeBand = new THREE.Mesh(
      new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
      new THREE.MeshStandardMaterial({ color: 0x1a1310, roughness: 0.92 })
    );
    fadeBand.position.set(0, 0.066, -0.015);
    fadeBand.rotation.x = -0.18;
    head.add(fadeBand);
    for (let i = 0; i < 12; i++) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.054, 8, 8), hairMat);
      const ring = i < 8 ? 0.11 : 0.038;
      const a = i < 8 ? (i / 8) * Math.PI * 2 : ((i - 8) / 4) * Math.PI * 2;
      curl.position.set(Math.cos(a) * ring, 0.212 + (i >= 8 ? 0.03 : 0), Math.sin(a) * ring - 0.015);
      head.add(curl);
    }
  } else if (spec.isCloaked) {
    // Deep draped cowl hood wrapping cleanly around the shadowed head (NO cone glued on top!)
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

    // Pointed draped cloth tail sweeping back behind the head
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, -0.16),
      new THREE.Vector3(0, 0.22, -0.34),
      new THREE.Vector3(0, 0.05, -0.44),
    ]);
    const tailTip = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.1, 10, false), robeMat);

    // Sculpted draped hood brow framing the shadow recess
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
    // Rich varied pedestrian hair styles & accessories (seeded deterministically!)
    const seed = Math.abs(pedestrianColor ?? 0);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.224, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      hairMat
    );
    hair.position.set(0, 0.068, -0.02);
    hair.rotation.x = -0.22;
    head.add(hair);
    if (seed % 4 === 0) {
      // Cute top bun
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), hairMat);
      bun.position.set(0, 0.21, -0.12);
      head.add(bun);
    } else if (seed % 4 === 1) {
      // Knit beanie
      const beanieMat = new THREE.MeshStandardMaterial({ color: (seed * 37) & 0xffffff, roughness: 0.9 });
      const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.236, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), beanieMat);
      bCap.position.set(0, 0.08, -0.02);
      const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.036, 8, 20), beanieMat);
      bRim.rotation.x = Math.PI / 2 - 0.16;
      bRim.position.set(0, 0.115, -0.01);
      head.add(bCap, bRim);
    } else if (seed % 4 === 2) {
      // Baseball cap
      const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.232, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), capMat);
      dome.position.set(0, 0.082, -0.015);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 14, 1, false, -0.9, 1.8), capMat);
      brim.position.set(0, 0.088, 0.16);
      brim.rotation.x = 0.12;
      head.add(dome, brim);
    }
  }

  // Articulated Arms with smooth joint spheres, tapered LatheGeometry sleeves, cuffs & sculpted hands!
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (spec.isCloaked ? 0.32 : spec.shoulderSpan), 0.545, 0);

    const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.068 * spec.limbScale, 12, 10), spec.isCloaked ? robeMat : sleeveMat);
    shoulder.add(sCap);

    const upper = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, -0.28),
          new THREE.Vector2(0.056 * spec.limbScale, -0.28),
          new THREE.Vector2(0.068 * spec.limbScale, -0.1),
          new THREE.Vector2(0.066 * spec.limbScale, 0.0),
          new THREE.Vector2(0.0, 0.0),
        ],
        14
      ),
      spec.isCloaked ? robeMat : sleeveMat
    );
    upper.castShadow = true;
    shoulder.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.275, 0);
    const fullSleeve = spec.allBlackSuit || spec.isCloaked || id === 'crispy' || id === 'jd' || id === 'justin' || id === 'kylee';
    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.054 * spec.limbScale, 10, 8),
      spec.isCloaked ? robeMat : fullSleeve ? sleeveMat : skinMat
    );
    forearm.add(elbow);

    const lower = new THREE.Mesh(
      spec.isCloaked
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
          ),
      spec.isCloaked ? robeMat : fullSleeve ? sleeveMat : skinMat
    );
    lower.castShadow = true;
    forearm.add(lower);

    // Ribbed sleeve cuff ring
    if (fullSleeve && !spec.allBlackSuit) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(spec.isCloaked ? 0.11 : 0.046 * spec.limbScale, 0.014, 8, 16),
        spec.isCloaked ? robeTrimMat : id === 'kylee' ? new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }) : sleeveMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.245;
      forearm.add(cuff);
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
    foot.position.set(0, -0.36, 0);
    if (!spec.isCloaked) {
      const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.08 * spec.limbScale, 10, 8), pantsMat);
      const thigh = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, -0.35),
            new THREE.Vector2(0.072 * spec.limbScale, -0.35),
            new THREE.Vector2(0.082 * spec.limbScale, -0.14),
            new THREE.Vector2(0.088 * spec.limbScale, 0.0),
            new THREE.Vector2(0.0, 0.0),
          ],
          14
        ),
        pantsMat
      );
      thigh.castShadow = true;

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.07 * spec.limbScale, 10, 8), pantsMat);
      const shin = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, -0.34),
            new THREE.Vector2(0.056 * spec.limbScale, -0.34),
            new THREE.Vector2(0.068 * spec.limbScale, -0.16),
            new THREE.Vector2(0.072 * spec.limbScale, 0.0),
            new THREE.Vector2(0.0, 0.0),
          ],
          14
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
        pantCuff.position.y = -0.32;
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
      leftBrow.rotation.z = 0;
      rightBrow.rotation.z = 0;
      leftBrow.position.y = 0.082;
      rightBrow.position.y = 0.082;
      mouth.scale.set(1, 1, 1);
    } else if (mood === 'happy' || mood === 'blessed') {
      leftBrow.rotation.z = 0.1;
      rightBrow.rotation.z = -0.1;
      leftBrow.position.y = 0.098;
      rightBrow.position.y = 0.098;
      mouth.scale.set(1.42, 1.32, 1);
    } else if (mood === 'shock') {
      leftBrow.rotation.z = 0.22;
      rightBrow.rotation.z = -0.22;
      leftBrow.position.y = 0.122;
      rightBrow.position.y = 0.122;
      mouth.scale.set(0.95, 3.0, 1);
    } else if (mood === 'intense') {
      leftBrow.rotation.z = -0.26;
      rightBrow.rotation.z = 0.26;
      leftBrow.position.y = 0.066;
      rightBrow.position.y = 0.066;
      mouth.scale.set(1.06, 0.72, 1);
    } else if (mood === 'awkward') {
      leftBrow.rotation.z = 0.18;
      rightBrow.rotation.z = -0.05;
      leftBrow.position.y = 0.094;
      rightBrow.position.y = 0.075;
      mouth.scale.set(0.75, 0.85, 1);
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

    // Natural eye blink
    const blinkCycle = (elapsed + blinkOffset) % 3.9;
    const isBlink = blinkCycle > 3.76;
    for (const lid of eyelids) {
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
      mouth.scale.y = 0.85 + Math.abs(Math.sin(t * 12.5)) * (currentMood === 'shock' ? 2.4 : 1.55);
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
      mouth.scale.y = 0.78 + Math.abs(Math.sin(t * 9.5)) * 0.95;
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
    map: renderer ? createWoodGrainTexture(renderer) : undefined,
    normalMap: woodPBR?.normalMap,
    aoMap: woodPBR?.aoMap,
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

  // Curved glass cabin band & sloped front/rear windshields
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.38, 1.46), glassMat);
  sideGlass.position.set(0, 1.24, -0.02);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 0.05), glassMat);
  frontGlass.position.set(0, 1.22, 0.94);
  frontGlass.rotation.x = 0.66;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.5, 0.05), glassMat);
  rearGlass.position.set(0, 1.22, -0.98);
  rearGlass.rotation.x = -0.68;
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

