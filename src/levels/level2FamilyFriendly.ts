import * as THREE from 'three';
import {
  applyStudioEnvironment,
  configureSoftShadow,
  disposeSceneResources,
  ensureRapier,
  ensureUv1,
} from '../engine/renderer';
import { CinematicCamera } from '../engine/cinematicCamera';
import {
  createAsphaltTexture,
  createGrassTexture,
  createPBRTextureSet,
  createSidewalkTexture,
  createSkyDome,
} from '../engine/textures';
import {
  createCafeTableSet,
  createParkBench,
  createParkBush,
  createPlaygroundSet,
  createStreetLight,
  createStreetPlanter,
  createSuburbanHouse,
  createTrashBin,
} from '../engine/cityAssets';
import { createPostEffects, createVolumetricBeam } from '../engine/postEffects';
import {
  createBloomCan,
  createCharacter,
  createCollectibleCap,
  createDrone,
  createMcChaosBag,
  createParkTree,
  createStylizedCar,
} from '../engine/characterBuilder';
import { soundEngine } from '../audio/soundEngine';
import { computeDialogueDuration } from '../engine/dialogue';
import { DialogueLine, GameSettings, HudSnapshot, LevelCompletionData, SceneController } from '../types/game';

interface Level2Options {
  settings: GameSettings;
  onHud: (hud: HudSnapshot) => void;
  onComplete: (data: LevelCompletionData) => void;
  onNext: () => void;
  onMenu: () => void;
}

type L2Phase =
  | 'crispyWalk'
  | 'dronePlay'
  | 'cineGust'
  | 'cineJoeRun'
  | 'cineSmash'
  | 'cineZoomJoe'
  | 'cineDialogue1'
  | 'cineDialogue2'
  | 'cineCutawayFood'
  | 'cineFart'
  | 'complete';

const TOTAL_CAPS = 8;

export async function createLevel2FamilyFriendly(
  renderer: THREE.WebGLRenderer,
  opts: Level2Options
): Promise<SceneController> {
  const RAPIER = await ensureRapier();
  const world = new RAPIER.World({ x: 0, y: -15.0, z: 0 });
  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(RAPIER.ColliderDesc.cuboid(120, 0.5, 120).setTranslation(0, -0.5, 0), groundBody);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x95cef5);
  scene.fog = new THREE.FogExp2(0xcde8fb, 0.0058);
  applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.2, 420);
  const cine = new CinematicCamera(camera);
  const postFx = createPostEffects(renderer, scene, camera, {
    bloomStrength: 0.05,
    bloomRadius: 0.22,
    bloomThreshold: 1.5,
    saturation: 1.1,
    contrast: 1.04,
    exposure: 0.98,
    tint: new THREE.Color(0xfff4f8),
    tintStrength: 0.04,
    vignette: 0.14,
  });

  scene.add(createSkyDome('#1d6fb8', '#7ac2f0', '#fef0c7', 260));
  scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x4d7c3f, 0.95));

  const sun = new THREE.DirectionalLight(0xfff5db, 1.85);
  sun.position.set(36, 54, 30);
  configureSoftShadow(sun, 64, 180, 4);
  scene.add(sun);

  const joeSpot = new THREE.SpotLight(0xe0f2fe, 0, 32, Math.PI / 5, 0.45, 1.2);
  joeSpot.position.set(4, 14, 12);
  scene.add(joeSpot);

  const joeBeam = createVolumetricBeam(0xe0f2fe, 0.8, 3.2, 16, 0.12);
  joeBeam.visible = false;
  scene.add(joeBeam);

  // Expanded neighborhood ground with procedural FBM normal, AO & roughness maps
  const grassTex = createGrassTexture(renderer);
  const grassPBR = createPBRTextureSet(renderer, 'grass', 18, 18, 128);
  const ground = new THREE.Mesh(
    ensureUv1(new THREE.PlaneGeometry(240, 240)),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      normalMap: grassPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      aoMap: grassPBR.aoMap,
      aoMapIntensity: 0.72,
      roughnessMap: grassPBR.roughnessMap,
      roughness: 0.92,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const sidewalkTex = createSidewalkTexture(renderer);
  const sidewalkPBR = createPBRTextureSet(renderer, 'sidewalk', 8, 8, 128);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    normalMap: sidewalkPBR.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    aoMap: sidewalkPBR.aoMap,
    aoMapIntensity: 0.72,
    roughnessMap: sidewalkPBR.roughnessMap,
    roughness: 0.84,
  });

  // Central Plaza + park benches + lamp posts
  const plaza = new THREE.Mesh(ensureUv1(new THREE.CylinderGeometry(16, 16.5, 0.14, 48)), plazaMat);
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  scene.add(plaza);

  [
    [-8.5, 8.5, Math.PI * 0.75],
    [8.5, 8.5, -Math.PI * 0.75],
    [9.5, -7.5, -Math.PI * 0.25],
  ].forEach(([bx, bz, ry]) => {
    const bench = createParkBench(renderer);
    bench.position.set(bx, 0.1, bz);
    bench.rotation.y = ry;
    scene.add(bench);
  });
  [[-13.5, 4.5], [13.5, -4.5]].forEach(([lx, lz]) => {
    const lamp = createStreetLight(false);
    lamp.scale.setScalar(0.85);
    lamp.position.set(lx, 0.1, lz);
    lamp.rotation.y = lx > 0 ? Math.PI : 0;
    scene.add(lamp);
  });

  // Connecting concrete walkways to all zones
  [
    [0, -26, 7, 36],
    [0, 26, 7, 36],
    [-26, 0, 36, 7],
    [26, 0, 36, 7],
  ].forEach(([x, z, w, d]) => {
    const p = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w, 0.12, d)), plazaMat);
    p.position.set(x, 0.03, z);
    p.receiveShadow = true;
    scene.add(p);
  });

  // Outer perimeter boulevard road with normal/AO/roughness maps
  const roadTex = createAsphaltTexture(renderer);
  const roadPBR = createPBRTextureSet(renderer, 'asphalt', 12, 2, 128);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    normalMap: roadPBR.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    aoMap: roadPBR.aoMap,
    aoMapIntensity: 0.65,
    roughnessMap: roadPBR.roughnessMap,
    roughness: 0.86,
  });
  const roadNorth = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(120, 0.08, 10)), roadMat);
  roadNorth.position.set(0, 0.02, -48);
  roadNorth.receiveShadow = true;
  const roadEast = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(10, 0.08, 110)), roadMat);
  roadEast.position.set(48, 0.02, 0);
  roadEast.receiveShadow = true;
  scene.add(roadNorth, roadEast);

  // Moving boulevard cars
  const roadCars: { mesh: THREE.Group; axis: 'x' | 'z'; dir: number; speed: number }[] = [];
  [0xef4444, 0xfacc15, 0x38bdf8, 0xf8fafc].forEach((col, i) => {
    const c = createStylizedCar(col);
    if (i < 2) {
      c.position.set(-40 + i * 50, 0.05, -48 + (i === 0 ? -2.2 : 2.2));
      c.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2;
      roadCars.push({ mesh: c, axis: 'x', dir: i === 0 ? 1 : -1, speed: 12 + i * 2 });
    } else {
      c.position.set(48 + (i === 2 ? -2.2 : 2.2), 0.05, -35 + (i - 2) * 50);
      c.rotation.y = i === 2 ? 0 : Math.PI;
      roadCars.push({ mesh: c, axis: 'z', dir: i === 2 ? 1 : -1, speed: 11 + i * 1.5 });
    }
    scene.add(c);
  });

  // Zone 1: Sculpted Multi-Tier Stone Fountain with LatheGeometry bowls & TubeGeometry water arcs
  const stonePBR = createPBRTextureSet(renderer, 'stone', 3, 2, 128);
  const fStoneMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    normalMap: stonePBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    aoMap: stonePBR.aoMap,
    aoMapIntensity: 0.7,
    roughness: 0.62,
  });
  const fountain = new THREE.Group();
  fountain.position.set(0, 0.1, -6.5);
  const basinProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(3.65, 0),
    new THREE.Vector2(3.75, 0.16),
    new THREE.Vector2(3.55, 0.56),
    new THREE.Vector2(3.62, 0.74),
    new THREE.Vector2(3.15, 0.78),
    new THREE.Vector2(3.05, 0.52),
    new THREE.Vector2(0, 0.45),
  ];
  const fBase = new THREE.Mesh(ensureUv1(new THREE.LatheGeometry(basinProfile, 36)), fStoneMat);
  fBase.castShadow = true;
  fBase.receiveShadow = true;

  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(3.04, 3.04, 0.08, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, transmission: 0.25, clearcoat: 1.0 })
  );
  fWater.position.y = 0.62;

  const spireProfile = [
    new THREE.Vector2(0, 0.42),
    new THREE.Vector2(0.78, 0.42),
    new THREE.Vector2(0.46, 0.85),
    new THREE.Vector2(0.36, 1.38),
    new THREE.Vector2(1.42, 1.62),
    new THREE.Vector2(1.48, 1.76),
    new THREE.Vector2(1.22, 1.78),
    new THREE.Vector2(0.34, 1.56),
    new THREE.Vector2(0.26, 2.15),
    new THREE.Vector2(0.72, 2.34),
    new THREE.Vector2(0.76, 2.44),
    new THREE.Vector2(0.55, 2.46),
    new THREE.Vector2(0.18, 2.3),
    new THREE.Vector2(0.14, 2.75),
    new THREE.Vector2(0, 2.9),
  ];
  const fSpire = new THREE.Mesh(ensureUv1(new THREE.LatheGeometry(spireProfile, 28)), fStoneMat);
  fSpire.castShadow = true;

  const waterArcMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    roughness: 0.1,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1.0,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.12, 2.78, Math.sin(a) * 0.12),
      new THREE.Vector3(Math.cos(a) * 0.9, 2.58, Math.sin(a) * 0.9),
      new THREE.Vector3(Math.cos(a) * 1.68, 1.65, Math.sin(a) * 1.68),
      new THREE.Vector3(Math.cos(a) * 2.15, 0.65, Math.sin(a) * 2.15),
    ]);
    fountain.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.04, 6, false), waterArcMat));
  }
  fountain.add(fBase, fWater, fSpire);
  scene.add(fountain);
  world.createCollider(RAPIER.ColliderDesc.cylinder(1.2, 3.6).setTranslation(0, 1.0, -6.5), groundBody);

  // Detailed Gazebo landmark with stepped octagonal base, turned columns, balustrades & roof finial
  const gazebo = new THREE.Group();
  gazebo.position.set(22, 0.1, -14);
  const gzStep1 = new THREE.Mesh(ensureUv1(new THREE.CylinderGeometry(4.65, 4.85, 0.22, 8)), fStoneMat);
  gzStep1.position.y = 0.11;
  gzStep1.receiveShadow = true;
  const gzFloor = new THREE.Mesh(ensureUv1(new THREE.CylinderGeometry(4.15, 4.3, 0.28, 8)), fStoneMat);
  gzFloor.position.y = 0.34;
  gzFloor.receiveShadow = true;
  gazebo.add(gzStep1, gzFloor);

  const trimWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const colProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.2, 0.16),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.12, 3.15),
    new THREE.Vector2(0.18, 3.32),
    new THREE.Vector2(0.22, 3.5),
    new THREE.Vector2(0, 3.5),
  ];
  const colGeo = new THREE.LatheGeometry(colProfile, 12);
  const posts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * 3.55, 0.48, Math.sin(a) * 3.55);
    posts.push(p);
    const post = new THREE.Mesh(colGeo, trimWhite);
    post.position.copy(p);
    post.castShadow = true;
    gazebo.add(post);
  }
  // Balustrade railings on 7 sides (leave front entrance open)
  for (let i = 1; i < 8; i++) {
    const p1 = posts[i];
    const p2 = posts[(i + 1) % 8];
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const len = p1.distanceTo(p2);
    const ang = Math.atan2(p2.x - p1.x, p2.z - p1.z);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, len), trimWhite);
    rail.position.set(mid.x, 1.38, mid.z);
    rail.rotation.y = ang;
    gazebo.add(rail);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, len), trimWhite);
    botRail.position.set(mid.x, 0.66, mid.z);
    botRail.rotation.y = ang;
    gazebo.add(botRail);
    for (let b = 1; b <= 4; b++) {
      const bp = new THREE.Vector3().lerpVectors(p1, p2, b / 5);
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 6), trimWhite);
      bal.position.set(bp.x, 1.02, bp.z);
      gazebo.add(bal);
    }
  }
  const gzCornice = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.1, 0.34, 8), trimWhite);
  gzCornice.position.y = 4.05;
  const gzRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.95, 2.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.62 })
  );
  gzRoof.position.y = 5.3;
  gzRoof.castShadow = true;
  const gzFinial = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.12, 0.28),
      new THREE.Vector2(0.18, 0.45), new THREE.Vector2(0.04, 0.88), new THREE.Vector2(0, 0.92),
    ], 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.24 })
  );
  gzFinial.position.y = 6.4;
  gazebo.add(gzCornice, gzRoof, gzFinial);
  scene.add(gazebo);

  // Zone 2: McChaos / McDonald's Patio (Justin & JD eat here!)
  const patioGroup = new THREE.Group();
  patioGroup.position.set(-14, 0.08, -14);
  const patioPad = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(16, 0.14, 14)), plazaMat);
  patioPad.receiveShadow = true;
  patioGroup.add(patioPad);

  // Detailed McChaos Kiosk with recessed service window, striped awning, menu board & curved golden arches
  const kiosk = new THREE.Mesh(
    ensureUv1(new THREE.BoxGeometry(7.2, 4.0, 4.5)),
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      normalMap: stonePBR.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.56,
    })
  );
  kiosk.position.set(-2.5, 2.0, -4.0);
  kiosk.castShadow = true;
  const kioskTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.35, 4.7),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })
  );
  kioskTrim.position.set(-2.5, 0.18, -4.0);
  const kioskRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.58, 5.5),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 })
  );
  kioskRoof.position.set(-2.5, 4.2, -4.0);
  // Service window + shelf + awning
  const winFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.55, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
  );
  winFrame.position.set(-2.5, 2.05, -1.72);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.2 })
  );
  winGlass.position.set(-2.5, 2.05, -1.62);
  const counterLedge = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 0.14, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 })
  );
  counterLedge.position.set(-2.5, 1.24, -1.35);
  const kioskAwning = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  kioskAwning.position.set(-2.5, 2.98, -1.25);
  kioskAwning.rotation.x = 0.28;
  // Side menu board
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.65, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 })
  );
  menuBoard.position.set(0.35, 1.85, -1.68);
  const menuGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.35 })
  );
  menuGlow.position.set(0.35, 1.85, -1.6);

  const archMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.72,
    metalness: 0.35,
    roughness: 0.28,
  });
  [-0.75, 0.75].forEach((ax) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.5 + ax - 0.72, 4.42, -4.0),
      new THREE.Vector3(-2.5 + ax - 0.48, 5.75, -4.0),
      new THREE.Vector3(-2.5 + ax, 6.18, -4.0),
      new THREE.Vector3(-2.5 + ax + 0.48, 5.75, -4.0),
      new THREE.Vector3(-2.5 + ax + 0.72, 4.42, -4.0),
    ]);
    patioGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.17, 10, false), archMat));
  });
  patioGroup.add(kiosk, kioskTrim, kioskRoof, winFrame, winGlass, counterLedge, kioskAwning, menuBoard, menuGlow);
  world.createCollider(RAPIER.ColliderDesc.cuboid(3.6, 2.2, 2.4).setTranslation(-16.5, 2.0, -18.0), groundBody);

  // Patio picnic table + stools + wood PBR + striped umbrella
  const woodPBR = createPBRTextureSet(renderer, 'wood', 2, 2, 128);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    normalMap: woodPBR.normalMap,
    aoMap: woodPBR.aoMap,
    roughness: 0.78,
  });
  const tableTop = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(3.4, 0.16, 1.8)), tableMat);
  tableTop.position.set(3.2, 0.85, 1.5);
  tableTop.castShadow = true;
  [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
    leg.position.set(3.2 + lx, 0.42, 1.5 + lz);
    patioGroup.add(leg);
  });
  [[-1.2, 1.35], [1.2, 1.35], [-1.2, -1.35], [1.2, -1.35]].forEach(([bx, bz]) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), tableMat);
    stool.position.set(3.2 + bx, 0.48, 1.5 + bz);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    sp.position.set(3.2 + bx, 0.24, 1.5 + bz);
    patioGroup.add(stool, sp);
  });
  patioGroup.add(tableTop);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
  );
  pole.position.set(3.2, 2.2, 1.5);
  const umb = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
  );
  umb.position.set(3.2, 3.65, 1.5);
  patioGroup.add(pole, umb);

  const mcBag = createMcChaosBag();
  mcBag.position.set(3.2, 0.94, 1.5);
  patioGroup.add(mcBag);

  const patioBloom = createBloomCan(renderer, true);
  patioBloom.scale.setScalar(1.1);
  patioBloom.position.set(2.45, 0.94, 1.65);
  patioGroup.add(patioBloom);

  scene.add(patioGroup);

  // Modeled Bloom Sparkling Energy gift pickup prop for Crispy's Objective 1!
  const giftProp = new THREE.Group();
  const giftBloom = createBloomCan(renderer, true);
  giftBloom.scale.setScalar(2.35);
  giftBloom.position.y = 0.08;
  const giftHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.05, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xf472b6 })
  );
  giftHalo.rotation.x = Math.PI / 2;
  giftHalo.position.y = 0.1;
  giftProp.add(giftBloom, giftHalo);
  giftProp.position.set(-10.5, 1.02, -12.5);
  scene.add(giftProp);

  // Zone 3: Detailed Basketball Court with key, 3-point arc, gooseneck pole, braced backboard & net
  const court = new THREE.Group();
  court.position.set(24, 0.08, 12);
  const courtFloor = new THREE.Mesh(
    ensureUv1(new THREE.BoxGeometry(16, 0.1, 24)),
    new THREE.MeshStandardMaterial({
      color: 0x3f6b8a,
      normalMap: sidewalkPBR.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.72,
    })
  );
  courtFloor.receiveShadow = true;
  court.add(courtFloor);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const courtLine = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.42, 32), lineMat);
  courtLine.rotation.x = -Math.PI / 2;
  courtLine.position.y = 0.06;
  const threePt = new THREE.Mesh(new THREE.RingGeometry(6.0, 6.2, 32, 1, 0, Math.PI), lineMat);
  threePt.rotation.x = -Math.PI / 2;
  threePt.position.set(0, 0.06, -9.8);
  const keyBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.02, 5.4), new THREE.MeshBasicMaterial({ color: 0x254762 }));
  keyBox.position.set(0, 0.058, -8.5);
  const centerLine = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.02, 0.18), lineMat);
  centerLine.position.y = 0.06;
  court.add(courtLine, threePt, keyBox, centerLine);
  // Gooseneck basketball hoop + diagonal brace + glass backboard frame + net cone
  const hoopMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.35 });
  const hoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -10.9),
    new THREE.Vector3(0, 3.6, -10.9),
    new THREE.Vector3(0, 4.15, -10.35),
    new THREE.Vector3(0, 4.0, -9.8),
  ]);
  const hoopPost = new THREE.Mesh(new THREE.TubeGeometry(hoopCurve, 18, 0.13, 10, false), hoopMetal);
  hoopPost.castShadow = true;
  const hoopBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), hoopMetal);
  hoopBrace.position.set(0, 3.5, -10.35);
  hoopBrace.rotation.x = 0.9;
  const backboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.55, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 })
  );
  backboard.position.set(0, 4.0, -9.8);
  const bbShooter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  bbShooter.position.set(0, 3.76, -9.79);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.045, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.45, roughness: 0.35 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.58, -9.32);
  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.22, 0.55, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, wireframe: true, transparent: true, opacity: 0.72 })
  );
  net.position.set(0, 3.28, -9.32);
  court.add(hoopPost, hoopBrace, backboard, bbShooter, rim, net);
  scene.add(court);

  // Zone 4: Parking Lot (West side)
  const lotPad = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(18, 0.08, 22)), roadMat);
  lotPad.position.set(-28, 0.03, 14);
  lotPad.receiveShadow = true;
  scene.add(lotPad);
  [
    [-31, 8, 0x3b82f6],
    [-25, 8, 0x10b981],
    [-31, 18, 0xf8fafc],
  ].forEach(([cx, cz, col]) => {
    const pc = createStylizedCar(col as number);
    pc.position.set(cx as number, 0.07, cz as number);
    scene.add(pc);
  });

  // Park Pond (South-West)
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x2ca6a4, roughness: 0.14, clearcoat: 1.0 })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-20, 0.05, 32);
  scene.add(pond);

  // Park Trees encircling the world (strictly on grass, clear of walkways & roads!)
  const treeCoords: [number, number, number][] = [
    [-22, -26, 1.25], [-34, -22, 1.4], [-38, -8, 1.15],
    [16, -28, 1.3], [32, -24, 1.2], [38, -8.5, 1.35],
    [36, 28, 1.4], [14, 34, 1.15], [-7.5, 36, 1.3],
    [-34, 34, 1.25], [-40, 18, 1.3], [22, 34, 1.2],
  ];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const t = createParkTree(sc, idx * 0.37);
    t.position.set(tx, 0, tz);
    scene.add(t);
  });

  // Framing suburban houses beyond the park boulevards so the neighborhood feels lived-in
  const houseSpecs: [number, number, number, number, number][] = [
    [-34, -64, 0, 0xf3e8d8, 0x4b5563],
    [-12, -64, 0, 0xdbeafe, 0x334155],
    [12, -64, 0, 0xfce7f3, 0x6b21a8],
    [34, -64, 0, 0xfef3c7, 0x78350f],
    [64, -32, -Math.PI / 2, 0xe2e8f0, 0x1e293b],
    [64, -8, -Math.PI / 2, 0xdcfce7, 0x166534],
    [64, 18, -Math.PI / 2, 0xffedd5, 0x7c2d12],
    [-64, -22, Math.PI / 2, 0xf1f5f9, 0x334155],
    [-64, 12, Math.PI / 2, 0xfde68a, 0x4b5563],
    [-18, 62, Math.PI, 0xe0e7ff, 0x312e81],
  ];
  houseSpecs.forEach(([hx, hz, ry, wallCol, roofCol]) => {
    const house = createSuburbanHouse(wallCol, roofCol);
    house.position.set(hx, 0, hz);
    house.rotation.y = ry;
    scene.add(house);
  });

  // Neighborhood playground on the south-east lawn
  const playground = createPlaygroundSet();
  playground.position.set(11, 0.05, 29);
  playground.rotation.y = -0.35;
  scene.add(playground);

  // Flowering park bushes planted strictly on GRASS lawns (never on concrete, patio, court, or parking lot!)
  const bushColors = [0xf472b6, 0xfbbf24, 0xc084fc, 0xfb7185];
  [
    [-16.8, -5.5], [16.8, -5.5], [-16.6, 5.6], [16.6, -2.0],
    [17, -11], [26.5, -18], [18, -19.5], [27, -10],
    [-23.5, -8.5], [-17.2, 22], [14.2, 26], [-5.8, 20],
    [5.8, 20], [-10.5, 27.5], [34.2, -5.5], [-34, -1.2],
  ].forEach(([bx, bz], i) => {
    const bush = createParkBush(i % 4 !== 3, bushColors[i % bushColors.length]);
    bush.position.set(bx, 0.05, bz);
    bush.scale.setScalar(0.85 + (i % 3) * 0.14);
    scene.add(bush);
  });

  [
    [-10.5, 2.5], [10.5, 2.5], [-5.2, -16], [5.2, -16],
  ].forEach(([px, pz], i) => {
    const planter = createStreetPlanter(bushColors[i % bushColors.length]);
    planter.position.set(px, 0.08, pz);
    scene.add(planter);
  });

  // Bistro café tables alongside McChaos patio & park trash bins
  [[-19.5, -9.2], [-9.2, -8.5]].forEach(([cx, cz], i) => {
    const cafe = createCafeTableSet(i === 0 ? 0xfef3c7 : 0xfce7f3);
    cafe.position.set(cx, 0.08, cz);
    cafe.rotation.y = i * 0.6;
    scene.add(cafe);
  });

  [[-11.8, 9.2], [11.8, 9.2], [-6.8, -12.5], [14.2, 5.2]].forEach(([tx, tz]) => {
    const bin = createTrashBin();
    bin.position.set(tx, 0.08, tz);
    scene.add(bin);
  });

  // Dynamic Physics Props pushed by Bazerk's Drone Wind Gust!
  interface WindProp {
    mesh: THREE.Mesh;
    body: ReturnType<typeof world.createRigidBody>;
    blasted: boolean;
  }
  const windProps: WindProp[] = [];
  const propSpecs: [number, number, 'ball' | 'cone' | 'box', number][] = [
    [22, 12, 'ball', 0xf97316],
    [10, 4, 'cone', 0xef4444],
    [8, 6, 'cone', 0xf59e0b],
    [-7, 8, 'box', 0x3b82f6],
    [3, 11, 'ball', 0x10b981],
    [-12, 3, 'box', 0xa855f7],
  ];
  propSpecs.forEach(([px, pz, kind, col]) => {
    const geo =
      kind === 'ball'
        ? new THREE.SphereGeometry(0.52, 14, 12)
        : kind === 'cone'
        ? new THREE.ConeGeometry(0.42, 1.05, 10)
        : new THREE.BoxGeometry(0.85, 0.85, 0.85);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }));
    mesh.castShadow = true;
    scene.add(mesh);

    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(px, 1.0, pz)
        .setLinearDamping(0.65)
        .setAngularDamping(0.75)
    );
    const collider =
      kind === 'ball'
        ? RAPIER.ColliderDesc.ball(0.52)
        : kind === 'cone'
        ? RAPIER.ColliderDesc.cylinder(0.5, 0.36)
        : RAPIER.ColliderDesc.cuboid(0.425, 0.425, 0.425);
    world.createCollider(collider.setRestitution(0.48), body);
    windProps.push({ mesh, body, blasted: false });
  });

  // Strolling background park NPCs
  const pedColors = [0xef4444, 0x14b8a6, 0x6366f1, 0xf97316, 0xec4899];
  const npcs = pedColors.map((col, i) => {
    const r = createCharacter('pedestrian', renderer, col);
    const ang = (i / pedColors.length) * Math.PI * 2;
    scene.add(r.root);
    return { rig: r, ang, rad: 14.5 + (i % 2) * 3.5, spd: (i % 2 === 0 ? 1 : -1) * 0.14 };
  });

  // 8 Hidden Collectible Caps across the neighborhood
  const capCoords: [number, number, number][] = [
    [-28, 1.2, 2], [-34, 1.2, 22], [-18, 1.2, 26], [2, 1.2, 28],
    [24, 1.2, 24], [30, 1.2, 2], [22, 1.4, -14], [-22, 1.2, -14],
  ];
  const caps = capCoords.map(([cx, cy, cz], i) => {
    const m = createCollectibleCap(i % 2 === 0 ? 0xf59e0b : 0x38bdf8);
    m.position.set(cx, cy, cz);
    scene.add(m);
    return { mesh: m, pos: new THREE.Vector3(cx, cy, cz), collected: false };
  });

  // Direct lock-on target beacon above Crispy during Drone Phase (rings removed!)
  const crispyTargetMarker = new THREE.Group();
  const cRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.95, 32),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  cRing.rotation.x = -Math.PI / 2;
  cRing.position.y = 0.12;
  const cArrowMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const cArrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.15, 4), cArrowMat);
  cArrowTip.rotation.x = Math.PI;
  cArrowTip.position.y = 3.2;
  const cArrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), cArrowMat);
  cArrowStem.position.y = 4.1;
  crispyTargetMarker.add(cRing, cArrowTip, cArrowStem);
  crispyTargetMarker.visible = false;
  scene.add(crispyTargetMarker);

  // Definitive Creator Cast (using overhauled accurate characterBuilder!)
  const kylee = createCharacter('kylee', renderer);
  kylee.root.position.set(0, 0.1, -1.2);
  scene.add(kylee.root);

  const crispy = createCharacter('crispy', renderer);
  scene.add(crispy.root);

  const bazerk = createCharacter('bazerk', renderer);
  bazerk.root.position.set(11.5, 0.1, 3.5);
  bazerk.root.rotation.y = -1.2;
  scene.add(bazerk.root);

  const joe = createCharacter('joe', renderer);
  joe.root.position.set(28, 0.1, 8);
  joe.root.visible = false;
  scene.add(joe.root);

  // Justin (lean, NOT overweight, fair skin) & JD (Black creator, emerald/black hoodie + chain) eating McDonald's!
  const justin = createCharacter('justin', renderer);
  justin.root.position.set(-12.2, 0.12, -13.6);
  justin.root.rotation.y = 0.65;
  scene.add(justin.root);

  const jd = createCharacter('jd', renderer);
  jd.root.position.set(-9.4, 0.12, -13.6);
  jd.root.rotation.y = -0.65;
  scene.add(jd.root);

  // Bazerk's Drone
  const drone = createDrone();
  drone.root.position.set(10.0, 3.8, 3.5);
  scene.add(drone.root);

  // Rapier dynamic body for Crispy's comical wind launch
  const crispyBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.1, 12)
  );
  world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.35), crispyBody);

  // Debris + green fart cloud + smoke pools
  const debris: { mesh: THREE.Mesh; vel: THREE.Vector3; rot: THREE.Vector3; life: number }[] = [];
  const spawnDebris = (pos: THREE.Vector3, count: number, color: number, size = 0.18) => {
    const geo = new THREE.BoxGeometry(size, size * 0.6, size);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.5 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      scene.add(m);
      debris.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 14, 3 + Math.random() * 9, (Math.random() - 0.5) * 14),
        rot: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 1.5 + Math.random() * 0.8,
      });
    }
  };

  const fartPuffs: THREE.Mesh[] = [];
  const fartMat = new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.52, depthWrite: false });
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), fartMat);
    m.visible = false;
    scene.add(m);
    fartPuffs.push(m);
  }

  // State
  let settings = { ...opts.settings };
  let phase: L2Phase = 'crispyWalk';
  let phaseTimer = 0;
  let totalTime = 0;
  let score = 0;
  let hasGift = false;
  let greetedFriends = false;
  let impressedKylee = false;
  let capsFound = 0;
  let propsBlasted = 0;
  let stepCooldown = 0;
  let windActive = 0;
  let completeReported = false;
  let dialogue: DialogueLine | null = null;
  let dialogueElapsed = 0;
  let dialogueDuration = 0;
  let dialogueOnDone: (() => void) | null = null;
  let sceneIntro: string | null = null;
  let sceneIntroTimer = 0;
  let blurAmount = 0;
  let fadeBlack = 0;
  let toast: string | null = null;
  let toastTimer = 0;
  let interactPrompt: string | null = null;
  const lookVecA = new THREE.Vector3();
  const lookVecB = new THREE.Vector3();

  const setSceneIntro = (label: string, dur = 3.2) => {
    sceneIntro = label;
    sceneIntroTimer = dur;
  };

  const setDialogue = (
    speaker: string,
    text: string,
    accentColor: string,
    isPunchline = false,
    onDone?: () => void
  ) => {
    dialogue = { speaker, text, accentColor };
    dialogueElapsed = 0;
    dialogueDuration = computeDialogueDuration(text, isPunchline);
    dialogueOnDone = onDone ?? null;
  };

  const clearDialogue = () => {
    dialogue = null;
    dialogueElapsed = 0;
    dialogueDuration = 0;
    dialogueOnDone = null;
  };

  const advanceDialogue = () => {
    if (!dialogue) return;
    const cb = dialogueOnDone;
    clearDialogue();
    if (cb) cb();
  };

  // Player Crispy state
  const crispyPos = new THREE.Vector3(0, 0.1, 14);
  let crispyVelY = 0;
  let crispyYaw = Math.PI;
  let camYaw = 0;
  let camPitch = 0.28;

  // Playable Drone state
  const dronePos = new THREE.Vector3(10, 4.5, 4);
  const droneVel = new THREE.Vector3();
  let droneYaw = Math.PI * 0.5;

  // Input
  const keys = new Set<string>();
  let pointerDown = false;
  let lastPx = 0;
  let lastPy = 0;
  let mouseDeltaX = 0;
  let mouseDeltaY = 0;

  const onKeyDown = (e: KeyboardEvent) => {
    keys.add(e.code);
    if (e.code === 'Enter' && dialogue) {
      e.preventDefault();
      advanceDialogue();
      return;
    }
    if (e.code === 'Space' && dialogue && phase.startsWith('cine')) {
      e.preventDefault();
      advanceDialogue();
      return;
    }
    if (e.code === 'KeyE' && phase === 'crispyWalk') {
      tryInteract();
    } else if (e.code === 'Space' && phase === 'crispyWalk' && crispyPos.y <= 0.12) {
      crispyVelY = 7.2;
      soundEngine.playSfx('jump', 1.0, 0.5);
    } else if (e.code === 'KeyF' && phase === 'dronePlay') {
      triggerDroneGust();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const onPointerDown = (e: PointerEvent) => {
    pointerDown = true;
    lastPx = e.clientX;
    lastPy = e.clientY;
    if (phase === 'dronePlay') triggerDroneGust();
  };
  const onPointerUp = () => {
    pointerDown = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (document.pointerLockElement === renderer.domElement) {
      mouseDeltaX += e.movementX * 0.004 * settings.mouseSensitivity;
      mouseDeltaY += e.movementY * 0.003 * settings.mouseSensitivity;
    } else if (pointerDown) {
      mouseDeltaX += (e.clientX - lastPx) * 0.005 * settings.mouseSensitivity;
      mouseDeltaY += (e.clientY - lastPy) * 0.0035 * settings.mouseSensitivity;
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
    toast = msg;
    toastTimer = 2.6;
  };

  const triggerDroneGust = () => {
    windActive = 1.0;
    soundEngine.playSfx('windGust', 1.0, 0.65);
    cine.addShake(0.35);
    const fwd = new THREE.Vector3(-Math.sin(droneYaw), -0.15, -Math.cos(droneYaw));
    windProps.forEach((wp) => {
      const tp = wp.body.translation();
      const d = Math.hypot(tp.x - dronePos.x, tp.y - dronePos.y, tp.z - dronePos.z);
      if (d < 10.5) {
        wp.body.applyImpulse({ x: fwd.x * 16, y: 8.5, z: fwd.z * 16 }, true);
        if (!wp.blasted) {
          wp.blasted = true;
          propsBlasted++;
          score += 200;
          soundEngine.playSfx('collect', 1.15, 0.55);
          showToast(`PROP BLASTED! (${propsBlasted}/4)`);
        }
      }
    });
  };

  const tryInteract = () => {
    // 1) Talk to Justin & JD at McChaos patio — they give you the Bloom!
    const friendsPos = new THREE.Vector3(-10.8, 0.1, -13.6);
    if ((!greetedFriends || !hasGift) && (crispyPos.distanceTo(friendsPos) < 5.4 || crispyPos.distanceTo(giftProp.position) < 4.5)) {
      greetedFriends = true;
      hasGift = true;
      giftProp.visible = false;
      score += 400;
      soundEngine.playSfx('impressChime');
      setDialogue(
        'JUSTIN & JD',
        'You got this bro. Here take this Bloom. She loves these.',
        '#10b981',
        true
      );
      showToast('RECEIVED BLOOM FROM JUSTIN & JD! +400');
      return;
    }
    // 2) Cannot talk to Kylee until you have the Bloom!
    if (!impressedKylee && crispyPos.distanceTo(kylee.root.position) < 4.8) {
      if (!hasGift) {
        soundEngine.playSfx('uiClick', 0.8, 0.5);
        showToast('Get the Bloom from Justin & JD first!');
        return;
      }
      impressedKylee = true;
      score += 450;
      soundEngine.playSfx('impressChime');
      kylee.setExpression('happy');
      crispy.setExpression('happy');
      crispy.root.lookAt(kylee.root.position.x, crispyPos.y, kylee.root.position.z);
      kylee.root.lookAt(crispyPos.x, kylee.root.position.y, crispyPos.z);

      const startBazerkInterrupt = () => {
        if (phase !== 'crispyWalk') return;
        bazerk.setExpression('happy');
        kylee.setExpression('awkward');
        crispy.setExpression('awkward');
        soundEngine.playSfx('talkBlip', 0.9);
        showToast('BAZERK: LOCKING DRONE ONTO CRISPY!');
        setDialogue(
          'BAZERK',
          "Sorry bro, I'm not losing this challenge.",
          '#38bdf8',
          true,
          () => {
            if (phase === 'crispyWalk') startDronePhase();
          }
        );
      };

      const crispyReaction = () => {
        if (phase !== 'crispyWalk') return;
        crispy.setExpression('happy');
        soundEngine.playSfx('talkBlip', 1.02);
        setDialogue(
          'CRISPY',
          hasGift
            ? 'Okay good, you almost had me dropping the Bloom for a second.'
            : 'Okay good, you really got me for a second there.',
          '#fbbf24',
          false,
          startBazerkInterrupt
        );
      };

      const kyleeJokin = () => {
        if (phase !== 'crispyWalk') return;
        kylee.setExpression('happy');
        soundEngine.playSfx('talkBlip', 1.32);
        setDialogue(
          'KYLEE',
          "I'm jokin', I'm jokin'!",
          '#f472b6',
          true,
          crispyReaction
        );
      };

      const kyleeBoldClaim = () => {
        if (phase !== 'crispyWalk') return;
        kylee.setExpression('awkward');
        soundEngine.playSfx('talkBlip', 1.24);
        setDialogue(
          'KYLEE',
          'Mmm, bold claim.',
          '#f472b6',
          false,
          kyleeJokin
        );
      };

      const crispyBrag = () => {
        if (phase !== 'crispyWalk') return;
        crispy.setExpression('happy');
        soundEngine.playSfx('talkBlip', 1.0);
        setDialogue(
          'CRISPY',
          "Obviously I know what I'm doing. I'm basically the main character of being smooth.",
          '#fbbf24',
          false,
          kyleeBoldClaim
        );
      };

      const kyleeReply = () => {
        if (phase !== 'crispyWalk') return;
        kylee.setExpression(hasGift ? 'happy' : 'awkward');
        soundEngine.playSfx('talkBlip', 1.28);
        setDialogue(
          'KYLEE',
          hasGift
            ? 'Wait... is that a Bloom Sparkling Energy for me? You actually remembered my favorite!'
            : 'Wait, no Bloom? Bold of you to show up empty-handed.',
          '#f472b6',
          false,
          crispyBrag
        );
      };

      soundEngine.playSfx('talkBlip', 1.0);
      setDialogue(
        'CRISPY',
        "Okay don't freak out, I dodged like three pigeons just to get over here.",
        '#fbbf24',
        false,
        kyleeReply
      );
    }
  };

  const startDronePhase = () => {
    phase = 'dronePlay';
    phaseTimer = 0;
    clearDialogue();
    setSceneIntro("CONTROLLING: BAZERK'S DRONE", 3.2);
    dronePos.set(11.5, 5.2, 8.5);
    droneVel.set(0, 0, 0);
    droneYaw = Math.atan2(dronePos.x - crispy.root.position.x, dronePos.z - crispy.root.position.z);
    crispyTargetMarker.visible = true;
    soundEngine.playSfx('droneHum');
    showToast('FLY THE DRONE STRAIGHT AT CRISPY!');
  };

  const enterJoeRun = () => {
    if (phase !== 'cineGust') return;
    phase = 'cineJoeRun';
    phaseTimer = 0;
    joe.root.visible = true;
    joe.root.position.set(15.5, 0.1, 1.5);
    joe.setExpression('intense');
    joeSpot.intensity = 3.2;
    setDialogue('JOE', 'NOT ON MY WATCH.', '#e2e8f0', false);
    soundEngine.playSfx('dramaticBoom', 0.95, 0.9);
  };

  const enterDialogue2 = () => {
    if (phase !== 'cineDialogue1') return;
    phase = 'cineDialogue2';
    phaseTimer = 0;
    kylee.setExpression('awkward');
    soundEngine.playSfx('talkBlip', 1.25);
    setDialogue('KYLEE', 'Yes yes I am.', '#fb7185', true, () => enterCutaway());
  };

  const enterCutaway = () => {
    if (phase !== 'cineDialogue2') return;
    phase = 'cineCutawayFood';
    phaseTimer = 0;
    soundEngine.playSfx('talkBlip', 0.95);
    setDialogue('JUSTIN & JD', 'Yo what?', '#10b981', true, () => enterFart());
  };

  const enterFart = () => {
    if (phase !== 'cineCutawayFood') return;
    phase = 'cineFart';
    phaseTimer = 0;
    clearDialogue();
    soundEngine.playSfx('fart');
    cine.addShake(1.6);
    fartPuffs.forEach((p, i) => {
      p.visible = true;
      p.position.set(joe.root.position.x, 1.0, joe.root.position.z + 0.4);
      p.scale.setScalar(0.3 + (i % 3) * 0.25);
    });
  };

  const startCinematic = () => {
    phase = 'cineGust';
    phaseTimer = 0;
    setSceneIntro('BAZERK DIVE-BOMBS CRISPY!', 3.0);
    crispyTargetMarker.visible = false;
    crispy.root.position.set(0, 0.1, 2.2);
    crispy.root.rotation.y = Math.PI;
    crispyBody.setTranslation({ x: 0, y: 1.0, z: 2.2 }, true);
    bazerk.setExpression('happy');
    bazerk.root.lookAt(crispy.root.position.x, 0.1, crispy.root.position.z);
    drone.root.position.set(2.4, 3.6, 5.2);
    setDialogue('BAZERK', 'Full power!! Aimed STRAIGHT at Crispy!! Content baby!!', '#38bdf8', false, () => enterJoeRun());
    soundEngine.playSfx('windGust');
    windActive = 1.0;
    cine.addShake(1.1);
  };

  const resetLevel = () => {
    phase = 'crispyWalk';
    phaseTimer = 0;
    totalTime = 0;
    score = 0;
    hasGift = false;
    greetedFriends = false;
    impressedKylee = false;
    capsFound = 0;
    propsBlasted = 0;
    windActive = 0;
    completeReported = false;
    clearDialogue();
    setSceneIntro('CONTROLLING: CRISPY CONCORDS', 3.2);
    blurAmount = 0;
    fadeBlack = 0;
    crispyPos.set(0, 0.1, 14);
    crispyVelY = 0;
    crispyYaw = Math.PI;
    camYaw = 0;
    giftProp.visible = true;
    kylee.root.position.set(0, 0.1, -1.2);
    kylee.root.rotation.y = 0;
    kylee.setExpression('happy');
    kylee.setLookTarget(null);
    crispy.setExpression('happy');
    crispy.setLookTarget(null);
    joe.root.visible = false;
    joe.root.position.set(24, 0.1, 6);
    joe.setLookTarget(null);
    justin.setLookTarget(null);
    jd.setLookTarget(null);
    bazerk.setLookTarget(null);
    joeSpot.intensity = 0;
    drone.root.visible = true;
    drone.root.position.set(10, 3.8, 3.5);
    fartPuffs.forEach((p) => (p.visible = false));
    caps.forEach((c) => {
      c.collected = false;
      c.mesh.visible = true;
    });
    crispyTargetMarker.visible = false;
    windProps.forEach((wp, i) => {
      wp.blasted = false;
      wp.body.setTranslation({ x: propSpecs[i][0], y: 1.0, z: propSpecs[i][1] }, true);
      wp.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    });
    soundEngine.setAmbience('park');
    soundEngine.setMuffled(0);
    cine.snap(new THREE.Vector3(0, 5.2, 22), new THREE.Vector3(0, 1.5, 10), 50, 0);
  };

  resetLevel();

  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  let lastHum = 0;

  return {
    update: (dt: number, elapsed: number) => {
      world.step();
      phaseTimer += dt;
      if (phase === 'crispyWalk' || phase === 'dronePlay') totalTime += dt;
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) toast = null;
      }
      if (sceneIntroTimer > 0) {
        sceneIntroTimer -= dt;
        if (sceneIntroTimer <= 0) sceneIntro = null;
      }
      if (dialogue) {
        dialogueElapsed += dt;
        if (dialogueElapsed >= dialogueDuration) {
          advanceDialogue();
        }
      }
      if (windActive > 0) windActive = Math.max(0, windActive - dt * 1.4);

      // Update dynamic physics props
      windProps.forEach((wp) => {
        const t = wp.body.translation();
        const r = wp.body.rotation();
        wp.mesh.position.set(t.x, t.y, t.z);
        wp.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      });

      // Update moving boulevard cars & strolling NPCs
      roadCars.forEach((c) => {
        if (c.axis === 'x') {
          c.mesh.position.x += c.dir * c.speed * dt;
          if (c.mesh.position.x > 58) c.mesh.position.x = -58;
          if (c.mesh.position.x < -58) c.mesh.position.x = 58;
        } else {
          c.mesh.position.z += c.dir * c.speed * dt;
          if (c.mesh.position.z > 58) c.mesh.position.z = -58;
          if (c.mesh.position.z < -58) c.mesh.position.z = 58;
        }
      });

      npcs.forEach((n, idx) => {
        n.ang += n.spd * dt;
        n.rig.root.position.set(Math.cos(n.ang) * n.rad, 0.08, Math.sin(n.ang) * n.rad);
        n.rig.root.rotation.y = -n.ang + (n.spd > 0 ? 0 : Math.PI);
        n.rig.animate(elapsed + idx, 'walk', 0.85);
      });

      // Update debris
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.life -= dt;
        d.vel.y -= 18 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.rot.x * dt;
        d.mesh.rotation.y += d.rot.y * dt;
        if (d.mesh.position.y < 0.1) {
          d.mesh.position.y = 0.1;
          d.vel.y *= -0.3;
          d.vel.x *= 0.6;
          d.vel.z *= 0.6;
        }
        if (d.life <= 0) {
          scene.remove(d.mesh);
          debris.splice(i, 1);
        }
      }

      // Spin collectibles
      caps.forEach((c, idx) => {
        if (!c.collected) {
          c.mesh.rotation.y = elapsed * 2.0 + idx;
          c.mesh.position.y = c.pos.y + Math.sin(elapsed * 2.5 + idx) * 0.25;
        }
      });
      if (giftProp.visible) giftProp.rotation.y = elapsed * 1.4;

      // Always keep Justin & JD visibly munching McDonald's in background
      justin.animate(elapsed, 'eat', 0.9);
      jd.animate(elapsed + 0.7, 'eat', 0.85);
      if (phase === 'cineGust') {
        bazerk.animate(elapsed, 'impress', 1.25);
        lookVecB.set(crispy.root.position.x, crispy.root.position.y + 1.5, crispy.root.position.z);
        bazerk.setLookTarget(lookVecB);
      } else if (dialogue?.speaker === 'BAZERK') {
        bazerk.animate(elapsed, 'talk', 1.15);
        lookVecB.set(crispy.root.position.x, crispy.root.position.y + 1.5, crispy.root.position.z);
        bazerk.setLookTarget(lookVecB);
      } else {
        bazerk.animate(elapsed, 'idle', 0.9);
      }
      interactPrompt = null;

      if (phase === 'crispyWalk') {
        camYaw -= mouseDeltaX;
        camPitch = THREE.MathUtils.clamp(camPitch + mouseDeltaY, 0.12, 0.85);
        mouseDeltaX *= 0.25;
        mouseDeltaY *= 0.25;

        const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
        const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
        const move = new THREE.Vector3();
        if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(forward);
        if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(forward);
        if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
        if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);

        const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const speed = sprinting ? 11.5 : 7.0;
        const moving = move.lengthSq() > 0.01;
        if (moving) {
          move.normalize();
          crispyPos.addScaledVector(move, speed * dt);
          crispyYaw = Math.atan2(move.x, move.z);
          stepCooldown -= dt;
          if (stepCooldown <= 0 && crispyPos.y <= 0.12) {
            soundEngine.playSfx('footstep', 0.95 + Math.random() * 0.15, 0.45);
            stepCooldown = sprinting ? 0.26 : 0.4;
          }
        }

        // Jump physics
        crispyVelY -= 19.5 * dt;
        crispyPos.y += crispyVelY * dt;
        if (crispyPos.y < 0.1) {
          crispyPos.y = 0.1;
          crispyVelY = 0;
        }

        // Simple boundary & fountain collision
        crispyPos.x = THREE.MathUtils.clamp(crispyPos.x, -38, 38);
        crispyPos.z = THREE.MathUtils.clamp(crispyPos.z, -38, 38);
        const fdx = crispyPos.x;
        const fdz = crispyPos.z + 6.5;
        const fDist = Math.hypot(fdx, fdz);
        if (fDist < 4.1) {
          crispyPos.x = (fdx / fDist) * 4.1;
          crispyPos.z = -6.5 + (fdz / fDist) * 4.1;
        }

        crispy.root.position.copy(crispyPos);
        crispy.root.rotation.y = crispyYaw;
        const activeCrispyTalk = dialogue?.speaker === 'CRISPY';
        const activeKyleeTalk = dialogue?.speaker === 'KYLEE';
        crispy.animate(
          elapsed,
          crispyPos.y > 0.2 ? 'jump' : moving ? (sprinting ? 'run' : 'walk') : activeCrispyTalk ? 'talk' : 'idle',
          sprinting ? 1.1 : 1.0
        );
        if (crispyPos.distanceTo(kylee.root.position) < 7.5) {
          lookVecA.set(crispyPos.x, crispyPos.y + 1.55, crispyPos.z);
          kylee.setLookTarget(lookVecA);
        } else {
          kylee.setLookTarget(null);
        }
        kylee.animate(elapsed, activeKyleeTalk ? 'talk' : impressedKylee ? 'idle' : 'wave', 0.9);
        drone.root.position.set(10, 4.0 + Math.sin(elapsed * 2.5) * 0.3, 3.5);
        drone.animate(elapsed, 0.2);

        // Collect hidden caps
        caps.forEach((c) => {
          if (!c.collected && crispyPos.distanceTo(c.pos) < 2.2) {
            c.collected = true;
            c.mesh.visible = false;
            capsFound++;
            score += 150;
            soundEngine.playSfx('collect', 1.0 + capsFound * 0.04, 0.7);
          }
        });

        // Interactive prompts
        if ((!greetedFriends || !hasGift) && (crispyPos.distanceTo(new THREE.Vector3(-10.8, 0.1, -13.6)) < 5.4 || crispyPos.distanceTo(giftProp.position) < 4.5)) {
          interactPrompt = 'Talk to Justin & JD (Get Bloom)';
        } else if (crispyPos.distanceTo(kylee.root.position) < 4.8) {
          interactPrompt = hasGift ? 'Impress Kylee with Bloom' : 'Get the Bloom from Justin & JD first';
        }

        // Third-person camera follow
        const camDist = 8.4;
        tmpPos.set(
          crispyPos.x + Math.sin(camYaw) * camDist * Math.cos(camPitch),
          crispyPos.y + 1.8 + Math.sin(camPitch) * camDist,
          crispyPos.z + Math.cos(camYaw) * camDist * Math.cos(camPitch)
        );
        tmpLook.set(crispyPos.x, crispyPos.y + 1.5, crispyPos.z);
        cine.follow({ position: tmpPos, lookAt: tmpLook, fov: sprinting && moving ? 56 : 50, damp: 7.5 }, dt);
      } else if (phase === 'dronePlay') {
        droneYaw -= mouseDeltaX;
        mouseDeltaX *= 0.25;
        mouseDeltaY *= 0.25;

        const fwd = new THREE.Vector3(-Math.sin(droneYaw), 0, -Math.cos(droneYaw));
        const right = new THREE.Vector3(Math.cos(droneYaw), 0, -Math.sin(droneYaw));
        const move = new THREE.Vector3();
        if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd);
        if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd);
        if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
        if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
        const ascend = (keys.has('Space') ? 1 : 0) - (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0);

        droneVel.x = THREE.MathUtils.damp(droneVel.x, move.x * 16, 4.8, dt);
        droneVel.z = THREE.MathUtils.damp(droneVel.z, move.z * 16, 4.8, dt);
        droneVel.y = THREE.MathUtils.damp(droneVel.y, ascend * 10, 4.8, dt);
        dronePos.addScaledVector(droneVel, dt);
        dronePos.x = THREE.MathUtils.clamp(dronePos.x, -38, 38);
        dronePos.z = THREE.MathUtils.clamp(dronePos.z, -38, 38);
        dronePos.y = THREE.MathUtils.clamp(dronePos.y, 1.8, 22);

        drone.root.position.copy(dronePos);
        drone.root.rotation.set(
          THREE.MathUtils.clamp(-move.z * 0.25, -0.35, 0.35),
          droneYaw,
          THREE.MathUtils.clamp(-move.x * 0.25, -0.35, 0.35)
        );
        drone.animate(elapsed, windActive * 0.9 + 0.22);
        if (elapsed - lastHum > 0.32) {
          soundEngine.playSfx('droneHum', 1.0 + windActive * 0.25, 0.22);
          lastHum = elapsed;
        }

        // Pulsing lock-on marker directly over Crispy — fly the drone straight at him!
        crispyTargetMarker.visible = true;
        crispyTargetMarker.position.set(crispy.root.position.x, 0, crispy.root.position.z);
        crispyTargetMarker.children[0].scale.setScalar(1 + Math.sin(elapsed * 5.2) * 0.14);
        crispyTargetMarker.children[1].position.y = 3.15 + Math.sin(elapsed * 4.8) * 0.35;
        crispyTargetMarker.children[2].position.y = 4.05 + Math.sin(elapsed * 4.8) * 0.35;

        if (dronePos.distanceTo(crispy.root.position) < 4.8) {
          startCinematic();
        }

        crispy.animate(elapsed, 'impress', 0.85);
        kylee.animate(elapsed, 'idle', 0.9);
        tmpPos.set(dronePos.x - fwd.x * 9.5, dronePos.y + 3.2, dronePos.z - fwd.z * 9.5);
        tmpLook.set(dronePos.x + fwd.x * 5, dronePos.y - 0.3, dronePos.z + fwd.z * 5);
        cine.follow({ position: tmpPos, lookAt: tmpLook, fov: 56, damp: 6.2 }, dt);
      } else if (phase === 'cineGust') {
        // Drone dive-bombs Crispy, then stays hovering right beside Kylee so Joe breaks it there!
        const hoverNearKylee = new THREE.Vector3(kylee.root.position.x + 1.35, 2.0, kylee.root.position.z + 0.3);
        const attackPos = phaseTimer < 0.7
          ? new THREE.Vector3(crispy.root.position.x, 2.2, crispy.root.position.z + 1.6)
          : hoverNearKylee;
        drone.root.position.lerp(attackPos, dt * 4.8);
        if (phaseTimer < 0.7) {
          drone.root.lookAt(crispy.root.position.x, crispy.root.position.y + 1.2, crispy.root.position.z);
        } else {
          drone.root.lookAt(kylee.root.position.x, 1.5, kylee.root.position.z);
        }
        drone.animate(elapsed, phaseTimer < 0.9 ? 1.0 : 0.45);
        windActive = phaseTimer < 1.1 ? 1.0 : 0.25;

        // Launch Crispy backward & tumbling once the drone blasts right into him!
        const hitT = Math.max(0, Math.min(1, (phaseTimer - 0.35) / 1.95));
        crispy.root.position.set(hitT * 2.5, 0.1 + Math.sin(hitT * Math.PI) * 8.2, 2.2 - hitT * 14.5);
        crispy.animate(elapsed * 1.6, hitT < 0.01 ? 'shock' : hitT < 0.98 ? 'flying' : 'land', 1.25);
        crispy.setExpression('shock');
        kylee.setExpression('shock');
        lookVecA.set(crispy.root.position.x, crispy.root.position.y + 1.4, crispy.root.position.z);
        kylee.setLookTarget(lookVecA);
        kylee.animate(elapsed, 'shock', 1.0);
        cine.follow(
          {
            position: tmpPos.set(-7.8, 3.6, 8.8),
            lookAt: tmpLook.set(crispy.root.position.x * 0.45, 2.2, crispy.root.position.z * 0.35),
            fov: THREE.MathUtils.lerp(54, 42, Math.min(1, phaseTimer / 1.8)),
            damp: 4.8,
            roll: -0.04,
          },
          dt
        );
        if (phaseTimer > 2.35 && !dialogue) {
          enterJoeRun();
        }
      } else if (phase === 'cineJoeRun') {
        const t = Math.min(1, phaseTimer / 1.35);
        const targetJoeX = kylee.root.position.x + 2.8;
        const targetJoeZ = kylee.root.position.z + 3.4;
        joe.root.position.set(
          THREE.MathUtils.lerp(15.5, targetJoeX, t),
          0.1 + Math.sin(t * Math.PI) * 0.25,
          THREE.MathUtils.lerp(1.5, targetJoeZ, t)
        );
        joe.root.rotation.y = Math.atan2(targetJoeX - 15.5, targetJoeZ - 1.5);
        joe.animate(elapsed, 'run', 1.3);
        joeSpot.target.position.copy(joe.root.position);
        joeSpot.target.updateMatrixWorld();
        drone.root.position.lerp(
          new THREE.Vector3(kylee.root.position.x + 2.0, 2.0, kylee.root.position.z + 2.4),
          dt * 6
        );
        drone.animate(elapsed, 0.4);
        cine.frameSubject(joe.root.position, -1.2, { right: -3.2, up: 1.4, forward: 6.0 }, 1.25, dt, {
          fov: 46,
          damp: 5.8,
          roll: 0.03,
        });
        if (phaseTimer > 1.4) {
          phase = 'cineSmash';
          phaseTimer = 0;
          soundEngine.playSfx('droneBreak');
          soundEngine.playSfx('dramaticBoom', 0.85, 0.75);
          spawnDebris(drone.root.position.clone(), 34, 0x334155, 0.24);
          spawnDebris(drone.root.position.clone(), 16, 0x38bdf8, 0.16);
          drone.root.visible = false;
          cine.addShake(1.7);
        }
      } else if (phase === 'cineSmash') {
        const yawToKylee = Math.atan2(
          kylee.root.position.x - joe.root.position.x,
          kylee.root.position.z - joe.root.position.z
        );
        joe.root.rotation.y = yawToKylee;
        joe.animate(elapsed, 'attack', 1.25);
        cine.frameSubject(joe.root.position, yawToKylee, { right: 2.8, up: 1.35, forward: 5.2 }, 1.35, dt, {
          fov: 42,
          damp: 6.8,
          roll: -0.04,
        });
        if (phaseTimer > 1.75) {
          phase = 'cineZoomJoe';
          phaseTimer = 0;
          clearDialogue();
          soundEngine.playSfx('dramaticBoom', 1.1, 0.85);
        }
      } else if (phase === 'cineZoomJoe') {
        const yawToKylee = Math.atan2(
          kylee.root.position.x - joe.root.position.x,
          kylee.root.position.z - joe.root.position.z
        );
        joe.root.rotation.y = yawToKylee;
        joeBeam.visible = true;
        joeBeam.position.set(joe.root.position.x, 8.0, joe.root.position.z);
        lookVecA.set(kylee.root.position.x, 1.56, kylee.root.position.z);
        lookVecB.set(joe.root.position.x, 1.62, joe.root.position.z);
        joe.setLookTarget(lookVecA);
        kylee.setLookTarget(lookVecB);
        joe.animate(elapsed, 'idle', 0.6);
        kylee.animate(elapsed, 'shock', 0.6);
        // Unobstructed dolly push-in clearly framing Joe staring straight at Kylee
        const jFwd = new THREE.Vector3(
          kylee.root.position.x - joe.root.position.x,
          0,
          kylee.root.position.z - joe.root.position.z
        ).normalize();
        const jRight = new THREE.Vector3(-jFwd.z, 0, jFwd.x);
        tmpPos
          .copy(joe.root.position)
          .addScaledVector(jFwd, 2.85)
          .addScaledVector(jRight, 0.58);
        tmpPos.y = joe.root.position.y + 1.56;
        tmpLook.set(joe.root.position.x, joe.root.position.y + 1.58, joe.root.position.z);
        cine.follow({ position: tmpPos, lookAt: tmpLook, fov: 38, damp: 6.2, roll: -0.03 }, dt);
        if (phaseTimer > 1.75) {
          phase = 'cineDialogue1';
          phaseTimer = 0;
          setDialogue('JOE', 'Are you into fart stuff?', '#e2e8f0', true, () => enterDialogue2());
          soundEngine.playSfx('talkBlip');
        }
      } else if (phase === 'cineDialogue1') {
        const yawToKylee = Math.atan2(
          kylee.root.position.x - joe.root.position.x,
          kylee.root.position.z - joe.root.position.z
        );
        joe.root.rotation.y = yawToKylee;
        joeBeam.visible = true;
        joeBeam.position.set(joe.root.position.x, 8.0, joe.root.position.z);
        lookVecA.set(kylee.root.position.x, 1.56, kylee.root.position.z);
        lookVecB.set(joe.root.position.x, 1.62, joe.root.position.z);
        joe.setLookTarget(lookVecA);
        kylee.setLookTarget(lookVecB);
        joe.animate(elapsed, 'talk', 1.0);
        kylee.animate(elapsed, 'shock', 0.5);
        // Clear unobstructed front-on close-up centered on Joe's face staring at Kylee
        const jFwd = new THREE.Vector3(
          kylee.root.position.x - joe.root.position.x,
          0,
          kylee.root.position.z - joe.root.position.z
        ).normalize();
        const jRight = new THREE.Vector3(-jFwd.z, 0, jFwd.x);
        tmpPos
          .copy(joe.root.position)
          .addScaledVector(jFwd, 2.45)
          .addScaledVector(jRight, 0.42);
        tmpPos.y = joe.root.position.y + 1.6;
        tmpLook.set(joe.root.position.x, joe.root.position.y + 1.58, joe.root.position.z);
        cine.follow({ position: tmpPos, lookAt: tmpLook, fov: 34, damp: 6.8 }, dt);
      } else if (phase === 'cineDialogue2') {
        joeBeam.visible = false;
        const yawToJoe = Math.atan2(
          joe.root.position.x - kylee.root.position.x,
          joe.root.position.z - kylee.root.position.z
        );
        kylee.root.rotation.y = yawToJoe;
        lookVecA.set(kylee.root.position.x, 1.56, kylee.root.position.z);
        lookVecB.set(joe.root.position.x, 1.62, joe.root.position.z);
        joe.setLookTarget(lookVecA);
        kylee.setLookTarget(lookVecB);
        kylee.animate(elapsed, 'talk', 1.0);
        // Clear unobstructed reverse close-up on Kylee!
        const kFwd = new THREE.Vector3(
          joe.root.position.x - kylee.root.position.x,
          0,
          joe.root.position.z - kylee.root.position.z
        ).normalize();
        const kRight = new THREE.Vector3(-kFwd.z, 0, kFwd.x);
        tmpPos
          .copy(kylee.root.position)
          .addScaledVector(kFwd, 2.55)
          .addScaledVector(kRight, -0.45);
        tmpPos.y = kylee.root.position.y + 1.56;
        tmpLook.set(kylee.root.position.x, kylee.root.position.y + 1.54, kylee.root.position.z);
        cine.follow({ position: tmpPos, lookAt: tmpLook, fov: 36, damp: 7.0, roll: 0.03 }, dt);
      } else if (phase === 'cineCutawayFood') {
        // Cutaway clearly showing Justin (lean, fair) & JD (Black, emerald hoodie) eating McDonald's!
        lookVecA.set(jd.root.position.x, 1.55, jd.root.position.z);
        lookVecB.set(justin.root.position.x, 1.55, justin.root.position.z);
        justin.setLookTarget(lookVecA);
        jd.setLookTarget(lookVecB);
        cine.follow(
          {
            position: tmpPos.set(-10.8, 2.2, -8.4),
            lookAt: tmpLook.set(-10.8, 1.35, -13.6),
            fov: 38,
            damp: 6.0,
          },
          dt
        );
      } else if (phase === 'cineFart') {
        // Dramatic cloud expansion + screen blur + audio muffle + fade to black
        const t = phaseTimer;
        fartPuffs.forEach((p, i) => {
          const ang = (i / fartPuffs.length) * Math.PI * 2;
          const dist = t * (2.6 + (i % 4) * 0.9);
          p.position.set(
            joe.root.position.x + Math.cos(ang) * dist,
            0.9 + Math.sin(t * 2 + i) * 0.5 + t * 0.6,
            joe.root.position.z + Math.sin(ang) * dist
          );
          p.scale.setScalar(0.5 + t * 2.1);
        });
        blurAmount = THREE.MathUtils.clamp((t - 0.35) / 2.2, 0, 1);
        fadeBlack = THREE.MathUtils.clamp((t - 1.4) / 1.8, 0, 1);
        soundEngine.setMuffled(blurAmount);
        cine.frameSubject(joe.root.position, Math.PI, { right: -1.8, up: 1.5, forward: -5.2 }, 1.2, dt, {
          fov: 52 + t * 6,
          damp: 4.0,
          roll: Math.sin(t * 5) * 0.08,
        });
        if (phaseTimer > 3.6) {
          phase = 'complete';
          if (!completeReported) {
            completeReported = true;
            score += 600;
            opts.onComplete({
              score,
              completionTime: totalTime,
              collectiblesFound: capsFound,
              collectiblesTotal: TOTAL_CAPS,
            });
          }
        }
      }

      postFx.render(elapsed);

      const isCine = phase.startsWith('cine');
      const droneDist = phase === 'dronePlay' ? dronePos.distanceTo(crispy.root.position) : null;
      const objDone = (hasGift ? 1 : 0) + (greetedFriends ? 1 : 0) + (impressedKylee ? 1 : 0) + (isCine || phase === 'complete' ? 1 : 0);

      opts.onHud({
        phase,
        phaseLabel:
          phase === 'crispyWalk'
            ? 'Playable: Crispy Concords'
            : phase === 'dronePlay'
            ? 'Playable: Bazerk’s Drone'
            : phase === 'complete'
            ? 'Chapter Event Complete'
            : 'Family Friendly',
        objective:
          phase === 'crispyWalk'
            ? !hasGift
              ? 'Talk to Justin & JD at McChaos patio to get Kylee’s Bloom!'
              : 'Head to Kylee in the plaza with her Bloom and press E!'
            : phase === 'dronePlay'
            ? 'Fly Bazerk’s drone straight at Crispy!'
            : '',
        objectives:
          phase === 'crispyWalk'
            ? [
                { id: 'friends', label: 'Get Bloom from Justin & JD', done: hasGift },
                { id: 'kylee', label: 'Impress Kylee (Needs Bloom)', done: impressedKylee },
              ]
            : phase === 'dronePlay'
            ? [
                { id: 'target', label: 'Fly Straight at Crispy', done: false, progress: `${(droneDist ?? 0).toFixed(1)}m` },
                { id: 'props', label: 'Optional: Blast Park Props (Click/F)', done: propsBlasted >= 2, progress: `${propsBlasted}/2` },
              ]
            : undefined,
        collectibles: { label: 'Caps', found: capsFound, total: TOTAL_CAPS },
        distanceToTarget: droneDist,
        score,
        elapsedTime: totalTime,
        interactPrompt,
        checkpointToast: toast,
        controlsHint:
          phase === 'crispyWalk'
            ? 'WASD Move · Mouse/Drag Camera · Space Jump · Shift Sprint · E Interact'
            : phase === 'dronePlay'
            ? 'WASD Fly · Space Up · Shift Down · Click/F Wind Gust · Ram Crispy!'
            : undefined,
        dialogue: dialogue
          ? {
              ...dialogue,
              progress: dialogueDuration > 0 ? Math.min(1, dialogueElapsed / dialogueDuration) : 1,
              canAdvance: true,
            }
          : null,
        sceneIntro,
        letterbox: isCine,
        blurAmount,
        fadeBlack,
        skipPrompt: phase === 'dronePlay' && phaseTimer > 3.5,
        banner:
          phase === 'complete'
            ? {
                eyebrow: 'LEVEL 02 COMPLETE',
                title: 'FAMILY FRIENDLY',
                subtitle: 'Everything went sideways after Joe showed up in his Skims.',
                tone: 'gold',
                primaryLabel: 'Continue to Level 3',
                secondaryLabel: 'Replay Level',
                stats: {
                  completionTime: totalTime,
                  score,
                  objectivesCompleted: objDone,
                  objectivesTotal: 4,
                  collectiblesFound: capsFound,
                  collectiblesTotal: TOTAL_CAPS,
                  extraLabel: 'Props Blasted',
                  extraValue: `${propsBlasted}/6`,
                },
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
      if (action === 'advance-dialogue') advanceDialogue();
      if (action === 'skip' && phase === 'dronePlay') startCinematic();
      if (action === 'banner-primary' && phase === 'complete') opts.onNext();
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
