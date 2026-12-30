import * as THREE from 'three';
import {
  applyStudioEnvironment,
  configureSoftShadow,
  configureTexture,
  disposeSceneResources,
  ensureRapier,
  ensureUv1,
} from '../engine/renderer';
import { CinematicCamera } from '../engine/cinematicCamera';
import {
  createBusShelter,
  createCafeTableSet,
  createCityBuilding,
  createFireHydrant,
  createHotDogCart,
  createNewsstand,
  createParkBench,
  createPretzelPickup,
  createStreetBollard,
  createStreetLight,
  createStreetPlanter,
  createSubwayEntrance,
  createTrafficSignal,
  createTrashBin,
} from '../engine/cityAssets';
import { createPostEffects, createVolumetricBeam } from '../engine/postEffects';
import {
  BillboardSpec,
  createAsphaltTexture,
  createCrosswalkTexture,
  createPBRTextureSet,
  createSidewalkTexture,
  createSkyDome,
} from '../engine/textures';
import {
  createBirdPoop,
  createBirdPoopSplat,
  createCharacter,
  createCollectibleStar,
  createDrone,
  createStylizedBird,
  createStylizedCar,
  DroneRig,
} from '../engine/characterBuilder';
import { soundEngine } from '../audio/soundEngine';
import { GameSettings, HudSnapshot, LevelCompletionData, SceneController } from '../types/game';

interface Level1Options {
  settings: GameSettings;
  onHud: (hud: HudSnapshot) => void;
  onComplete: (data: LevelCompletionData) => void;
  onNext: () => void;
  onMenu: () => void;
}

type L1Phase = 'flight' | 'targetLock' | 'poopCutscene' | 'drop' | 'slowmo' | 'replay' | 'complete' | 'miss' | 'crashed' | 'wrongTarget';

interface RecordedFrame {
  dropPos: THREE.Vector3;
  birdPos: THREE.Vector3;
  kyleePos: THREE.Vector3;
}

const TOTAL_FOOD_TARGETS = 3;
const TOTAL_FEATHERS = 10;
const DROP_START_HEIGHT = 138;
const KYLEE_HIT_RADIUS = 4.6;
const CIV_HIT_RADIUS = 2.6;

export async function createLevel1BirdIncident(
  renderer: THREE.WebGLRenderer,
  opts: Level1Options
): Promise<SceneController> {
  const RAPIER = await ensureRapier();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(RAPIER.ColliderDesc.cuboid(850, 0.5, 850).setTranslation(0, -0.5, 0), groundBody);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1226);
  scene.fog = new THREE.FogExp2(0x161229, 0.0009);
  applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 2200);
  const cine = new CinematicCamera(camera);
  const postFx = createPostEffects(renderer, scene, camera, {
    bloomStrength: 0.05,
    bloomRadius: 0.22,
    bloomThreshold: 1.5,
    saturation: 1.12,
    contrast: 1.06,
    exposure: 0.98,
    tint: new THREE.Color(0xfce7f3),
    tintStrength: 0.04,
    vignette: 0.22,
  });

  // Vibrant twilight-to-midnight Times Square lighting with soft PCF shadows
  scene.add(createSkyDome('#08102a', '#282256', '#7b3668', 1500));
  scene.add(new THREE.HemisphereLight(0xb8d8ff, 0x3b2436, 1.08));

  const moonKey = new THREE.DirectionalLight(0xeef4ff, 1.75);
  moonKey.position.set(110, 210, 125);
  configureSoftShadow(moonKey, 155, 420, 4);
  scene.add(moonKey);

  const cityWarmFill = new THREE.DirectionalLight(0xffb8d9, 0.85);
  cityWarmFill.position.set(-120, 82, -95);
  scene.add(cityWarmFill);

  const plazaCyanRim = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  plazaCyanRim.position.set(85, 65, -140);
  scene.add(plazaCyanRim);

  // Subtle upward volumetric skyline glow shafts framing Midtown
  [
    [-36, 0, -135, 0xf472b6],
    [36, 0, -135, 0x38bdf8],
    [0, 0, -240, 0xfbbf24],
    [-110, 0, -180, 0xa855f7],
    [110, 0, -180, 0xec4899],
  ].forEach(([bx, by, bz, col]) => {
    const shaft = createVolumetricBeam(col, 24, 3.2, 220, 0.085);
    shaft.position.set(bx, by + 110, bz);
    shaft.rotation.z = bx < 0 ? -0.14 : bx > 0 ? 0.14 : 0;
    scene.add(shaft);
  });

  // Massive Midtown Times Square road grid with procedural FBM normal, AO & roughness maps
  const asphaltTex = createAsphaltTexture(renderer);
  const asphaltPBR = createPBRTextureSet(renderer, 'asphalt', 6, 36, 128);
  const roadMatZ = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    normalMap: asphaltPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: asphaltPBR.aoMap,
    aoMapIntensity: 0.65,
    roughnessMap: asphaltPBR.roughnessMap,
    roughness: 0.78,
    metalness: 0.14,
  });

  const asphaltPBRX = createPBRTextureSet(renderer, 'asphalt', 36, 6, 128);
  const roadMatX = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    normalMap: asphaltPBRX.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: asphaltPBRX.aoMap,
    aoMapIntensity: 0.65,
    roughnessMap: asphaltPBRX.roughnessMap,
    roughness: 0.78,
    metalness: 0.14,
  });

  // Central Broadway/7th Ave corridor
  const roadZ = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(36, 1480)), roadMatZ);
  roadZ.rotation.x = -Math.PI / 2;
  roadZ.receiveShadow = true;
  scene.add(roadZ);

  // Main cross street
  const roadX = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(1480, 32)), roadMatX);
  roadX.rotation.x = -Math.PI / 2;
  roadX.position.y = 0.01;
  roadX.receiveShadow = true;
  scene.add(roadX);

  // Parallel Midtown avenues widening the Times Square district massively
  [-78, 78, -148, 148, -225, 225].forEach((ax) => {
    const sideAve = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(26, 1440)), roadMatZ);
    sideAve.rotation.x = -Math.PI / 2;
    sideAve.position.set(ax, 0.008, 0);
    sideAve.receiveShadow = true;
    scene.add(sideAve);
  });

  // Secondary cross-streets
  [-290, -180, -90, 90, 180, 290].forEach((cz) => {
    const crossSt = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(1480, 26)), roadMatX);
    crossSt.rotation.x = -Math.PI / 2;
    crossSt.position.set(0, 0.009, cz);
    crossSt.receiveShadow = true;
    scene.add(crossSt);
  });

  const sidewalkTex = createSidewalkTexture(renderer, 42, 42);
  const sidewalkPBR = createPBRTextureSet(renderer, 'sidewalk', 42, 42, 128);
  const baseGround = new THREE.Mesh(
    ensureUv1(new THREE.PlaneGeometry(1700, 1700)),
    new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      normalMap: sidewalkPBR.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      aoMap: sidewalkPBR.aoMap,
      aoMapIntensity: 0.75,
      roughnessMap: sidewalkPBR.roughnessMap,
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.04;
  baseGround.receiveShadow = true;
  scene.add(baseGround);

  // Crosswalks across central & secondary intersections
  const cwTex = createCrosswalkTexture(renderer);
  const cwMat = new THREE.MeshStandardMaterial({ map: cwTex, transparent: true, opacity: 0.9, roughness: 0.8 });
  [-18, 18, -74, 74, -106, 106, -164, 164].forEach((cz) => {
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.8), cwMat);
    cw.rotation.x = -Math.PI / 2;
    cw.position.set(0, 0.03, cz);
    scene.add(cw);
  });
  [-78, 78].forEach((ax) => {
    [-18, 18].forEach((cz) => {
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.4), cwMat);
      cw.rotation.x = -Math.PI / 2;
      cw.position.set(ax, 0.03, cz);
      scene.add(cw);
    });
  });

  // Curated Streetlights, Traffic Signals, Subway Entrances, Hot Dog Carts, Hydrants, Bollards, Newsstands & Benches
  // Every prop placed strictly on sidewalks outside road lanes & cross-streets!
  [-210, -160, -120, -106, -74, -52, -24, 24, 52, 74, 106, 120, 160, 210].forEach((sz) => {
    const nearCenter = Math.abs(sz) <= 90;
    const slW = createStreetLight(nearCenter);
    slW.position.set(-19.2, 0, sz);
    const slE = createStreetLight(nearCenter);
    slE.position.set(19.2, 0, sz);
    slE.rotation.y = Math.PI;
    scene.add(slW, slE);
  });
  [-78, 78].forEach((ax) => {
    [-120, -45, 45, 120].forEach((sz) => {
      const sl1 = createStreetLight(false);
      sl1.position.set(ax - 14.5, 0, sz);
      const sl2 = createStreetLight(false);
      sl2.position.set(ax + 14.5, 0, sz);
      sl2.rotation.y = Math.PI;
      scene.add(sl1, sl2);
    });
  });

  [
    [-19.2, -17.5, 0],
    [19.2, 17.5, Math.PI],
    [-19.2, -105, 0],
    [19.2, 105, Math.PI],
  ].forEach(([tx, tz, ry]) => {
    const ts = createTrafficSignal();
    ts.position.set(tx, 0, tz);
    ts.rotation.y = ry;
    scene.add(ts);
  });

  // Iconic Midtown Subway Entrances
  [
    [-23.5, -52, 0],
    [23.5, 52, Math.PI],
    [-61, -30, 0],
    [61, 30, Math.PI],
  ].forEach(([sx, sz, ry]) => {
    const sub = createSubwayEntrance();
    sub.position.set(sx, 0, sz);
    sub.rotation.y = ry;
    scene.add(sub);
  });

  // Midtown Hot Dog Carts
  [
    [-21.2, 26, Math.PI * 0.45],
    [21.6, -28, -Math.PI * 0.48],
    [60.5, -18, -Math.PI * 0.5],
  ].forEach(([hx, hz, ry]) => {
    const cart = createHotDogCart();
    cart.position.set(hx, 0, hz);
    cart.rotation.y = ry;
    scene.add(cart);
  });

  // Sidewalk grounding props
  [
    [-20.5, -34], [20.5, 34], [-20.5, 68], [20.5, -68],
    [-62, 16], [62, -16], [-20.5, 130], [20.5, -130],
  ].forEach(([hx, hz]) => {
    const h = createFireHydrant();
    h.position.set(hx, 0, hz);
    scene.add(h);
  });
  // Curbside bollards cleanly framing sidewalk corners (never in roadway!)
  [20, 23, 26, 29].forEach((bz) => {
    const b1 = createStreetBollard();
    b1.position.set(-18.8, 0, bz);
    const b2 = createStreetBollard();
    b2.position.set(18.8, 0, -bz);
    const b3 = createStreetBollard();
    b3.position.set(-18.8, 0, -bz);
    const b4 = createStreetBollard();
    b4.position.set(18.8, 0, bz);
    scene.add(b1, b2, b3, b4);
  });
  [
    [-22.2, -24, Math.PI / 2],
    [22.2, 24, -Math.PI / 2],
    [-22.2, 114, Math.PI / 2],
    [22.2, -114, -Math.PI / 2],
  ].forEach(([nx, nz, ry]) => {
    const news = createNewsstand();
    news.position.set(nx, 0, nz);
    news.rotation.y = ry;
    scene.add(news);
  });
  [[-21.2, -26], [21.2, 26], [-21.2, 46], [21.2, -46]].forEach(([bx, bz]) => {
    const bench = createParkBench(renderer);
    bench.position.set(bx, 0, bz);
    bench.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(bench);
  });

  // Rich Midtown street props: bus shelters, flower planters, trash bins & bistro café sets
  [
    [-21.6, -38, Math.PI / 2],
    [21.6, 38, -Math.PI / 2],
    [-21.6, 70, Math.PI / 2],
    [21.6, -70, -Math.PI / 2],
  ].forEach(([bx, bz, ry]) => {
    const shelter = createBusShelter();
    shelter.position.set(bx, 0, bz);
    shelter.rotation.y = ry;
    scene.add(shelter);
  });

  const planterCols = [0xf472b6, 0xfbbf24, 0x38bdf8, 0xc084fc];
  [
    [-20.6, -20], [20.6, -20], [-20.6, 20], [20.6, 20],
    [-20.6, -60], [20.6, -60], [-20.6, 60], [20.6, 60],
    [-21.5, -30], [21.5, 30],
  ].forEach(([px, pz], idx) => {
    const planter = createStreetPlanter(planterCols[idx % planterCols.length]);
    planter.position.set(px, 0, pz);
    scene.add(planter);
  });

  [
    [-20.2, -28], [20.2, 28], [-20.2, 52], [20.2, -52],
    [-20.2, 22], [20.2, -22], [-20.2, 72], [20.2, -72],
  ].forEach(([tx, tz]) => {
    const bin = createTrashBin();
    bin.position.set(tx, 0, tz);
    scene.add(bin);
  });

  [
    [-22.8, 22], [22.8, -22], [-22.8, -66], [22.8, 66],
  ].forEach(([cx, cz], i) => {
    const cafe = createCafeTableSet(i % 2 === 0 ? 0xfef3c7 : 0xfce7f3);
    cafe.position.set(cx, 0, cz);
    cafe.rotation.y = i * 0.4;
    scene.add(cafe);
  });

  // Animated NYC street steam vents
  const steamVents: { puffs: THREE.Mesh[]; x: number; z: number }[] = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.24, depthWrite: false });
  [
    [-12, -32], [12, 28], [-11, 56], [11, -64],
  ].forEach(([vx, vz]) => {
    const grate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.62, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.4 })
    );
    grate.position.set(vx, 0.04, vz);
    scene.add(grate);
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), steamMat);
      p.position.set(vx, 0.3 + i * 0.9, vz);
      scene.add(p);
      puffs.push(p);
    }
    steamVents.push({ puffs, x: vx, z: vz });
  });

  // Subtle glowing red plaza steps landmark set cleanly off the road on the west Broadway terrace
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(-25.8, 0, -45);
  stairsGroup.rotation.y = Math.PI / 2;
  const stairMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  for (let i = 0; i < 7; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.42, 0.95), stairMat);
    step.position.set(0, 0.21 + i * 0.4, -i * 0.92);
    step.castShadow = true;
    step.receiveShadow = true;
    stairsGroup.add(step);
  }
  scene.add(stairsGroup);

  // Custom Hero Times Square Billboards + Supporting Ad Campaigns
  const adJadih: BillboardSpec = {
    theme: 'jadih',
    brand: 'GTA VI',
    headline: 'JADIH',
    subline: 'Vice City · Coming Soon',
    cta: 'Watch Trailer',
  };
  const adBloom: BillboardSpec = {
    theme: 'bloom',
    brand: 'Bloom',
    headline: 'Bloom',
    subline: 'Sparkling Energy · Citrus Spritz',
    cta: 'Sip Sparkling',
  };
  const adCrispyAlbum: BillboardSpec = {
    theme: 'crispyAlbum',
    brand: 'Crispy Concords',
    headline: 'NEW ALBUM',
    subline: 'Out Now On All Platforms',
    cta: 'Listen Now',
  };
  const adFamilyFriendly: BillboardSpec = {
    theme: 'familyFriendly',
    brand: 'Family Friendly',
    headline: 'FAMILY FRIENDLY',
    subline: 'New Videos Every Week',
    cta: 'Subscribe',
  };
  const ads: BillboardSpec[] = [
    adJadih,
    adBloom,
    adCrispyAlbum,
    adFamilyFriendly,
    { theme: 'fashion', brand: 'Maison Solene', headline: 'NOCTURNE', subline: 'Autumn Tailoring · Fifth Ave', cta: 'Now Showing' },
    { theme: 'watch', brand: 'Vesper Geneve', headline: 'MIDNIGHT', subline: 'Mechanical precision since 1928', cta: 'Collection' },
  ];

  const palettes: [string, string, string][] = [
    ['#1d2433', '#f5dca8', '#111622'],
    ['#262e3d', '#b8d7f2', '#101520'],
    ['#2b2530', '#efd4c0', '#16131c'],
    ['#1f2836', '#f2e2b6', '#0e131d'],
  ];

  const blinkBeacons: THREE.Mesh[] = [];

  // Expansive Manhattan canyon & Midtown skyline (~50 architecturally detailed skyscrapers)
  const canyonTowers: {
    x: number; z: number; w: number; d: number; h: number;
    face?: 'east' | 'west' | 'south'; adPair?: BillboardSpec[]; awning?: number; water?: boolean; spire?: boolean;
  }[] = [
    // Inner West canyon (Broadway)
    { x: -36, z: -132, w: 22, d: 26, h: 138, face: 'east', adPair: [adFamilyFriendly, adBloom], awning: 0x1e293b, spire: true },
    { x: -36, z: -64, w: 22, d: 26, h: 112, face: 'east', adPair: [adCrispyAlbum, adBloom], awning: 0x334155, water: true },
    { x: -35, z: -28, w: 22, d: 24, h: 98, face: 'east', adPair: [adJadih, adFamilyFriendly], awning: 0xb91c1c },
    { x: -36, z: 34, w: 23, d: 26, h: 128, face: 'east', adPair: [adBloom, adCrispyAlbum], awning: 0xdb2777, spire: true },
    { x: -35, z: 66, w: 22, d: 24, h: 92, face: 'east', adPair: [adFamilyFriendly, ads[4]], awning: 0x1d4ed8, water: true },
    { x: -36, z: 128, w: 24, d: 26, h: 116, face: 'east', adPair: [adJadih, adBloom], water: true },
    { x: -38, z: 214, w: 26, d: 28, h: 146, face: 'east', adPair: [adCrispyAlbum], spire: true },
    { x: -38, z: -214, w: 26, d: 28, h: 162, face: 'east', adPair: [adBloom], spire: true },

    // Inner East canyon (7th Ave)
    { x: 36, z: -132, w: 22, d: 26, h: 144, face: 'west', adPair: [adCrispyAlbum, adJadih], awning: 0x1e3a5f, water: true },
    { x: 36, z: -64, w: 22, d: 26, h: 120, face: 'west', adPair: [adFamilyFriendly, adJadih], awning: 0x0f172a, spire: true },
    { x: 35, z: -28, w: 22, d: 24, h: 96, face: 'west', adPair: [adBloom, adCrispyAlbum], awning: 0xd97706, water: true },
    { x: 36, z: 34, w: 23, d: 26, h: 134, face: 'west', adPair: [adCrispyAlbum, adJadih], awning: 0x7c2d12, spire: true },
    { x: 35, z: 66, w: 22, d: 24, h: 94, face: 'west', adPair: [adFamilyFriendly, adBloom], awning: 0x1e3a5f },
    { x: 36, z: 128, w: 24, d: 26, h: 124, face: 'west', adPair: [ads[5], adFamilyFriendly], water: true },
    { x: 38, z: 214, w: 26, d: 28, h: 150, face: 'west', adPair: [adJadih], spire: true },
    { x: 38, z: -214, w: 26, d: 28, h: 170, face: 'west', adPair: [adFamilyFriendly], spire: true },

    // North & South iconic focal skyscrapers
    { x: 0, z: -122, w: 30, d: 26, h: 154, face: 'south', adPair: [adJadih, adBloom], spire: true },
    { x: 0, z: -222, w: 36, d: 30, h: 218, face: 'south', adPair: [adBloom, adFamilyFriendly], spire: true },
    { x: 0, z: 218, w: 34, d: 28, h: 186, spire: true },

    // Mid-district West avenues (between x = -78 and x = -148)
    { x: -112, z: -140, w: 30, d: 28, h: 152, spire: true },
    { x: -114, z: -50, w: 32, d: 30, h: 128, water: true },
    { x: -112, z: 46, w: 30, d: 28, h: 144, spire: true },
    { x: -114, z: 136, w: 30, d: 28, h: 118, water: true },
    { x: -114, z: 222, w: 32, d: 30, h: 136, spire: true },
    { x: -114, z: -222, w: 34, d: 30, h: 178, spire: true },

    // Mid-district East avenues (between x = 78 and x = 148)
    { x: 112, z: -140, w: 30, d: 28, h: 146, water: true },
    { x: 114, z: -50, w: 32, d: 30, h: 138, spire: true },
    { x: 112, z: 46, w: 30, d: 28, h: 122, water: true },
    { x: 114, z: 136, w: 30, d: 28, h: 158, spire: true },
    { x: 114, z: 222, w: 32, d: 30, h: 140, water: true },
    { x: 114, z: -222, w: 34, d: 30, h: 184, spire: true },

    // Outer West skyline wall
    { x: -194, z: -180, w: 38, d: 36, h: 168, spire: true },
    { x: -192, z: -96, w: 34, d: 34, h: 124, water: true },
    { x: -196, z: -10, w: 38, d: 38, h: 192, spire: true },
    { x: -194, z: 80, w: 36, d: 34, h: 132, water: true },
    { x: -196, z: 174, w: 38, d: 36, h: 154, spire: true },
    { x: -196, z: -268, w: 40, d: 38, h: 205, spire: true },

    // Outer East skyline wall
    { x: 194, z: -180, w: 38, d: 36, h: 174, water: true },
    { x: 192, z: -96, w: 34, d: 34, h: 136, spire: true },
    { x: 196, z: -10, w: 38, d: 38, h: 202, spire: true },
    { x: 194, z: 80, w: 36, d: 34, h: 128, water: true },
    { x: 196, z: 174, w: 38, d: 36, h: 162, spire: true },
    { x: 196, z: -268, w: 40, d: 38, h: 196, spire: true },

    // Far North & South horizon silhouettes
    { x: -78, z: -310, w: 42, d: 34, h: 212, spire: true },
    { x: 78, z: -310, w: 42, d: 34, h: 224, spire: true },
    { x: -78, z: 310, w: 42, d: 34, h: 184, water: true },
    { x: 78, z: 310, w: 42, d: 34, h: 194, spire: true },
    { x: 0, z: -340, w: 48, d: 38, h: 238, spire: true },

    // Expanded outer Manhattan district skyline ring
    { x: -275, z: -240, w: 42, d: 40, h: 188, spire: true },
    { x: -275, z: -135, w: 38, d: 36, h: 148, water: true },
    { x: -275, z: -40, w: 42, d: 38, h: 210, spire: true },
    { x: -275, z: 60, w: 38, d: 36, h: 158, water: true },
    { x: -275, z: 160, w: 42, d: 38, h: 176, spire: true },
    { x: -275, z: 250, w: 40, d: 38, h: 142, water: true },

    { x: 275, z: -240, w: 42, d: 40, h: 196, spire: true },
    { x: 275, z: -135, w: 38, d: 36, h: 154, water: true },
    { x: 275, z: -40, w: 42, d: 38, h: 218, spire: true },
    { x: 275, z: 60, w: 38, d: 36, h: 166, water: true },
    { x: 275, z: 160, w: 42, d: 38, h: 182, spire: true },
    { x: 275, z: 250, w: 40, d: 38, h: 148, water: true },

    { x: -165, z: -340, w: 44, d: 38, h: 192, spire: true },
    { x: 165, z: -340, w: 44, d: 38, h: 204, spire: true },
    { x: -165, z: 340, w: 44, d: 38, h: 172, water: true },
    { x: 165, z: 340, w: 44, d: 38, h: 184, spire: true },
    { x: 0, z: 360, w: 50, d: 40, h: 222, spire: true },
    { x: -78, z: -420, w: 46, d: 40, h: 244, spire: true },
    { x: 78, z: -420, w: 46, d: 40, h: 230, water: true },
  ];

  const buildingBoxes: { minX: number; maxX: number; minZ: number; maxZ: number; height: number }[] = [];
  canyonTowers.forEach((def, idx) => {
    const built = createCityBuilding(renderer, {
      width: def.w,
      depth: def.d,
      height: def.h,
      palette: palettes[idx % palettes.length],
      billboardFaceDir: def.face,
      billboards: def.adPair,
      awningColor: def.awning,
      hasWaterTower: def.water,
      hasSpire: def.spire,
    });
    built.group.position.set(def.x, 0, def.z);
    scene.add(built.group);
    if (built.beacon) blinkBeacons.push(built.beacon);
    buildingBoxes.push({
      minX: def.x - def.w / 2,
      maxX: def.x + def.w / 2,
      minZ: def.z - def.d / 2,
      maxZ: def.z + def.d / 2,
      height: def.h,
    });
  });

  // Tasteful animated ticker ribbon on the north focal tower
  const tickerCanvas = document.createElement('canvas');
  tickerCanvas.width = 1024;
  tickerCanvas.height = 96;
  const tctx = tickerCanvas.getContext('2d')!;
  tctx.fillStyle = '#090c14';
  tctx.fillRect(0, 0, 1024, 96);
  tctx.fillStyle = '#f5d08a';
  tctx.font = '600 42px "JetBrains Mono", monospace';
  tctx.fillText('MIDTOWN LIVE  ·  CLEAR SKIES  ·  WATCH FOR PIGEONS  ·  ', 20, 62);
  const tickerTex = configureTexture(new THREE.CanvasTexture(tickerCanvas), renderer, 2, 1);
  const ticker = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 2.3),
    new THREE.MeshBasicMaterial({ map: tickerTex })
  );
  ticker.position.set(0, 31, -108.4);
  scene.add(ticker);

  // Sculpted yellow taxis & sedans across main and parallel Midtown avenues
  const traffic: { mesh: THREE.Group; axis: 'z' | 'x'; dir: number; speed: number; limit: number }[] = [];
  const sedanCols = [0x334155, 0x991b1b, 0x1d4ed8, 0xe2e8f0, 0x065f46];
  for (let i = 0; i < 22; i++) {
    const isTaxi = i % 2 === 0;
    const c = createStylizedCar(isTaxi ? 0xeab308 : sedanCols[i % sedanCols.length], isTaxi);
    if (i < 10) {
      const lane = i % 2 === 0 ? -7.4 : 7.4;
      const dir = lane < 0 ? 1 : -1;
      c.position.set(lane, 0, -220 + i * 48);
      c.rotation.y = dir > 0 ? 0 : Math.PI;
      traffic.push({ mesh: c, axis: 'z', dir, speed: 12 + (i % 3) * 2.8, limit: 260 });
    } else if (i < 16) {
      const ax = i % 2 === 0 ? -78 : 78;
      const laneOffset = i % 4 < 2 ? -5.8 : 5.8;
      const dir = laneOffset < 0 ? 1 : -1;
      c.position.set(ax + laneOffset, 0, -200 + (i - 10) * 76);
      c.rotation.y = dir > 0 ? 0 : Math.PI;
      traffic.push({ mesh: c, axis: 'z', dir, speed: 14 + (i % 3) * 2.4, limit: 260 });
    } else {
      const crossZ = i < 19 ? 0 : i % 2 === 0 ? -90 : 90;
      const laneOffset = i % 2 === 0 ? -6.5 : 6.5;
      const dir = laneOffset < 0 ? 1 : -1;
      c.position.set(-200 + (i - 16) * 78, 0, crossZ + laneOffset);
      c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      traffic.push({ mesh: c, axis: 'x', dir, speed: 11 + (i % 2) * 2.5, limit: 260 });
    }
    scene.add(c);
  }

  // 42 Varied Midtown Civilians (3 random ones carry food to steal; avoid hitting them during the poop drop!)
  const pedColors = [0x9f1239, 0x1e40af, 0x166534, 0x6b21a8, 0x9a3412, 0x334155, 0x0f766e, 0xb45309, 0x4338ca];
  interface PedEntry {
    rig: ReturnType<typeof createCharacter>;
    axis: 'z' | 'x' | 'orbit';
    baseX: number;
    baseZ: number;
    pos: number;
    angle: number;
    radius: number;
    dir: number;
    speed: number;
    hit: boolean;
    foodTarget: boolean;
    foodStolen: boolean;
    shockTimer: number;
    foodMesh: THREE.Group | null;
    foodBeacon: THREE.Mesh | null;
    foodRing: THREE.Mesh | null;
  }
  const peds: PedEntry[] = [];
  // 20 sidewalk strollers along Broadway & 7th Ave
  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -20.5 - (i % 3) * 0.9 : 20.5 + (i % 3) * 0.9;
    const ped = createCharacter('pedestrian', renderer, pedColors[i % pedColors.length]);
    const pz = -135 + i * 14.2;
    ped.root.position.set(side, 0, pz);
    scene.add(ped.root);
    peds.push({
      rig: ped,
      axis: 'z',
      baseX: side,
      baseZ: pz,
      pos: pz,
      angle: 0,
      radius: 0,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 1.45 + (i % 3) * 0.35,
      hit: false,
      foodTarget: false,
      foodStolen: false,
      shockTimer: 0,
      foodMesh: null,
      foodBeacon: null,
      foodRing: null,
    });
  }
  // 10 cross-street pedestrians
  for (let i = 0; i < 10; i++) {
    const sideZ = i % 2 === 0 ? -19.5 : 19.5;
    const ped = createCharacter('pedestrian', renderer, pedColors[(i + 3) % pedColors.length]);
    const px = -52 + i * 11.5;
    ped.root.position.set(px, 0, sideZ);
    scene.add(ped.root);
    peds.push({
      rig: ped,
      axis: 'x',
      baseX: px,
      baseZ: sideZ,
      pos: px,
      angle: 0,
      radius: 0,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 1.35 + (i % 4) * 0.28,
      hit: false,
      foodTarget: false,
      foodStolen: false,
      shockTimer: 0,
      foodMesh: null,
      foodBeacon: null,
      foodRing: null,
    });
  }
  // 12 Times Square plaza crowd encircling Kylee (keeping a fair 6.5m+ buffer around center!)
  for (let i = 0; i < 12; i++) {
    const ped = createCharacter('pedestrian', renderer, pedColors[(i + 5) % pedColors.length]);
    const ang = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? 8.6 : 12.6;
    ped.root.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    scene.add(ped.root);
    peds.push({
      rig: ped,
      axis: 'orbit',
      baseX: 0,
      baseZ: 0,
      pos: 0,
      angle: ang,
      radius: rad,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.14 + (i % 3) * 0.045,
      hit: false,
      foodTarget: false,
      foodStolen: false,
      shockTimer: 0,
      foodMesh: null,
      foodBeacon: null,
      foodRing: null,
    });
  }

  // 3 dedicated food-carrying NPCs standing right in the wide open main Times Square area!
  const openFoodSpots: [number, number][] = [
    [0, -34],
    [0, 32],
    [-26, 0],
    [26, 0],
    [0, -56],
    [0, 52],
  ];
  const openFoodPeds: PedEntry[] = [];
  for (let i = 0; i < TOTAL_FOOD_TARGETS; i++) {
    const ped = createCharacter('pedestrian', renderer, i === 0 ? 0xf59e0b : i === 1 ? 0x10b981 : 0x38bdf8);
    scene.add(ped.root);
    const entry: PedEntry = {
      rig: ped,
      axis: 'orbit',
      baseX: 0,
      baseZ: 0,
      pos: 0,
      angle: i * 2.1,
      radius: 4.5,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.28,
      hit: false,
      foodTarget: true,
      foodStolen: false,
      shockTimer: 0,
      foodMesh: null,
      foodBeacon: null,
      foodRing: null,
    };
    openFoodPeds.push(entry);
    peds.push(entry);
  }

  // Reusable pool of 3 unmistakable glowing food + light-shaft + golden ground ring markers
  const foodMarkerPool = Array.from({ length: TOTAL_FOOD_TARGETS }, () => {
    const mesh = createPretzelPickup();
    mesh.scale.setScalar(1.85);
    mesh.visible = false;
    scene.add(mesh);
    const beam = createVolumetricBeam(0xfde047, 0.48, 3.1, 102, 0.22);
    beam.visible = false;
    scene.add(beam);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 3.0, 36),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    ring.visible = false;
    scene.add(ring);
    return { mesh, beam, ring };
  });

  // Kylee clearly illuminated on the central crosswalk plaza
  const kylee = createCharacter('kylee', renderer);
  kylee.root.position.set(0, 0, 0);
  kylee.setExpression('happy');
  scene.add(kylee.root);

  const kyleeSpot = new THREE.SpotLight(0xfff1d6, 3.6, 48, Math.PI / 4, 0.5, 1.0);
  kyleeSpot.position.set(0, 18, 6);
  kyleeSpot.target.position.set(0, 1, 0);
  scene.add(kyleeSpot, kyleeSpot.target);

  // Unmistakable Kylee Highlight System (dual pink/gold rings + beacon beam + bouncing chevron arrow!)
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.35, 40),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.09;
  scene.add(halo);

  const haloGold = new THREE.Mesh(
    new THREE.RingGeometry(2.75, 3.25, 40),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  haloGold.rotation.x = -Math.PI / 2;
  haloGold.position.y = 0.08;
  scene.add(haloGold);

  const beaconBeam = createVolumetricBeam(0xf472b6, 1.0, 3.8, DROP_START_HEIGHT, 0.13);
  beaconBeam.position.set(0, DROP_START_HEIGHT / 2, 0);
  scene.add(beaconBeam);

  // Giant floating pink target arrow hovering above Kylee so she stands out instantly from the crowd
  const kyleeArrow = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xff6ec7,
    emissive: 0xec4899,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.0, 4), arrowMat);
  arrowTip.rotation.x = Math.PI;
  arrowTip.position.y = 0;
  const arrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.8, 0.68), arrowMat);
  arrowStem.position.y = 1.65;
  kyleeArrow.add(arrowTip, arrowStem);
  kyleeArrow.position.set(0, 5.2, 0);
  scene.add(kyleeArrow);

  const kyleeDropAura = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.16, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffb3df, transparent: true, opacity: 0.92 })
  );
  kyleeDropAura.rotation.x = Math.PI / 2;
  kyleeDropAura.position.y = 1.6;
  kyleeDropAura.visible = false;
  scene.add(kyleeDropAura);

  const kyleeHighlightLight = new THREE.PointLight(0xf472b6, 1.8, 28);
  kyleeHighlightLight.position.set(0, 3.8, 0);
  scene.add(kyleeHighlightLight);

  // Projected landing indicator (reticle + vertical guide line directly below falling package!)
  const reticle = new THREE.Group();
  const retOuter = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.1, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  retOuter.rotation.x = -Math.PI / 2;
  const retInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 18),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  retInner.rotation.x = -Math.PI / 2;
  reticle.add(retOuter, retInner);
  reticle.visible = false;
  scene.add(reticle);

  const trajLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 10, 0),
  ]);
  const trajLine = new THREE.Line(
    trajLineGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
  );
  trajLine.visible = false;
  scene.add(trajLine);

  // Optional collectible stars across expanded Midtown (sky rings removed!)

  // 10 Optional Collectible Stars across expanded Midtown
  const featherPositions: THREE.Vector3[] = [
    new THREE.Vector3(-18, 28, 34),
    new THREE.Vector3(18, 34, 14),
    new THREE.Vector3(-22, 46, -42),
    new THREE.Vector3(22, 56, -86),
    new THREE.Vector3(-68, 52, -130),
    new THREE.Vector3(-90, 66, -10),
    new THREE.Vector3(78, 72, 42),
    new THREE.Vector3(0, 82, 110),
    new THREE.Vector3(-78, 92, -62),
    new THREE.Vector3(78, 102, -32),
  ];
  const feathers = featherPositions.map((pos) => {
    const m = createCollectibleStar(0xfbbf24);
    m.scale.setScalar(1.9);
    m.position.copy(pos);
    scene.add(m);
    return { mesh: m, pos, collected: false };
  });

  // Clean, readable falling route: 2 wide checkpoint rings + only 2 well-spaced drone hazards
  const dropCheckpoints = [92, 52].map((cy) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.38, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.75,
      })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(0, cy, 0);
    m.visible = false;
    scene.add(m);
    return { mesh: m, y: cy, passed: false };
  });

  const dropObstacles: { rig: DroneRig; y: number; radius: number; speed: number; phase: number }[] = [
    { rig: createDrone(), y: 74, radius: 11.5, speed: 1.0, phase: 0 },
    { rig: createDrone(), y: 34, radius: 10.5, speed: -1.15, phase: 2.2 },
  ];
  dropObstacles.forEach((o) => {
    o.rig.root.scale.setScalar(2.2);
    o.rig.root.visible = false;
    scene.add(o.rig.root);
  });

  // Subtle translucent wind lines (never obscure the falling package or target!)
  const streakGroup = new THREE.Group();
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22 });
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 6.5, 0.1), streakMat);
    const a = (i / 16) * Math.PI * 2;
    const rad = 11 + (i % 2) * 5;
    s.position.set(Math.cos(a) * rad, (i * 8) % 100, Math.sin(a) * rad);
    streakGroup.add(s);
  }
  streakGroup.visible = false;
  scene.add(streakGroup);

  const bird = createStylizedBird();
  bird.root.scale.setScalar(1.22);
  bird.root.rotation.order = 'YXZ';
  scene.add(bird.root);

  const dropMesh = createBirdPoop();
  dropMesh.scale.setScalar(2.15);
  const dropWake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.28, 2.8, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  dropWake.position.y = 1.65;
  dropWake.visible = false;
  dropMesh.add(dropWake);
  dropMesh.visible = false;
  scene.add(dropMesh);

  const splatDecal = createBirdPoopSplat();
  splatDecal.scale.setScalar(1.25);
  splatDecal.position.y = 0.08;
  splatDecal.visible = false;
  scene.add(splatDecal);

  // Crash feather/puff particles for building impacts
  const crashPuffs: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.85), i % 3 === 0 ? new THREE.MeshStandardMaterial({ color: 0x94a3b8 }) : puffMat);
    p.visible = false;
    scene.add(p);
    crashPuffs.push({ mesh: p, vel: new THREE.Vector3() });
  }

  // State
  let settings = { ...opts.settings };
  let phase: L1Phase = 'flight';
  let phaseTimer = 0;
  let totalTime = 0;
  let score = 0;
  let snacksCollected = 0;
  let feathersFound = 0;
  let dropCheckpointsHit = 0;
  let finalDist = 0;
  let impactTime = 0;
  let lastFlapSound = 0;
  let checkpointToast: string | null = null;
  let checkpointToastTimer = 0;
  let sceneIntro: string | null = null;
  let sceneIntroTimer = 0;
  let replayFrames: RecordedFrame[] = [];
  let replayIndex = 0;
  let completeReported = false;
  let obstacleCooldown = 0;
  let wrongPedHit: PedEntry | null = null;
  let crashAutoRestart = 2.5;
  let poopReleasedInCutscene = false;
  let targetLockDelayTimer = 0;

  const birdPos = new THREE.Vector3(0, 26, 44);
  const birdVel = new THREE.Vector3();
  let birdYaw = Math.PI;
  const dropPos = new THREE.Vector3();
  const dropVel = new THREE.Vector3();
  let kyleeX = 0;
  let kyleeZ = 0;

  const keys = new Set<string>();
  let mouseSteerX = 0;
  let mouseSteerY = 0;
  let pointerDown = false;
  let lastPx = 0;
  let lastPy = 0;

  const onKeyDown = (e: KeyboardEvent) => {
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyE' && phase === 'flight' && snacksCollected >= TOTAL_FOOD_TARGETS) {
      startTargetLockPhase();
    } else if (phase === 'targetLock' && phaseTimer > 0.65 && (e.code === 'KeyE' || e.code === 'Enter')) {
      startPoopCutscene();
    } else if (phase === 'poopCutscene' && phaseTimer > 0.65 && (e.code === 'KeyE' || e.code === 'Enter')) {
      startDropPhase();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const onPointerDown = (e: PointerEvent) => {
    pointerDown = true;
    lastPx = e.clientX;
    lastPy = e.clientY;
  };
  const onPointerUp = () => {
    pointerDown = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (document.pointerLockElement === renderer.domElement) {
      mouseSteerX += e.movementX * 0.0028 * settings.mouseSensitivity;
      mouseSteerY += e.movementY * 0.002 * settings.mouseSensitivity * (settings.invertY ? -1 : 1);
    } else if (pointerDown) {
      mouseSteerX += (e.clientX - lastPx) * 0.0038 * settings.mouseSensitivity;
      mouseSteerY += (e.clientY - lastPy) * 0.0028 * settings.mouseSensitivity * (settings.invertY ? -1 : 1);
      lastPx = e.clientX;
      lastPy = e.clientY;
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointermove', onPointerMove);

  const showToast = (msg: string) => {
    checkpointToast = msg;
    checkpointToastTimer = 3.2;
  };
  const showIntro = (msg: string) => {
    sceneIntro = msg;
    sceneIntroTimer = 3.4;
  };

  const triggerBuildingCrash = (at: THREE.Vector3) => {
    phase = 'crashed';
    phaseTimer = 0;
    crashAutoRestart = 2.5;
    streakGroup.visible = false;
    reticle.visible = false;
    trajLine.visible = false;
    dropMesh.visible = false;
    dropCheckpoints.forEach((c) => (c.mesh.visible = false));
    dropObstacles.forEach((o) => (o.rig.root.visible = false));
    crashPuffs.forEach((cp, idx) => {
      cp.mesh.visible = true;
      cp.mesh.position.copy(at);
      const a = (idx / crashPuffs.length) * Math.PI * 2;
      cp.vel.set(Math.cos(a) * (4 + Math.random() * 5), 2 + Math.random() * 5, Math.sin(a) * (4 + Math.random() * 5));
    });
    soundEngine.playSfx('droneBreak', 0.85, 0.8);
    soundEngine.playSfx('splat', 0.9, 0.7);
    cine.addShake(1.8);
    showIntro('CRASHED INTO A SKYSCRAPER!');
  };

  const isInsideBuilding = (p: THREE.Vector3, margin: number): boolean => {
    for (let i = 0; i < buildingBoxes.length; i++) {
      const b = buildingBoxes[i];
      if (
        p.y < b.height + 0.6 &&
        p.x > b.minX - margin &&
        p.x < b.maxX + margin &&
        p.z > b.minZ - margin &&
        p.z < b.maxZ + margin
      ) {
        return true;
      }
    }
    return false;
  };

  const hideAllFoodMarkers = () => {
    peds.forEach((p) => {
      p.foodTarget = false;
      p.foodStolen = false;
      p.shockTimer = 0;
      p.foodMesh = null;
      p.foodBeacon = null;
      p.foodRing = null;
    });
    foodMarkerPool.forEach((m) => {
      m.mesh.visible = false;
      m.beam.visible = false;
      m.ring.visible = false;
    });
  };

  const assignRandomFoodNPCs = () => {
    hideAllFoodMarkers();
    const spots = [...openFoodSpots];
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    openFoodPeds.forEach((p, idx) => {
      const [ox, oz] = spots[idx % spots.length];
      p.baseX = ox;
      p.baseZ = oz;
      p.radius = 2.2;
      p.angle = idx * 2.1;
      p.foodTarget = true;
      p.foodStolen = false;
      p.foodMesh = foodMarkerPool[idx].mesh;
      p.foodBeacon = foodMarkerPool[idx].beam;
      p.foodRing = foodMarkerPool[idx].ring;
      p.foodMesh.visible = true;
      p.foodBeacon.visible = true;
      p.foodRing.visible = true;
      p.rig.root.position.set(ox + Math.cos(p.angle) * p.radius, 0, oz + Math.sin(p.angle) * p.radius);
    });
  };

  const startTargetLockPhase = () => {
    phase = 'targetLock';
    phaseTimer = 0;
    targetLockDelayTimer = 0;
    foodMarkerPool.forEach((m) => {
      m.mesh.visible = false;
      m.beam.visible = false;
      m.ring.visible = false;
    });
    soundEngine.playSfx('checkpoint');
    showIntro('TARGET LOCKED: KYLEE (AVOID CIVILIANS!)');
    showToast('Watch the bird line up the drop!');
  };

  const startPoopCutscene = () => {
    phase = 'poopCutscene';
    phaseTimer = 0;
    targetLockDelayTimer = 0;
    poopReleasedInCutscene = false;
    bird.root.visible = true;
    birdPos.set(kyleeX, DROP_START_HEIGHT + 3.5, kyleeZ + 1.5);
    birdYaw = Math.PI;
    bird.root.position.copy(birdPos);
    bird.root.rotation.set(0, birdYaw, 0);
    dropPos.set(kyleeX, DROP_START_HEIGHT + 2.4, kyleeZ + 1.2);
    dropMesh.position.copy(dropPos);
    dropMesh.visible = false;
    dropWake.visible = false;
    soundEngine.playSfx('wingFlap', 1.0, 0.55);
    showIntro('INCOMING PAYLOAD...');
    cine.snap(
      new THREE.Vector3(birdPos.x + 8.5, birdPos.y + 0.65, birdPos.z + 6.5),
      new THREE.Vector3(birdPos.x, birdPos.y - 0.5, birdPos.z),
      40,
      0
    );
  };

  const startDropPhase = () => {
    phase = 'drop';
    phaseTimer = 0;
    replayFrames = [];
    dropCheckpointsHit = 0;
    if (wrongPedHit) {
      wrongPedHit.hit = false;
      wrongPedHit.rig.setExpression('neutral');
      wrongPedHit = null;
    }
    birdPos.set(kyleeX + 8, DROP_START_HEIGHT + 20, kyleeZ + 6);
    dropPos.set(kyleeX, DROP_START_HEIGHT, kyleeZ + 0.5);
    dropVel.set(0, -12, 0);
    dropMesh.position.copy(dropPos);
    dropMesh.rotation.set(0, 0, 0);
    dropMesh.visible = true;
    dropWake.visible = true;
    reticle.visible = true;
    trajLine.visible = true;
    streakGroup.visible = true;
    splatDecal.visible = false;
    foodMarkerPool.forEach((m) => {
      m.mesh.visible = false;
      m.beam.visible = false;
      m.ring.visible = false;
    });
    dropCheckpoints.forEach((c) => {
      c.passed = false;
      c.mesh.visible = true;
    });
    dropObstacles.forEach((o) => (o.rig.root.visible = true));
    soundEngine.playSfx('dropLaunch');
    showIntro('POOP DROP · STEER RIGHT ONTO KYLEE!');
    cine.snap(
      new THREE.Vector3(dropPos.x, dropPos.y + 14.5, dropPos.z + 0.9),
      new THREE.Vector3(dropPos.x, Math.max(0, dropPos.y - 26), dropPos.z),
      56,
      0
    );
  };

  const resetLevel = () => {
    phase = 'flight';
    phaseTimer = 0;
    totalTime = 0;
    score = 0;
    snacksCollected = 0;
    feathersFound = 0;
    dropCheckpointsHit = 0;
    completeReported = false;
    replayFrames = [];
    replayIndex = 0;
    crashAutoRestart = 2.5;
    poopReleasedInCutscene = false;
    targetLockDelayTimer = 0;
    bird.root.visible = true;
    if (wrongPedHit) {
      wrongPedHit.hit = false;
      wrongPedHit.rig.setExpression('neutral');
      wrongPedHit = null;
    }
    peds.forEach((p) => {
      p.hit = false;
      p.rig.setExpression('neutral');
    });
    assignRandomFoodNPCs();
    birdPos.set(0, 26, 44);
    birdVel.set(0, 0, 0);
    birdYaw = Math.PI;
    kyleeX = 0;
    kyleeZ = 0;
    kylee.root.position.set(0, 0, 0);
    kylee.setExpression('happy');
    dropMesh.visible = false;
    reticle.visible = false;
    trajLine.visible = false;
    splatDecal.visible = false;
    streakGroup.visible = false;
    beaconBeam.visible = true;
    kyleeArrow.visible = true;
    crashPuffs.forEach((cp) => (cp.mesh.visible = false));
    feathers.forEach((f) => {
      f.collected = false;
      f.mesh.visible = true;
    });
    dropCheckpoints.forEach((c) => {
      c.passed = false;
      c.mesh.visible = false;
    });
    dropObstacles.forEach((o) => (o.rig.root.visible = false));
    soundEngine.setAmbience('city');
    soundEngine.setMuffled(0);
    showIntro('STEP 1: STEAL FOOD FROM 3 NEW YORKERS!');
    showToast('Swoop low over golden beams · Avoid buildings!');
    cine.snap(new THREE.Vector3(0, 32, 58), birdPos, 56, 0);
  };

  resetLevel();

  const tmpVec = new THREE.Vector3();
  const tmpTargetPos = new THREE.Vector3();
  const tmpProj = new THREE.Vector3();
  const tmpCamPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  const computeBearingDeg = (from: THREE.Vector3, to: THREE.Vector3, headingYaw: number): number => {
    const targetYaw = Math.atan2(to.x - from.x, to.z - from.z);
    let diff = ((targetYaw - headingYaw) * 180) / Math.PI;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return diff;
  };

  return {
    update: (dt: number, elapsed: number) => {
      world.step();
      phaseTimer += dt;
      if (phase === 'flight' || phase === 'drop') totalTime += dt;
      if (checkpointToastTimer > 0) {
        checkpointToastTimer -= dt;
        if (checkpointToastTimer <= 0) checkpointToast = null;
      }
      if (sceneIntroTimer > 0) {
        sceneIntroTimer -= dt;
        if (sceneIntroTimer <= 0) sceneIntro = null;
      }
      if (obstacleCooldown > 0) obstacleCooldown -= dt;

      tickerTex.offset.x = (elapsed * 0.1) % 1;

      traffic.forEach((c) => {
        if (c.axis === 'z') {
          c.mesh.position.z += c.dir * c.speed * dt;
          if (c.mesh.position.z > c.limit) c.mesh.position.z = -c.limit;
          if (c.mesh.position.z < -c.limit) c.mesh.position.z = c.limit;
        } else {
          c.mesh.position.x += c.dir * c.speed * dt;
          if (c.mesh.position.x > c.limit) c.mesh.position.x = -c.limit;
          if (c.mesh.position.x < -c.limit) c.mesh.position.x = c.limit;
        }
      });

      peds.forEach((p, idx) => {
        if (p.hit) {
          p.rig.animate(elapsed + idx, 'shock', 1.2);
          return;
        }
        if (p.shockTimer > 0) {
          p.shockTimer -= dt;
          p.rig.animate(elapsed + idx, 'shock', 1.15);
          if (p.shockTimer <= 0) p.rig.setExpression('neutral');
          return;
        }
        if (p.axis === 'z') {
          p.pos += p.dir * p.speed * dt;
          if (p.pos > 140) p.dir = -1;
          if (p.pos < -140) p.dir = 1;
          p.rig.root.position.set(p.baseX, 0, p.pos);
          p.rig.root.rotation.y = p.dir > 0 ? 0 : Math.PI;
        } else if (p.axis === 'x') {
          p.pos += p.dir * p.speed * dt;
          if (p.pos > 55) p.dir = -1;
          if (p.pos < -55) p.dir = 1;
          p.rig.root.position.set(p.pos, 0, p.baseZ);
          p.rig.root.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          p.angle += p.dir * p.speed * dt;
          const px = p.baseX + Math.cos(p.angle) * p.radius;
          const pz = p.baseZ + Math.sin(p.angle) * p.radius;
          p.rig.root.position.set(px, 0, pz);
          p.rig.root.rotation.y = -p.angle + (p.dir > 0 ? 0 : Math.PI);
        }
        p.rig.animate(elapsed + idx * 0.5, 'walk', 0.9);
        if (p.foodTarget && !p.foodStolen && p.foodMesh && p.foodBeacon && p.foodRing) {
          const fx = p.rig.root.position.x;
          const fz = p.rig.root.position.z;
          p.foodMesh.position.set(fx, 3.0 + Math.sin(elapsed * 3.0 + idx) * 0.35, fz);
          p.foodMesh.rotation.y = elapsed * 2.1 + idx;
          p.foodBeacon.position.set(fx, 51, fz);
          p.foodRing.position.set(fx, 0.09, fz);
          p.foodRing.scale.setScalar(1 + Math.sin(elapsed * 4.0 + idx) * 0.14);
        }
      });

      // Animate Midtown street steam vents
      steamVents.forEach((sv, vi) => {
        sv.puffs.forEach((puff, pi) => {
          const cycle = (elapsed * 0.95 + vi * 0.4 + pi * 0.25) % 1;
          puff.position.set(
            sv.x + Math.sin(elapsed * 1.4 + pi) * 0.35 * cycle,
            0.3 + cycle * 4.2,
            sv.z + Math.cos(elapsed * 1.2 + vi) * 0.25 * cycle
          );
          puff.scale.setScalar(0.55 + cycle * 1.85);
        });
      });

      blinkBeacons.forEach((b, i) => {
        b.visible = Math.sin(elapsed * 3.0 + i) > 0;
      });

      // Kylee gently paces central plaza so player can lock onto her clearly
      if (phase === 'flight' || phase === 'targetLock' || phase === 'drop') {
        const walkT = elapsed * 0.3;
        kyleeX = Math.sin(walkT) * 4.2;
        kyleeZ = Math.cos(walkT * 0.7) * 2.8;
        kylee.root.position.set(kyleeX, 0, kyleeZ);
        kylee.root.rotation.y = Math.atan2(Math.cos(walkT) * 4.2, -Math.sin(walkT * 0.7) * 2.0);
        kylee.animate(elapsed, 'walk', 0.75);
      }
      halo.position.set(kyleeX, 0.09, kyleeZ);
      halo.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.14);
      haloGold.position.set(kyleeX, 0.08, kyleeZ);
      haloGold.scale.setScalar(phase === 'drop' || phase === 'targetLock' ? 1.2 + Math.sin(elapsed * 5.0) * 0.24 : 1.0 + Math.sin(elapsed * 2.8) * 0.09);
      beaconBeam.position.set(kyleeX, DROP_START_HEIGHT / 2, kyleeZ);
      const beamMat = beaconBeam.material as THREE.ShaderMaterial;
      beamMat.uniforms.uOpacity.value = phase === 'drop' || phase === 'targetLock' || phase === 'poopCutscene' ? 0.18 + Math.sin(elapsed * 4.2) * 0.04 : 0.1;
      kyleeArrow.visible = phase === 'flight' || phase === 'targetLock' || phase === 'poopCutscene' || phase === 'drop';
      kyleeArrow.position.set(kyleeX, 5.4 + Math.sin(elapsed * 4.4) * 0.9, kyleeZ);
      kyleeArrow.rotation.y = elapsed * 2.2;
      kyleeDropAura.visible = phase === 'drop' || phase === 'targetLock' || phase === 'poopCutscene';
      kyleeDropAura.position.set(kyleeX, 1.85 + Math.sin(elapsed * 4.0) * 0.35, kyleeZ);
      kyleeHighlightLight.position.set(kyleeX, 3.8, kyleeZ);
      kyleeHighlightLight.intensity = phase === 'drop' || phase === 'targetLock' || phase === 'poopCutscene' ? 4.2 : 1.8;
      kyleeSpot.position.set(kyleeX, 20, kyleeZ + 6);
      kyleeSpot.intensity = phase === 'drop' || phase === 'targetLock' || phase === 'poopCutscene' ? 4.6 : 2.8;
      kyleeSpot.target.position.set(kyleeX, 1, kyleeZ);
      kyleeSpot.target.updateMatrixWorld();

      feathers.forEach((f, idx) => {
        if (!f.collected) {
          f.mesh.rotation.y = elapsed * 1.8 + idx;
          f.mesh.position.y = f.pos.y + Math.sin(elapsed * 2.2 + idx) * 0.45;
        }
      });

      let targetScreenPos: HudSnapshot['targetScreenPos'] = null;
      let targetBearingDeg: number | null = null;
      let distReadout: number | null = null;

      if (phase === 'flight') {
        let turn = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) turn += 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) turn -= 1;
        birdYaw += turn * dt * 2.1 - mouseSteerX;
        mouseSteerX *= 0.25;

        const fwd = new THREE.Vector3(Math.sin(birdYaw), 0, Math.cos(birdYaw));
        const moveInput = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 0.6 : 0);
        const speedTarget = 22 + moveInput * 14;
        const ascend =
          (keys.has('Space') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ArrowDown') ? 1 : 0);

        birdVel.x = THREE.MathUtils.damp(birdVel.x, fwd.x * speedTarget, 4.5, dt);
        birdVel.z = THREE.MathUtils.damp(birdVel.z, fwd.z * speedTarget, 4.5, dt);
        birdVel.y = THREE.MathUtils.damp(birdVel.y, ascend * 16 - mouseSteerY * 20, 4.5, dt);
        mouseSteerY *= 0.2;

        birdPos.addScaledVector(birdVel, dt);
        birdPos.x = THREE.MathUtils.clamp(birdPos.x, -260, 260);
        birdPos.z = THREE.MathUtils.clamp(birdPos.z, -330, 330);
        birdPos.y = THREE.MathUtils.clamp(birdPos.y, 4.2, 185);

        if (targetLockDelayTimer > 0) {
          targetLockDelayTimer -= dt;
          if (targetLockDelayTimer <= 0) {
            targetLockDelayTimer = 0;
            startTargetLockPhase();
          }
        }
        // Building collision death!
        if (phase === 'flight' && isInsideBuilding(birdPos, 1.05)) {
          targetLockDelayTimer = 0;
          triggerBuildingCrash(birdPos.clone());
        } else if (phase === 'flight') {
          bird.root.position.copy(birdPos);
          bird.root.rotation.order = 'YXZ';
          const pitchTarget = THREE.MathUtils.clamp(-birdVel.y * 0.044, -0.62, 0.62);
          const rollTarget = THREE.MathUtils.clamp(-turn * 0.42, -0.46, 0.46);
          bird.root.rotation.x = THREE.MathUtils.damp(bird.root.rotation.x, pitchTarget, 8.5, dt);
          bird.root.rotation.y = birdYaw;
          bird.root.rotation.z = THREE.MathUtils.damp(bird.root.rotation.z, rollTarget, 8.0, dt);
          bird.animate(elapsed, ascend > 0 ? 14 : 9);

          if (ascend > 0 && elapsed - lastFlapSound > 0.38) {
            soundEngine.playSfx('wingFlap', 1.0 + Math.random() * 0.12, 0.36);
            lastFlapSound = elapsed;
          }

          // Mandatory objective: swoop down to steal food from 3 random New Yorkers!
          let nearestFoodDist = Infinity;
          let nearestFoodPos: THREE.Vector3 | null = null;
          peds.forEach((p) => {
            if (!p.foodTarget || p.foodStolen) return;
            const px = p.rig.root.position.x;
            const pz = p.rig.root.position.z;
            const horiz = Math.hypot(birdPos.x - px, birdPos.z - pz);
            if (horiz < nearestFoodDist) {
              nearestFoodDist = horiz;
              nearestFoodPos = p.rig.root.position;
            }
            if (horiz < 7.6 && birdPos.y < 15.5) {
              p.foodStolen = true;
              p.shockTimer = 2.8;
              p.rig.setExpression('shock');
              if (p.foodMesh) p.foodMesh.visible = false;
              if (p.foodBeacon) p.foodBeacon.visible = false;
              if (p.foodRing) p.foodRing.visible = false;
              snacksCollected++;
              score += 450;
              soundEngine.playSfx('collect', 0.92 + snacksCollected * 0.12, 0.85);
              if (snacksCollected < TOTAL_FOOD_TARGETS) {
                showToast(`FOOD STOLEN ${snacksCollected}/${TOTAL_FOOD_TARGETS}! SWOOP FOR ${TOTAL_FOOD_TARGETS - snacksCollected} MORE!`);
              } else {
                soundEngine.playSfx('checkpoint');
                showToast('STOMACH FULL! Locking onto Kylee...');
                targetLockDelayTimer = 0.65;
              }
            }
          });

          // Optional bonus stars
          feathers.forEach((f) => {
            if (!f.collected && f.pos.distanceTo(birdPos) < 5.5) {
              f.collected = true;
              f.mesh.visible = false;
              feathersFound++;
              score += 150;
              soundEngine.playSfx('collect', 1.0 + feathersFound * 0.04, 0.65);
            }
          });

          // Compass tracks the nearest NPC carrying food first, otherwise Kylee
          if (nearestFoodPos) {
            tmpTargetPos.copy(nearestFoodPos);
            distReadout = birdPos.distanceTo(tmpTargetPos);
            targetBearingDeg = computeBearingDeg(birdPos, tmpTargetPos, birdYaw);
          } else {
            tmpTargetPos.set(kyleeX, 1.8, kyleeZ);
            distReadout = birdPos.distanceTo(tmpTargetPos);
            targetBearingDeg = computeBearingDeg(birdPos, tmpTargetPos, birdYaw);
          }

          // Always project Kylee HUD reticle when she's in view so player learns who she is early!
          tmpTargetPos.set(kyleeX, 2.2, kyleeZ);
          if (birdPos.distanceTo(tmpTargetPos) < 95) {
            tmpProj.copy(tmpTargetPos).project(camera);
            targetScreenPos = {
              x: (tmpProj.x + 1) * 0.5,
              y: (1 - tmpProj.y) * 0.5,
              visible: tmpProj.z < 1 && tmpProj.x > -1.0 && tmpProj.x < 1.0 && tmpProj.y > -1.0 && tmpProj.y < 1.0,
            };
          }

          tmpCamPos.set(birdPos.x - fwd.x * 13, birdPos.y + 4.4, birdPos.z - fwd.z * 13);
          tmpLook.set(birdPos.x + fwd.x * 10, birdPos.y + 0.4, birdPos.z + fwd.z * 10);
          cine.follow({ position: tmpCamPos, lookAt: tmpLook, fov: 56, damp: 6.5 }, dt);
        }
      } else if (phase === 'targetLock') {
        // Brief dramatic pan onto Kylee in the crowded plaza so player sees WHO to poop on!
        tmpTargetPos.set(kyleeX, 2.2, kyleeZ);
        tmpProj.copy(tmpTargetPos).project(camera);
        targetScreenPos = {
          x: (tmpProj.x + 1) * 0.5,
          y: (1 - tmpProj.y) * 0.5,
          visible: tmpProj.z < 1 && tmpProj.x > -1.05 && tmpProj.x < 1.05 && tmpProj.y > -1.05 && tmpProj.y < 1.05,
        };
        const t = Math.min(1, phaseTimer / 2.6);
        const ease = t * t * (3 - 2 * t);
        cine.orbit(
          tmpVec.set(kyleeX, 1.35, kyleeZ),
          THREE.MathUtils.lerp(32, 8.8, ease),
          THREE.MathUtils.lerp(24, 3.6, ease),
          ease * 1.45,
          dt,
          {
            fov: THREE.MathUtils.lerp(56, 36, ease),
            damp: 5.5,
            roll: Math.sin(t * Math.PI) * 0.04,
          }
        );
        if (phaseTimer >= 2.7) startPoopCutscene();
      } else if (phase === 'poopCutscene') {
        // Dramatic cinematic mid-air shot: tense low-angle orbit as the pigeon puffs up and drops the payload!
        const hoverY = DROP_START_HEIGHT + 3.5 + Math.sin(phaseTimer * 4.5) * 0.35;
        birdPos.set(kyleeX, hoverY, kyleeZ + 1.5);
        bird.root.position.copy(birdPos);
        bird.root.rotation.order = 'YXZ';
        const squeezeTilt = phaseTimer > 0.65 && phaseTimer < 1.35 ? -0.36 : Math.sin(phaseTimer * 3.0) * 0.08;
        bird.root.rotation.set(squeezeTilt, Math.PI, Math.sin(phaseTimer * 5.0) * 0.08);
        bird.animate(elapsed, phaseTimer > 0.55 && phaseTimer < 1.4 ? 20 : 11);

        if (!poopReleasedInCutscene && phaseTimer >= 1.25) {
          poopReleasedInCutscene = true;
          dropPos.set(kyleeX, hoverY - 1.2, kyleeZ + 1.2);
          dropVel.set(0, -8, 0);
          dropMesh.position.copy(dropPos);
          dropMesh.visible = true;
          dropWake.visible = true;
          soundEngine.playSfx('dramaticBoom', 0.9, 0.72);
          soundEngine.playSfx('fart', 1.05, 0.95);
          soundEngine.playSfx('dropLaunch', 1.0, 0.85);
          cine.addShake(0.85);
        }

        if (poopReleasedInCutscene) {
          dropVel.y -= 15 * dt;
          dropPos.addScaledVector(dropVel, dt);
          dropMesh.position.copy(dropPos);
          dropMesh.rotation.y += dt * 3.4;
        }

        // Camera sweeps dramatically from a tight low-angle hero close-up into straight above the falling poop
        const panDown = poopReleasedInCutscene ? Math.min(1, (phaseTimer - 1.25) / 1.4) : 0;
        const ease = panDown * panDown * (3 - 2 * panDown);
        const orbitAng = phaseTimer * 0.75;
        tmpCamPos.set(
          THREE.MathUtils.lerp(birdPos.x + Math.cos(orbitAng) * 7.8, dropPos.x, ease),
          THREE.MathUtils.lerp(birdPos.y + 0.65, dropPos.y + 14.5, ease),
          THREE.MathUtils.lerp(birdPos.z + Math.sin(orbitAng) * 7.8, dropPos.z + 0.9, ease)
        );
        tmpLook.set(
          THREE.MathUtils.lerp(birdPos.x, dropPos.x, ease),
          THREE.MathUtils.lerp(birdPos.y - 0.5, Math.max(0, dropPos.y - 26), ease),
          THREE.MathUtils.lerp(birdPos.z, dropPos.z, ease)
        );
        cine.follow(
          {
            position: tmpCamPos,
            lookAt: tmpLook,
            fov: THREE.MathUtils.lerp(36, 56, ease),
            damp: 7.2,
            roll: (1 - ease) * 0.04,
          },
          dt
        );

        if (phaseTimer >= 3.1) startDropPhase();
      } else if (phase === 'drop') {
        // Stable, crystal-clear steering aligned directly to screen axes (W north / S south / A west / D east)
        const steerSpeed = 20;
        let sx = 0;
        let sz = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) sx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) sx += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) sz -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) sz += 1;

        dropVel.x = THREE.MathUtils.damp(dropVel.x, sx * steerSpeed, 5.2, dt);
        dropVel.z = THREE.MathUtils.damp(dropVel.z, sz * steerSpeed, 5.2, dt);
        const diveBoost = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 10 : 0;
        dropVel.y = Math.max(-28, dropVel.y - (4.8 + diveBoost * 0.35) * dt);

        dropPos.addScaledVector(dropVel, dt);
        dropPos.x = THREE.MathUtils.clamp(dropPos.x, -21, 21);
        dropPos.z = THREE.MathUtils.clamp(dropPos.z, -38, 38);
        dropMesh.position.copy(dropPos);
        dropMesh.rotation.y += dt * 2.2;
        dropMesh.rotation.z = THREE.MathUtils.clamp(-dropVel.x * 0.025, -0.35, 0.35);
        dropMesh.rotation.x = THREE.MathUtils.clamp(dropVel.z * 0.025, -0.35, 0.35);

        // Clean trajectory guide straight down to the moving landing ring
        const posAttr = trajLineGeo.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, dropPos.x, dropPos.y, dropPos.z);
        posAttr.setXYZ(1, dropPos.x, 0.14, dropPos.z);
        posAttr.needsUpdate = true;

        reticle.position.set(dropPos.x, 0.14, dropPos.z);
        reticle.rotation.z = elapsed * 1.4;

        // Subtle wind lines around periphery
        streakGroup.position.set(dropPos.x, dropPos.y - 30, dropPos.z);
        streakGroup.children.forEach((c) => {
          c.position.y += 48 * dt;
          if (c.position.y > 70) c.position.y -= 100;
        });

        // 2 well-spaced patrol drones
        dropObstacles.forEach((o) => {
          const ang = elapsed * o.speed + o.phase;
          const ox = Math.cos(ang) * o.radius;
          const oz = Math.sin(ang) * (o.radius * 0.72);
          o.rig.root.position.set(ox, o.y, oz);
          o.rig.root.rotation.y = -ang;
          o.rig.animate(elapsed, 0.35);
          if (obstacleCooldown <= 0 && o.rig.root.position.distanceTo(dropPos) < 3.8) {
            obstacleCooldown = 1.0;
            dropVel.x += (dropPos.x - ox) * 3.5;
            dropVel.z += (dropPos.z - oz) * 3.5;
            score = Math.max(0, score - 100);
            soundEngine.playSfx('droneBreak', 1.15, 0.5);
            showToast('DRONE CLIPPED (-100)');
          }
        });

        dropCheckpoints.forEach((cp) => {
          if (!cp.passed && Math.abs(dropPos.y - cp.y) < 3.2) {
            if (Math.hypot(dropPos.x, dropPos.z) < 9.5) {
              cp.passed = true;
              cp.mesh.visible = false;
              dropCheckpointsHit++;
              score += 200;
              soundEngine.playSfx('ringPass', 1.2, 0.65);
              showToast('CHECKPOINT +200');
            }
          }
        });

        birdPos.set(dropPos.x + 8, Math.min(DROP_START_HEIGHT + 22, dropPos.y + 24), dropPos.z + 6);
        bird.root.position.copy(birdPos);
        bird.animate(elapsed, 11);

        tmpTargetPos.set(kyleeX, 1.3, kyleeZ);
        distReadout = Math.hypot(dropPos.x - kyleeX, dropPos.z - kyleeZ);
        targetBearingDeg = computeBearingDeg(dropPos, tmpTargetPos, 0);

        tmpProj.copy(tmpTargetPos).project(camera);
        targetScreenPos = {
          x: (tmpProj.x + 1) * 0.5,
          y: (1 - tmpProj.y) * 0.5,
          visible: tmpProj.z < 1 && tmpProj.x > -1.05 && tmpProj.x < 1.05 && tmpProj.y > -1.05 && tmpProj.y < 1.05,
        };

        if (replayFrames.length < 240) {
          replayFrames.push({
            dropPos: dropPos.clone(),
            birdPos: birdPos.clone(),
            kyleePos: new THREE.Vector3(kyleeX, 0, kyleeZ),
          });
        }

        // STRAIGHT-DOWN TOP VIEW right above the poop so the player can aim directly at Kylee below!
        tmpCamPos.set(dropPos.x, dropPos.y + 14.5, dropPos.z + 0.9);
        tmpLook.set(dropPos.x, Math.max(0, dropPos.y - 26), dropPos.z);
        cine.follow({ position: tmpCamPos, lookAt: tmpLook, fov: 56, damp: 9.5, roll: 0 }, dt);

        if (dropPos.y <= 1.2) {
          dropPos.y = 1.1;
          finalDist = Math.hypot(dropPos.x - kyleeX, dropPos.z - kyleeZ);
          streakGroup.visible = false;
          dropWake.visible = false;
          reticle.visible = false;
          trajLine.visible = false;
          dropCheckpoints.forEach((c) => (c.mesh.visible = false));
          dropObstacles.forEach((o) => (o.rig.root.visible = false));
          splatDecal.position.set(dropPos.x, 0.09, dropPos.z);
          splatDecal.visible = true;
          soundEngine.playSfx('splat');

          // Check if player hit an innocent civilian instead of Kylee!
          let closestCiv: PedEntry | null = null;
          let closestCivDist = Infinity;
          for (let i = 0; i < peds.length; i++) {
            const pr = peds[i];
            const d = Math.hypot(dropPos.x - pr.rig.root.position.x, dropPos.z - pr.rig.root.position.z);
            if (d < closestCivDist) {
              closestCivDist = d;
              closestCiv = pr;
            }
          }

          if (finalDist <= KYLEE_HIT_RADIUS && finalDist <= closestCivDist) {
            score += Math.round(Math.max(200, (1 - finalDist / KYLEE_HIT_RADIUS) * 1000));
            kylee.setExpression('shock');
            soundEngine.playSfx('blessedChime');
            phase = 'slowmo';
            phaseTimer = 0;
            impactTime = 0;
          } else if (closestCiv && closestCivDist <= CIV_HIT_RADIUS) {
            wrongPedHit = closestCiv;
            wrongPedHit.hit = true;
            wrongPedHit.rig.setExpression('shock');
            phase = 'wrongTarget';
            phaseTimer = 0;
            cine.addShake(0.8);
          } else {
            kylee.setExpression('happy');
            phase = 'miss';
            phaseTimer = 0;
          }
        }
      } else if (phase === 'slowmo') {
        impactTime += dt * 0.45;
        kylee.animate(impactTime * 3.8, 'blessed', 1.0);
        cine.orbit(tmpVec.set(kyleeX, 1.35, kyleeZ), 5.6, 2.1, phaseTimer * 0.85, dt, {
          fov: 38,
          damp: 5.0,
          lookOffsetY: 0.25,
          roll: -0.04,
        });
        if (phaseTimer > 3.6) {
          phase = 'replay';
          phaseTimer = 0;
          replayIndex = Math.max(0, replayFrames.length - 90);
          dropMesh.visible = true;
          dropWake.visible = true;
        }
      } else if (phase === 'replay') {
        replayIndex += dt * 26;
        const idx = Math.min(replayFrames.length - 1, Math.floor(replayIndex));
        if (replayFrames.length > 0) {
          const rf = replayFrames[idx];
          dropMesh.position.copy(rf.dropPos);
          bird.root.position.copy(rf.birdPos);
          kylee.root.position.copy(rf.kyleePos);
          cine.follow(
            {
              position: tmpCamPos.set(rf.dropPos.x + 11, rf.dropPos.y + 5, rf.dropPos.z + 11),
              lookAt: rf.dropPos,
              fov: 46,
              damp: 6.0,
            },
            dt
          );
        }
        if (replayIndex >= replayFrames.length - 1 || phaseTimer > 3.6) {
          phase = 'complete';
          phaseTimer = 0;
          if (!completeReported) {
            completeReported = true;
            opts.onComplete({
              distance: finalDist,
              score,
              completionTime: totalTime,
              collectiblesFound: feathersFound,
              collectiblesTotal: TOTAL_FEATHERS,
            });
          }
        }
      } else if (phase === 'complete') {
        kylee.animate(elapsed, 'blessed', 0.85);
        cine.orbit(tmpVec.set(kyleeX, 1.3, kyleeZ), 7.6, 2.8, elapsed * 0.35, dt, {
          fov: 45,
          damp: 3.5,
          lookOffsetY: 0.15,
        });
      } else if (phase === 'miss') {
        kylee.animate(elapsed, 'wave', 0.9);
        cine.orbit(tmpVec.set(kyleeX, 1.3, kyleeZ), 9.0, 3.8, elapsed * 0.25, dt, {
          fov: 48,
          damp: 3.5,
        });
      } else if (phase === 'wrongTarget') {
        const tx = wrongPedHit ? wrongPedHit.rig.root.position.x : dropPos.x;
        const tz = wrongPedHit ? wrongPedHit.rig.root.position.z : dropPos.z;
        cine.orbit(tmpVec.set(tx, 1.35, tz), 6.2, 2.5, elapsed * 0.4, dt, {
          fov: 44,
          damp: 4.5,
        });
      } else if (phase === 'crashed') {
        crashAutoRestart = Math.max(0, crashAutoRestart - dt);
        crashPuffs.forEach((cp) => {
          cp.vel.y -= 14 * dt;
          cp.mesh.position.addScaledVector(cp.vel, dt);
          cp.mesh.rotation.x += 4.5 * dt;
          cp.mesh.rotation.y += 3.2 * dt;
        });
        cine.orbit(birdPos, 9.5, 3.2, elapsed * 0.55, dt, { fov: 50, damp: 4.0 });
        if (crashAutoRestart <= 0) {
          resetLevel();
          return;
        }
      }

      postFx.render(elapsed);

      const objDone =
        (snacksCollected >= TOTAL_FOOD_TARGETS ? 1 : 0) +
        (phase === 'complete' ? 1 : 0) +
        (dropCheckpointsHit >= 1 ? 1 : 0);
      const accuracyPct = Math.round(Math.max(0, (1 - Math.min(finalDist, KYLEE_HIT_RADIUS) / KYLEE_HIT_RADIUS) * 100));

      opts.onHud({
        phase,
        phaseLabel:
          phase === 'flight'
            ? 'Step 1 · Food Heist'
            : phase === 'targetLock'
            ? 'Step 2 · Target Lock'
            : phase === 'poopCutscene'
            ? 'Mid-Air Drop!'
            : phase === 'drop'
            ? 'Step 3 · Aim the Poop'
            : phase === 'slowmo'
            ? 'Slow-Motion Impact'
            : phase === 'replay'
            ? 'Instant Replay'
            : phase === 'complete'
            ? 'Blessed'
            : phase === 'crashed'
            ? 'Crashed!'
            : phase === 'wrongTarget'
            ? 'Wrong Person!'
            : 'Missed Target',
        objective:
          phase === 'flight'
            ? snacksCollected < TOTAL_FOOD_TARGETS
              ? `Swoop down and steal food from 3 random New Yorkers (${snacksCollected}/${TOTAL_FOOD_TARGETS})! Hitting a building restarts the level.`
              : 'All 3 meals stolen! Locking onto Kylee...'
            : phase === 'targetLock'
            ? 'THAT is Kylee (pink spotlight & arrow). Hit her — NOT the innocent New Yorkers!'
            : phase === 'poopCutscene'
            ? 'Take aim as soon as the camera locks straight down!'
            : phase === 'drop'
            ? 'Guide the poop straight onto Kylee’s glowing pink target! Avoid civilians!'
            : '',
        objectives:
          phase === 'flight'
            ? [
                { id: 'snacks', label: 'Steal Food from 3 Open NPCs', done: snacksCollected >= TOTAL_FOOD_TARGETS, progress: `${snacksCollected}/${TOTAL_FOOD_TARGETS}` },
              ]
            : phase === 'drop'
            ? [{ id: 'hit', label: 'Hit Kylee (Pink Arrow)', done: false, progress: `${(distReadout ?? 0).toFixed(1)}m` }]
            : undefined,
        collectibles: { label: 'Stars', found: feathersFound, total: TOTAL_FEATHERS },
        score,
        elapsedTime: totalTime,
        sceneIntro,
        checkpointToast,
        controlsHint:
          phase === 'flight'
            ? 'WASD Fly · Mouse/Drag Turn · ↑/Space Up · ↓/Shift Down · Avoid Buildings!'
            : phase === 'drop'
            ? 'WASD Aim Straight Down · Shift Fall Faster · Hit Kylee Only!'
            : undefined,
        altitude: phase === 'drop' ? dropPos.y : phase === 'flight' ? birdPos.y : null,
        speed: phase === 'drop' ? Math.abs(dropVel.y) : phase === 'flight' ? birdVel.length() : null,
        distanceToTarget: distReadout,
        targetBearingDeg,
        dropReady: phase === 'flight' && snacksCollected >= TOTAL_FOOD_TARGETS,
        targetScreenPos,
        letterbox: phase === 'slowmo' || phase === 'replay' || phase === 'targetLock' || phase === 'poopCutscene',
        slowMoActive: phase === 'slowmo',
        skipPrompt: phase === 'slowmo' || phase === 'replay' || phase === 'targetLock' || phase === 'poopCutscene',
        banner:
          phase === 'complete'
            ? {
                eyebrow: 'LEVEL 01 COMPLETE',
                title: 'KYLEE HAS BEEN BLESSED.',
                subtitle: `Direct hit within ${finalDist.toFixed(1)}m from ${DROP_START_HEIGHT}m above Times Square.`,
                tone: 'gold',
                primaryLabel: 'Continue to Level 2',
                secondaryLabel: 'Replay Level',
                stats: {
                  completionTime: totalTime,
                  score,
                  objectivesCompleted: objDone,
                  objectivesTotal: 3,
                  collectiblesFound: feathersFound,
                  collectiblesTotal: TOTAL_FEATHERS,
                  extraLabel: 'Drop Accuracy',
                  extraValue: `${accuracyPct}% (${finalDist.toFixed(1)}m)`,
                },
              }
            : phase === 'crashed'
            ? {
                eyebrow: 'BUILDING COLLISION',
                title: 'YOU HIT A BUILDING!',
                subtitle: `Ouch! You slammed straight into a Midtown skyscraper. Auto-restarting in ${crashAutoRestart.toFixed(1)}s...`,
                tone: 'miss',
                primaryLabel: 'Restart Level Now',
              }
            : phase === 'wrongTarget'
            ? {
                eyebrow: 'LEVEL FAILED',
                title: 'WRONG PERSON!',
                subtitle: 'You pooped on an innocent New Yorker instead of Kylee! Aim for the glowing pink spotlight & arrow.',
                tone: 'miss',
                primaryLabel: 'Retry Drop',
                secondaryLabel: 'Restart Level',
              }
            : phase === 'miss'
            ? {
                eyebrow: 'JUST MISSED',
                title: 'SO CLOSE!',
                subtitle: `Landed ${finalDist.toFixed(1)}m away from Kylee. Align the blue ring over her glowing pink target!`,
                tone: 'miss',
                primaryLabel: 'Retry Drop',
                secondaryLabel: 'Restart Level',
              }
            : null,
      });
    },
    resize: (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      postFx.resize(w, h);
    },
    onAction: (action: string) => {
      if (action === 'drop' && phase === 'flight' && snacksCollected >= TOTAL_FOOD_TARGETS) startTargetLockPhase();
      if (action === 'skip') {
        if (phase === 'targetLock') {
          startPoopCutscene();
        } else if (phase === 'poopCutscene') {
          startDropPhase();
        } else if (phase === 'slowmo') {
          phase = 'replay';
          phaseTimer = 0;
          replayIndex = Math.max(0, replayFrames.length - 75);
        } else if (phase === 'replay') {
          phase = 'complete';
          if (!completeReported) {
            completeReported = true;
            opts.onComplete({
              distance: finalDist,
              score,
              completionTime: totalTime,
              collectiblesFound: feathersFound,
              collectiblesTotal: TOTAL_FEATHERS,
            });
          }
        }
      }
      if (action === 'banner-primary') {
        if (phase === 'complete') opts.onNext();
        if (phase === 'miss' || phase === 'wrongTarget') startDropPhase();
        if (phase === 'crashed') resetLevel();
      }
      if (action === 'banner-secondary') resetLevel();
    },
    setSettings: (s: GameSettings) => {
      settings = { ...s };
    },
    restart: () => resetLevel(),
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      postFx.dispose();
      world.free();
      disposeSceneResources(scene);
    },
  };
}
