import * as THREE from 'three';
import {
  applyStudioEnvironment,
  configureSoftShadow,
  disposeSceneResources,
  ensureUv1,
} from '../engine/renderer';
import {
  createAsphaltTexture,
  createPBRTextureSet,
  createSandTexture,
  createSidewalkTexture,
  createSkyDome,
} from '../engine/textures';
import {
  createBeachLoungeChair,
  createBeachUmbrella,
  createBoostPad,
  createCityBuilding,
  createFighterJet,
  createHighwayGantry,
  createJadihMuscleCar,
  createMissile,
  createPoliceCruiser,
  createPoliceHelicopter,
  createPrivateJet,
  createRepairPickup,
  createRoadBarrier,
  createSpikeStrip,
  createStuntRamp,
  createSurfboardRack,
  createTikiCabana,
  createTrafficCone,
  createViceCashPickup,
  FighterJetRig,
  PoliceCruiserRig,
} from '../engine/cityAssets';
import {
  createCharacter,
  createPalmTree,
  createStylizedCar,
} from '../engine/characterBuilder';
import { createPostEffects } from '../engine/postEffects';
import { soundEngine } from '../audio/soundEngine';
import { computeDialogueDuration } from '../engine/dialogue';
import {
  DialogueLine,
  GameSettings,
  HudSnapshot,
  LevelCompletionData,
  SceneController,
} from '../types/game';

interface Level3Options {
  settings: GameSettings;
  onHud: (hud: HudSnapshot) => void;
  onComplete: (data: LevelCompletionData) => void;
  onMenu: () => void;
}

type L3Phase =
  | 'wakeIntro'
  | 'chase'
  | 'escaped'
  | 'planeTakeoff'
  | 'planeFlight'
  | 'planeCrash'
  | 'blackout'
  | 'beachWake'
  | 'bahamasZoomOut'
  | 'complete'
  | 'busted';

const ROAD_WIDTH = 22;
const LANE_CENTERS = [-7.8, -2.6, 2.6, 7.8];
const ROAD_HALF_BOUND = 9.4;
const SEG_LEN = 48;
const SEG_COUNT = 8;
const TOTAL_CASH = 8;
const TARGET_DISTANCE = 1500;
const MAX_HITS = 4;

const FLIGHT_MAX_TIME = 29;
const FLIGHT_X_BOUND = 22;
const FLIGHT_Y_MIN = 11;
const FLIGHT_Y_MAX = 36;

interface TrafficEntry {
  mesh: THREE.Group;
  lane: number;
  z: number;
  speed: number;
  hitCooldown: number;
  nearMissed: boolean;
}

interface BarrierEntry {
  mesh: THREE.Group;
  flasher: THREE.MeshStandardMaterial;
  x: number;
  width: number;
  z: number;
  hitCooldown: number;
  nearMissed: boolean;
}

interface SpikeEntry {
  mesh: THREE.Group;
  x: number;
  width: number;
  z: number;
  cooldown: number;
}

interface RampEntry {
  mesh: THREE.Group;
  x: number;
  z: number;
  triggered: boolean;
}

interface ConeEntry {
  mesh: THREE.Group;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  flying: boolean;
}

interface BoostEntry {
  mesh: THREE.Group;
  x: number;
  z: number;
  cooldown: number;
}

interface CashEntry {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

interface RepairEntry {
  mesh: THREE.Group;
  x: number;
  z: number;
  cooldown: number;
}

interface CopEntry {
  rig: PoliceCruiserRig;
  x: number;
  zOffset: number;
  targetLaneOffset: number;
  phase: number;
  active: boolean;
}

interface BulletEntry {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  active: boolean;
  life: number;
}

interface MissileEntry {
  rig: { group: THREE.Group; exhaust: THREE.Mesh };
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  active: boolean;
  life: number;
  doomed: boolean;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  growRate: number;
}

const INTRO_LINES: DialogueLine[] = [
  {
    speaker: 'KYLEE',
    text: "WAIT—what just happened?! Where's Crispy?! Why am I in a car?! ...Who are you?!",
    accentColor: '#fda4af',
  },
  {
    speaker: 'JADIH',
    text: "Name's Jadih. Relax, you passed out in my passenger seat right as the cops spotted us.",
    accentColor: '#7dd3fc',
  },
  {
    speaker: 'KYLEE',
    text: 'First a pigeon got me, then Joe in his Skims showed up—NOW A POLICE CHASE?!',
    accentColor: '#fda4af',
  },
  {
    speaker: 'JADIH',
    text: "Grab the wheel! Dodge roadblocks, hit the stunt ramps, and reach the Causeway!",
    accentColor: '#7dd3fc',
  },
];

function createCloudPuff(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfff8f1,
    roughness: 0.96,
    metalness: 0.0,
  });
  const spheres: [number, number, number, number][] = [
    [0, 0, 0, 4.2],
    [-3.6, -0.5, 0.4, 3.1],
    [3.8, -0.4, -0.3, 3.3],
    [1.4, 1.3, 0.8, 2.7],
    [-1.6, 1.0, -0.6, 2.5],
  ];
  spheres.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(1.25, 0.62, 1.0);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

export async function createLevel3ViceChase(
  renderer: THREE.WebGLRenderer,
  opts: Level3Options
): Promise<SceneController> {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2d1b4e);
  scene.fog = new THREE.FogExp2(0x4b265d, 0.0046);
  applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(
    54,
    window.innerWidth / window.innerHeight,
    0.2,
    3600
  );
  const postFx = createPostEffects(renderer, scene, camera, {
    bloomStrength: 0.05,
    bloomRadius: 0.22,
    bloomThreshold: 1.5,
    saturation: 1.18,
    contrast: 1.05,
    exposure: 1.0,
    tint: new THREE.Color(0xffb8d9),
    tintStrength: 0.05,
    vignette: 0.2,
    dreamAmount: 0,
  });

  // Shared lights (retuned per act)
  const hemi = new THREE.HemisphereLight(0xf9a8d4, 0x1e293b, 0.96);
  scene.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xffcf99, 1.9);
  sunKey.position.set(38, 42, -32);
  configureSoftShadow(sunKey, 42, 170, 3.5);
  scene.add(sunKey);
  scene.add(sunKey.target);

  const neonRim = new THREE.DirectionalLight(0x22d3ee, 0.68);
  neonRim.position.set(-28, 16, 22);
  scene.add(neonRim);

  // Shared PBR maps
  const asphaltTex = createAsphaltTexture(renderer);
  asphaltTex.repeat.set(3, 5);
  const asphaltPBR = createPBRTextureSet(renderer, 'asphalt', 3, 5);
  const sidewalkTex = createSidewalkTexture(renderer, 2, 6);
  const sandTex = createSandTexture(renderer);
  sandTex.repeat.set(4, 12);
  const sandBahamasTex = createSandTexture(renderer);
  sandBahamasTex.repeat.set(8, 8);

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    normalMap: asphaltPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: asphaltPBR.aoMap,
    aoMapIntensity: 0.65,
    roughnessMap: asphaltPBR.roughnessMap,
    roughness: 0.88,
    metalness: 0.08,
  });
  const curbMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.78, metalness: 0.06 });
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 });
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    roughness: 0.16,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const lineWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const lineYellowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.82 });
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0x22d3ee, emissiveIntensity: 1.4 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.35 });

  // =========================================================================
  // ACT 1 GROUP: VICE CITY BOULEVARD POLICE CHASE
  // =========================================================================
  const chaseGroup = new THREE.Group();
  scene.add(chaseGroup);

  const skyChase = createSkyDome('#1a103f', '#ec4899', '#fbbf24', 320);
  chaseGroup.add(skyChase);

  const sunDiscChase = new THREE.Mesh(
    new THREE.CircleGeometry(36, 48),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, fog: false })
  );
  sunDiscChase.position.set(18, 28, -260);
  chaseGroup.add(sunDiscChase);

  const copBounce = new THREE.PointLight(0xff2255, 2.4, 30);
  copBounce.position.set(0, 2.6, 10);
  chaseGroup.add(copBounce);

  const oceanChase = new THREE.Mesh(new THREE.PlaneGeometry(240, 540), oceanMat);
  oceanChase.rotation.x = -Math.PI / 2;
  oceanChase.position.set(145, -0.85, -140);
  chaseGroup.add(oceanChase);

  const VICE_PALETTES: [string, string, string][] = [
    ['#f472b6', '#fdf2f8', '#22d3ee'],
    ['#2dd4bf', '#ecfeff', '#fb7185'],
    ['#c084fc', '#faf5ff', '#facc15'],
    ['#fb923c', '#fff7ed', '#38bdf8'],
  ];

  const roadSegments: THREE.Group[] = [];
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.position.z = -i * SEG_LEN + SEG_LEN * 1.5;

    const roadMesh = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(ROAD_WIDTH, SEG_LEN)), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    seg.add(roadMesh);

    [-0.22, 0.22].forEach((cx) => {
      const yLine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, SEG_LEN), lineYellowMat);
      yLine.rotation.x = -Math.PI / 2;
      yLine.position.set(cx, 0.025, 0);
      seg.add(yLine);
    });
    [-10.4, 10.4].forEach((sx) => {
      const sLine = new THREE.Mesh(new THREE.PlaneGeometry(0.22, SEG_LEN), lineWhiteMat);
      sLine.rotation.x = -Math.PI / 2;
      sLine.position.set(sx, 0.025, 0);
      seg.add(sLine);
    });
    [-5.2, 5.2].forEach((dx) => {
      for (let d = 0; d < 4; d++) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 4.6), lineWhiteMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(dx, 0.025, -SEG_LEN / 2 + 6 + d * 12);
        seg.add(dash);
      }
    });

    [-ROAD_WIDTH / 2 - 2.6, ROAD_WIDTH / 2 + 2.6].forEach((cx) => {
      const curb = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(5.2, 0.34, SEG_LEN)), curbMat);
      curb.position.set(cx, 0.14, 0);
      curb.receiveShadow = true;
      seg.add(curb);
    });

    const sand = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(24, SEG_LEN)), sandMat);
    sand.rotation.x = -Math.PI / 2;
    sand.position.set(ROAD_WIDTH / 2 + 16.5, -0.05, 0);
    sand.receiveShadow = true;
    seg.add(sand);

    const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, SEG_LEN, 8), railMat);
    railTop.rotation.x = Math.PI / 2;
    railTop.position.set(ROAD_WIDTH / 2 + 5.1, 1.05, 0);
    seg.add(railTop);
    for (let r = 0; r < 6; r++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 8), railMat);
      post.position.set(ROAD_WIDTH / 2 + 5.1, 0.55, -SEG_LEN / 2 + 4 + r * 8);
      seg.add(post);
    }

    const westGround = new THREE.Mesh(ensureUv1(new THREE.PlaneGeometry(46, SEG_LEN)), curbMat);
    westGround.rotation.x = -Math.PI / 2;
    westGround.position.set(-ROAD_WIDTH / 2 - 28, -0.02, 0);
    westGround.receiveShadow = true;
    seg.add(westGround);

    for (let p = 0; p < 2; p++) {
      const pz = -SEG_LEN / 4 + p * (SEG_LEN / 2);
      const palmL = createPalmTree(1.05 + ((i + p) % 2) * 0.2);
      palmL.position.set(-ROAD_WIDTH / 2 - 2.3, 0.26, pz);
      palmL.rotation.y = (i * 1.4 + p) % (Math.PI * 2);
      seg.add(palmL);

      const palmR = createPalmTree(1.0 + ((i + p + 1) % 2) * 0.25);
      palmR.position.set(ROAD_WIDTH / 2 + 3.2, 0.26, pz + 4);
      palmR.rotation.y = (i * 2.1 + p + 0.8) % (Math.PI * 2);
      seg.add(palmR);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 12), lampPoleMat);
      pole.position.set(-ROAD_WIDTH / 2 - 1.0, 3.8, pz + 11);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8), lampPoleMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(-ROAD_WIDTH / 2 + 0.1, 7.55, pz + 11);
      const bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.65, 6, 10), lampBulbMat);
      bulb.rotation.z = Math.PI / 2;
      bulb.position.set(-ROAD_WIDTH / 2 + 1.0, 7.42, pz + 11);
      seg.add(pole, arm, bulb);
    }

    const bPalette = VICE_PALETTES[i % VICE_PALETTES.length];
    const bHeight = 28 + (i % 3) * 15;
    const { group: bldg } = createCityBuilding(renderer, {
      width: 18,
      depth: 22,
      height: bHeight,
      palette: bPalette,
      hasSetback: true,
      hasWaterTower: i % 3 === 1,
      hasSpire: i % 2 === 0,
    });
    bldg.position.set(-ROAD_WIDTH / 2 - 16.5, 0, -4);
    seg.add(bldg);

    if (i % 3 === 1) {
      const gantry = createHighwayGantry(ROAD_WIDTH, 'VICE CAUSEWAY', 'PRIVATE AIRSTRIP →');
      gantry.position.set(0, 0, -10);
      seg.add(gantry);
    }

    chaseGroup.add(seg);
    roadSegments.push(seg);
  }

  // Final glowing Escape Causeway Arch
  const escapeArch = new THREE.Group();
  const archPostMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.7 });
  const archNeonMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.7 });
  [-ROAD_WIDTH / 2 - 1, ROAD_WIDTH / 2 + 1].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 12, 16), archPostMat);
    col.position.set(px, 6, 0);
    escapeArch.add(col);
  });
  escapeArch.add(createHighwayGantry(ROAD_WIDTH, 'PRIVATE AIRSTRIP', 'ESCAPE GATE'));
  const archRibbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, ROAD_WIDTH + 1, 8, 14), archNeonMat);
  archRibbon.rotation.z = Math.PI / 2;
  archRibbon.position.set(0, 11.4, 0);
  escapeArch.add(archRibbon);
  escapeArch.position.set(0, 0, -280);
  escapeArch.visible = false;
  chaseGroup.add(escapeArch);

  // Player muscle car with Jadih & Kylee
  const playerCar = createJadihMuscleCar();
  playerCar.group.position.set(2.6, 0, 0);
  chaseGroup.add(playerCar.group);

  const jadih = createCharacter('jadih', renderer);
  jadih.root.scale.setScalar(0.92);
  jadih.root.position.copy(playerCar.seatDriverPos);
  jadih.root.rotation.y = Math.PI;
  playerCar.group.add(jadih.root);

  const kylee = createCharacter('kylee', renderer);
  kylee.root.scale.setScalar(0.92);
  kylee.root.position.copy(playerCar.seatPassengerPos);
  kylee.root.rotation.y = Math.PI;
  playerCar.group.add(kylee.root);

  const cops: CopEntry[] = [
    { rig: createPoliceCruiser(), x: -2.6, zOffset: 10.5, targetLaneOffset: -2.9, phase: 0, active: true },
    { rig: createPoliceCruiser(), x: 2.8, zOffset: 14.5, targetLaneOffset: 2.9, phase: 1.9, active: true },
    { rig: createPoliceCruiser(), x: 0, zOffset: 20.5, targetLaneOffset: 0.0, phase: 3.7, active: true },
    { rig: createPoliceCruiser(), x: -6.5, zOffset: 42, targetLaneOffset: -5.4, phase: 5.1, active: false },
  ];
  cops.forEach((c) => {
    c.rig.group.position.set(c.x, 0, c.zOffset);
    c.rig.group.visible = c.active;
    chaseGroup.add(c.rig.group);
  });

  const chopper = createPoliceHelicopter();
  chopper.group.position.set(16, 20, -18);
  chopper.group.visible = false;
  chaseGroup.add(chopper.group);

  const spotDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  spotDisc.rotation.x = -Math.PI / 2;
  spotDisc.position.y = 0.06;
  spotDisc.visible = false;
  chaseGroup.add(spotDisc);

  const trafficColors = [0xfacc15, 0x38bdf8, 0xf8fafc, 0xa855f7, 0x10b981, 0xf97316];
  const traffic: TrafficEntry[] = [];
  for (let i = 0; i < 8; i++) {
    const isTaxi = i % 3 === 0;
    const car = createStylizedCar(isTaxi ? 0xeab308 : trafficColors[i % trafficColors.length], isTaxi);
    car.rotation.y = Math.PI;
    const lane = i % LANE_CENTERS.length;
    const z = -68 - i * 42;
    car.position.set(LANE_CENTERS[lane], 0, z);
    chaseGroup.add(car);
    traffic.push({ mesh: car, lane, z, speed: 14 + (i % 3) * 4, hitCooldown: 0, nearMissed: false });
  }

  const barriers: BarrierEntry[] = [];
  for (let i = 0; i < 5; i++) {
    const width = 4.5;
    const { group: bGroup, flasher } = createRoadBarrier(width);
    const lane = (i * 2 + 1) % LANE_CENTERS.length;
    const z = -108 - i * 68;
    bGroup.position.set(LANE_CENTERS[lane], 0, z);
    chaseGroup.add(bGroup);
    barriers.push({ mesh: bGroup, flasher, x: LANE_CENTERS[lane], width, z, hitCooldown: 0, nearMissed: false });
  }

  const spikes: SpikeEntry[] = [];
  for (let i = 0; i < 3; i++) {
    const width = 4.3;
    const sp = createSpikeStrip(width);
    const lane = (i + 1) % LANE_CENTERS.length;
    const z = -165 - i * 95;
    sp.position.set(LANE_CENTERS[lane], 0, z);
    chaseGroup.add(sp);
    spikes.push({ mesh: sp, x: LANE_CENTERS[lane], width, z, cooldown: 0 });
  }

  const ramps: RampEntry[] = [];
  for (let i = 0; i < 3; i++) {
    const ramp = createStuntRamp();
    const lane = (i * 3) % LANE_CENTERS.length;
    const z = -140 - i * 115;
    ramp.position.set(LANE_CENTERS[lane], 0, z);
    chaseGroup.add(ramp);
    ramps.push({ mesh: ramp, x: LANE_CENTERS[lane], z, triggered: false });
  }

  const cones: ConeEntry[] = [];
  for (let i = 0; i < 14; i++) {
    const cone = createTrafficCone();
    const x = i % 2 === 0 ? -10.0 : 10.0;
    const laneOffset = i % 3 === 0 ? LANE_CENTERS[i % LANE_CENTERS.length] + 1.8 : x;
    const z = -42 - i * 24;
    cone.position.set(laneOffset, 0, z);
    chaseGroup.add(cone);
    cones.push({ mesh: cone, x: laneOffset, z, y: 0, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, flying: false });
  }

  const boostPads: BoostEntry[] = [];
  for (let i = 0; i < 4; i++) {
    const pad = createBoostPad();
    const lane = (i + 2) % LANE_CENTERS.length;
    const z = -88 - i * 78;
    pad.position.set(LANE_CENTERS[lane], 0, z);
    chaseGroup.add(pad);
    boostPads.push({ mesh: pad, x: LANE_CENTERS[lane], z, cooldown: 0 });
  }

  const cashPickups: CashEntry[] = [];
  for (let i = 0; i < TOTAL_CASH; i++) {
    const mesh = createViceCashPickup();
    const lane = (i * 3) % LANE_CENTERS.length;
    const z = -62 - i * 135;
    mesh.position.set(LANE_CENTERS[lane], 1.15, z);
    chaseGroup.add(mesh);
    cashPickups.push({ mesh, x: LANE_CENTERS[lane], z, collected: false });
  }

  const repairs: RepairEntry[] = [];
  for (let i = 0; i < 2; i++) {
    const mesh = createRepairPickup();
    const x = LANE_CENTERS[(i * 2 + 1) % LANE_CENTERS.length];
    const z = -220 - i * 180;
    mesh.position.set(x, 1.25, z);
    chaseGroup.add(mesh);
    repairs.push({ mesh, x, z, cooldown: 0 });
  }

  // =========================================================================
  // ACT 2 GROUP: PRIVATE JET TAKEOFF, FIGHTER JET DOGFIGHT & OCEAN CRASH
  // =========================================================================
  const skyGroup = new THREE.Group();
  skyGroup.visible = false;
  scene.add(skyGroup);

  const skyFlightDome = createSkyDome('#0f2d5e', '#fb7185', '#fde68a', 680);
  skyGroup.add(skyFlightDome);

  const flightSun = new THREE.Mesh(
    new THREE.CircleGeometry(52, 48),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false })
  );
  flightSun.position.set(0, 58, -520);
  skyGroup.add(flightSun);

  const flightOcean = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshPhysicalMaterial({
      color: 0x0c638c,
      roughness: 0.22,
      metalness: 0.3,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );
  flightOcean.rotation.x = -Math.PI / 2;
  flightOcean.position.y = 0;
  skyGroup.add(flightOcean);

  // Scrolling ocean wave foam streaks for unmistakable high-speed air sensation
  const foamStripes: THREE.Mesh[] = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.34 });
  for (let i = 0; i < 36; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.5 + (i % 3) * 1.4, 24 + (i % 4) * 10), foamMat);
    f.rotation.x = -Math.PI / 2;
    f.position.set((Math.random() - 0.5) * 260, 0.12, -320 + Math.random() * 440);
    skyGroup.add(f);
    foamStripes.push(f);
  }

  // Coastal airstrip runway (used during planeTakeoff)
  const runwayGroup = new THREE.Group();
  const rwDeck = new THREE.Mesh(
    ensureUv1(new THREE.BoxGeometry(28, 0.5, 420)),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 })
  );
  rwDeck.position.set(0, 0.25, -120);
  runwayGroup.add(rwDeck);
  for (let i = 0; i < 18; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 10), lineWhiteMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.53, 60 - i * 22);
    runwayGroup.add(dash);
  }
  const rwLightMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.9 });
  for (let i = 0; i < 14; i++) {
    [-13.2, 13.2].forEach((lx) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), rwLightMat);
      bulb.position.set(lx, 0.72, 60 - i * 28);
      runwayGroup.add(bulb);
    });
  }
  // Palm line flanking airstrip
  for (let i = 0; i < 8; i++) {
    const pL = createPalmTree(1.25);
    pL.position.set(-19, 0.3, 40 - i * 42);
    const pR = createPalmTree(1.25);
    pR.position.set(19, 0.3, 30 - i * 42);
    runwayGroup.add(pL, pR);
  }
  skyGroup.add(runwayGroup);

  // Fluffy drifting clouds around the flight corridor
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) {
    const c = createCloudPuff(1.2 + (i % 3) * 0.55);
    const side = i % 2 === 0 ? -1 : 1;
    c.position.set(side * (34 + Math.random() * 80), 8 + Math.random() * 34, -360 + i * 28);
    skyGroup.add(c);
    clouds.push(c);
  }

  // Player's executive private jet
  const privateJet = createPrivateJet();
  privateJet.group.position.set(0, 1.8, 0);
  skyGroup.add(privateJet.group);

  // Two pursuing/intercepting fighter jets
  const fighters: { rig: FighterJetRig; x: number; y: number; z: number; phase: number; fireTimer: number; flashTimer: number }[] = [
    { rig: createFighterJet(), x: -24, y: 26, z: -95, phase: 0, fireTimer: 1.4, flashTimer: 0 },
    { rig: createFighterJet(), x: 24, y: 22, z: -110, phase: 3.1, fireTimer: 2.2, flashTimer: 0 },
  ];
  fighters.forEach((f) => {
    f.rig.group.position.set(f.x, f.y, f.z);
    // Point fighters mostly toward the player (+Z) as they strafe ahead, then banking passes
    f.rig.group.rotation.y = Math.PI;
    f.rig.group.visible = false;
    skyGroup.add(f.rig.group);
  });

  // Bullet pool (glowing amber-red tracer rounds)
  const bullets: BulletEntry[] = [];
  const bulletGeo = new THREE.CapsuleGeometry(0.18, 2.2, 6, 8);
  bulletGeo.rotateX(Math.PI / 2);
  const bulletMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(bulletGeo, bulletMat);
    m.visible = false;
    skyGroup.add(m);
    bullets.push({ mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), active: false, life: 0 });
  }

  // Missile pool
  const missiles: MissileEntry[] = [];
  for (let i = 0; i < 6; i++) {
    const rig = createMissile();
    rig.group.visible = false;
    skyGroup.add(rig.group);
    missiles.push({ rig, pos: new THREE.Vector3(), vel: new THREE.Vector3(), active: false, life: 0, doomed: false });
  }

  // Explosion sphere for the doomed shoot-down impact
  const blastMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0xffa726,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  blastMesh.visible = false;
  skyGroup.add(blastMesh);
  let blastTimer = 0;

  // Smoke & fire puff particles
  const smokePool: SmokePuff[] = [];
  const smokeMatDark = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.72, depthWrite: false });
  const smokeMatFire = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85, depthWrite: false });
  const smokeGeo = new THREE.SphereGeometry(0.55, 8, 6);
  for (let i = 0; i < 42; i++) {
    const isFire = i % 3 === 0;
    const mesh = new THREE.Mesh(smokeGeo, isFire ? smokeMatFire : smokeMatDark);
    mesh.visible = false;
    skyGroup.add(mesh);
    smokePool.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 1, growRate: 2.2 });
  }
  let smokeSpawnIdx = 0;

  // =========================================================================
  // ACT 3 GROUP: SUNLIT TROPICAL BAHAMAS ISLAND & MASSIVE AERIAL ZOOM-OUT
  // =========================================================================
  const bahamasGroup = new THREE.Group();
  bahamasGroup.visible = false;
  scene.add(bahamasGroup);

  const skyBahamas = createSkyDome('#0369a1', '#38bdf8', '#e0f2fe', 2400);
  bahamasGroup.add(skyBahamas);

  const bahamasSun = new THREE.Mesh(
    new THREE.CircleGeometry(125, 48),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
  );
  bahamasSun.position.set(520, 620, -1450);
  bahamasGroup.add(bahamasSun);

  // Vast deep Caribbean sapphire sea
  const deepSea = new THREE.Mesh(
    new THREE.CircleGeometry(2600, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x0369a1,
      roughness: 0.18,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })
  );
  deepSea.rotation.x = -Math.PI / 2;
  deepSea.position.y = -0.35;
  bahamasGroup.add(deepSea);

  // Expansive concentric turquoise Bahamas lagoon & shallow reef sandbars
  const lagoonOuter = new THREE.Mesh(
    new THREE.CircleGeometry(260, 64),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.12 })
  );
  lagoonOuter.rotation.x = -Math.PI / 2;
  lagoonOuter.scale.set(1.28, 0.86, 1);
  lagoonOuter.position.set(0, -0.22, 0);
  bahamasGroup.add(lagoonOuter);

  const lagoonInner = new THREE.Mesh(
    new THREE.CircleGeometry(156, 64),
    new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.24, metalness: 0.1 })
  );
  lagoonInner.rotation.x = -Math.PI / 2;
  lagoonInner.scale.set(1.24, 0.84, 1);
  lagoonInner.position.set(0, -0.1, 0);
  bahamasGroup.add(lagoonInner);

  // Gentle lapping shoreline foam ring
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(96, 102, 72),
    new THREE.MeshBasicMaterial({ color: 0xf0fdfa, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.scale.set(1.22, 0.82, 1);
  foamRing.position.set(0, 0.04, 0);
  bahamasGroup.add(foamRing);

  // Massive curved white-sand tropical Bahamas island (~4x bigger!)
  const islandSandMat = new THREE.MeshStandardMaterial({
    map: sandBahamasTex,
    color: 0xfef9e7,
    roughness: 0.9,
  });
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(94, 101, 2.6, 56), islandSandMat);
  islandBase.scale.set(1.2, 1, 0.82);
  islandBase.position.y = -0.35;
  islandBase.receiveShadow = true;
  bahamasGroup.add(islandBase);

  const islandCrown = new THREE.Mesh(new THREE.SphereGeometry(88, 44, 22, 0, Math.PI * 2, 0, Math.PI * 0.45), islandSandMat);
  islandCrown.scale.set(1.12, 0.085, 0.74);
  islandCrown.position.y = 0.2;
  islandCrown.receiveShadow = true;
  bahamasGroup.add(islandCrown);

  // Lush inland emerald tropical meadow & palm hills
  const grassPatch = new THREE.Mesh(
    new THREE.CircleGeometry(56, 40),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.88 })
  );
  grassPatch.rotation.x = -Math.PI / 2;
  grassPatch.scale.set(1.26, 0.72, 1);
  grassPatch.position.set(-6, 1.35, -18);
  grassPatch.receiveShadow = true;
  bahamasGroup.add(grassPatch);

  const grassHill = new THREE.Mesh(
    new THREE.SphereGeometry(32, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 })
  );
  grassHill.scale.set(1.4, 0.28, 0.85);
  grassHill.position.set(-14, 0.6, -24);
  bahamasGroup.add(grassHill);

  // Lush 30-palm tropical grove wrapping across the huge island
  const palmSpots: [number, number, number][] = [
    [-58, -18, 1.65], [-46, -34, 1.85], [-32, -44, 1.55], [-16, -48, 1.9], [4, -46, 1.7],
    [22, -42, 1.8], [40, -34, 1.6], [56, -22, 1.75], [68, -6, 1.5], [-68, 4, 1.6],
    [-52, 18, 1.45], [-36, 26, 1.55], [-20, 34, 1.35], [18, 36, 1.45], [38, 28, 1.6],
    [54, 18, 1.5], [70, 12, 1.35], [-10, -14, 1.75], [12, -16, 1.65], [-26, -8, 1.5],
    [28, -6, 1.6], [-4, -30, 1.95], [16, -28, 1.55], [-34, -22, 1.7], [46, -12, 1.45],
    [-60, 26, 1.35], [62, 30, 1.4], [-14, 52, 1.25], [22, 48, 1.3], [-42, -4, 1.5],
  ];
  const bahamasPalms: THREE.Group[] = [];
  palmSpots.forEach(([px, pz, sc], idx) => {
    const p = createPalmTree(sc);
    const yBase = Math.hypot(px / 1.2, pz / 0.82) < 58 ? 1.15 : 0.75;
    p.position.set(px, yBase, pz);
    p.rotation.y = idx * 1.17;
    bahamasGroup.add(p);
    bahamasPalms.push(p);
  });

  // Beachfront tiki cabanas, surfboards, umbrellas, and lounge chairs along the sunlit south shore
  const tiki1 = createTikiCabana();
  tiki1.scale.setScalar(1.25);
  tiki1.position.set(-14, 0.82, 46);
  tiki1.rotation.y = 0.45;
  bahamasGroup.add(tiki1);

  const tiki2 = createTikiCabana();
  tiki2.scale.setScalar(1.15);
  tiki2.position.set(28, 0.82, 38);
  tiki2.rotation.y = -0.35;
  bahamasGroup.add(tiki2);

  const surfRack = createSurfboardRack();
  surfRack.scale.setScalar(1.15);
  surfRack.position.set(-6, 0.86, 48);
  surfRack.rotation.y = 0.2;
  bahamasGroup.add(surfRack);

  [
    [12, 54, 0xf472b6],
    [-4, 56, 0x38bdf8],
    [22, 48, 0xfde047],
    [-26, 44, 0x34d399],
  ].forEach(([ux, uz, col], i) => {
    const umb = createBeachUmbrella(col as number);
    umb.position.set(ux as number, 0.75, uz as number);
    umb.rotation.y = i * 0.6;
    bahamasGroup.add(umb);
  });

  [
    [10.8, 56.2, 0xfde047, -0.35],
    [13.4, 55.6, 0xf472b6, -0.45],
    [-5.4, 58.2, 0x38bdf8, 0.25],
    [20.5, 50.2, 0xfb923c, -0.5],
  ].forEach(([cx, cz, col, ry]) => {
    const ch = createBeachLoungeChair(col as number);
    ch.position.set(cx as number, 0.68, cz as number);
    ch.rotation.y = ry as number;
    bahamasGroup.add(ch);
  });

  // Subtle comedic broken wingtip poking out of the shallow lagoon far away
  const wreckage = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 5.2, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35, metalness: 0.25 })
  );
  wreckage.position.set(-84, 1.1, 46);
  wreckage.rotation.set(0.3, 0.6, -0.45);
  bahamasGroup.add(wreckage);

  // Distant neighboring Bahamian cays visible during massive zoom-out
  const cayPositions: [number, number, number][] = [
    [-340, -210, 2.8],
    [390, -165, 3.4],
    [255, 320, 2.4],
    [-410, 240, 3.0],
    [80, -390, 2.2],
  ];
  cayPositions.forEach(([cx, cz, s]) => {
    const c = new THREE.Group();
    const cLagoon = new THREE.Mesh(
      new THREE.CircleGeometry(28 * s, 32),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.3 })
    );
    cLagoon.rotation.x = -Math.PI / 2;
    cLagoon.position.y = -0.18;
    const cSand = new THREE.Mesh(new THREE.CylinderGeometry(12 * s, 14 * s, 1.6, 26), islandSandMat);
    cSand.position.y = 0.05;
    const cPalm1 = createPalmTree(1.05 * s);
    cPalm1.position.set(-2 * s, 0.7, 0);
    const cPalm2 = createPalmTree(0.85 * s);
    cPalm2.position.set(2.5 * s, 0.65, 1.5 * s);
    c.add(cLagoon, cSand, cPalm1, cPalm2);
    c.position.set(cx, 0, cz);
    bahamasGroup.add(c);
  });

  // High tropical clouds encircling the wide aerial shot
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 300 + (i % 4) * 95;
    const c = createCloudPuff(3.4 + (i % 3) * 1.4);
    c.position.set(Math.cos(ang) * dist, 120 + (i % 3) * 42, Math.sin(ang) * dist);
    bahamasGroup.add(c);
  }

  // Kylee waking up on the warm white beach sand overlooking the lagoon!
  const kyleeBeach = createCharacter('kylee', renderer);
  kyleeBeach.root.position.set(4, 0.68, 62);
  kyleeBeach.root.rotation.y = 0.25;
  bahamasGroup.add(kyleeBeach.root);

  // =========================================================================
  // GAME STATE
  // =========================================================================
  let settings = { ...opts.settings };
  let phase: L3Phase = 'wakeIntro';
  let phaseTimer = 0;
  let elapsed = 0;
  let totalTime = 0;

  // Chase state
  let carX = 2.6;
  let carY = 0;
  let carVy = 0;
  let carVx = 0;
  let speed = 35;
  let distance = 0;
  let nitro = 100;
  let nitroActive = false;
  let nitroCooldown = 0;
  let nitroBurnTime = 0;
  const NITRO_COOLDOWN_SEC = 4.0;
  let hits = 0;
  let invulnTimer = 0;
  let bustedMeter = 0;
  let cashFound = 0;
  let jumpsLanded = 0;
  let nearMisses = 0;
  let conesSmashed = 0;
  let score = 0;
  let shake = 0;
  let toast: string | null = null;
  let toastTimer = 0;
  let sirenTimer = 0.6;
  let screechCooldown = 0;
  let completeReported = false;
  let chopperActive = false;
  let rampCalloutDone = false;
  let sprintActive = false;
  let spotX = 0;

  // Flight state
  let planeX = 0;
  let planeY = 20;
  let planeVx = 0;
  let planeVy = 0;
  let planeHull = 100;
  let flightTimer = 0;
  let barrelTimer = 0;
  let barrelCooldown = 0;
  let flightInvuln = 0;
  let missileWaveCooldown = 5.5;
  let doomedMissileFired = false;
  let crashSpin = 0;
  let crashVy = -4;
  let crashSmokeTimer = 0;
  let jetSfxTimer = 0;
  let takeoffLineStep = 0;
  let bulletsDodged = 0;
  let missilesDodged = 0;

  // Transitions & dialogue
  let fadeBlack = 0;
  let flashWhite = 0;
  let locationReveal: { text: string; opacity: number } | null = null;

  let introIdx = 0;
  let dialogue: DialogueLine | null = null;
  let dialogueElapsed = 0;
  let dialogueDuration = 0;

  const keys = new Set<string>();
  const tmpCamTarget = new THREE.Vector3();
  const tmpLookTarget = new THREE.Vector3();
  const tmpWorld = new THREE.Vector3();

  function spawnSmoke(pos: THREE.Vector3, isFire: boolean, speedScale = 1) {
    const p = smokePool[smokeSpawnIdx % smokePool.length];
    smokeSpawnIdx += 1;
    p.mesh.material = isFire ? smokeMatFire : smokeMatDark;
    p.mesh.position.copy(pos);
    p.mesh.scale.setScalar(isFire ? 1.15 : 0.9);
    p.mesh.visible = true;
    p.vel.set((Math.random() - 0.5) * 4 * speedScale, (1.5 + Math.random() * 3) * speedScale, 18 + Math.random() * 14);
    p.life = 0;
    p.maxLife = isFire ? 0.42 : 1.05;
    p.growRate = isFire ? 3.2 : 2.8;
  }

  function showToast(msg: string, duration = 2.0) {
    toast = msg;
    toastTimer = duration;
  }

  function setBannerLine(speaker: string, text: string, accentColor: string, dur = 3.2) {
    dialogue = { speaker, text, accentColor };
    dialogueElapsed = 0;
    dialogueDuration = dur;
    soundEngine.playSfx('talkBlip', speaker === 'KYLEE' ? 1.18 : 0.86, 0.5);
  }

  function showIntroLine(idx: number) {
    introIdx = idx;
    const line = INTRO_LINES[idx];
    if (!line) {
      dialogue = null;
      beginChase();
      return;
    }
    dialogue = line;
    dialogueElapsed = 0;
    dialogueDuration = computeDialogueDuration(line.text);
    soundEngine.playSfx('talkBlip', line.speaker === 'KYLEE' ? 1.18 : 0.86, 0.55);
  }

  function advanceDialogue() {
    if (phase === 'wakeIntro') {
      showIntroLine(introIdx + 1);
    } else if (phase === 'chase' || phase === 'escaped' || phase === 'planeTakeoff' || phase === 'planeFlight' || phase === 'beachWake') {
      dialogue = null;
    }
  }

  function beginChase() {
    phase = 'chase';
    phaseTimer = 0;
    dialogue = null;
    soundEngine.playSfx('engineRev', 1.0, 0.88);
    soundEngine.playSfx('siren', 1.05, 0.62);
    showToast('LOSE THE COPS! REACH THE AIRSTRIP!', 2.6);
  }

  function setActVisibility(act: 'chase' | 'sky' | 'bahamas') {
    chaseGroup.visible = act === 'chase';
    skyGroup.visible = act === 'sky';
    bahamasGroup.visible = act === 'bahamas';

    if (act === 'chase') {
      scene.background = new THREE.Color(0x2d1b4e);
      scene.fog = new THREE.FogExp2(0x4b265d, 0.0046);
      hemi.color.setHex(0xf9a8d4);
      hemi.groundColor.setHex(0x1e293b);
      hemi.intensity = 0.96;
      sunKey.color.setHex(0xffcf99);
      sunKey.intensity = 1.9;
      neonRim.intensity = 0.68;
    } else if (act === 'sky') {
      scene.background = new THREE.Color(0x3b2d61);
      scene.fog = new THREE.FogExp2(0xfb7185, 0.0014);
      hemi.color.setHex(0xfde68a);
      hemi.groundColor.setHex(0x0c4a6e);
      hemi.intensity = 1.15;
      sunKey.color.setHex(0xffedd5);
      sunKey.intensity = 2.25;
      sunKey.position.set(45, 70, -120);
      sunKey.target.position.set(0, 18, 0);
      neonRim.intensity = 0.45;
    } else {
      scene.background = new THREE.Color(0x38bdf8);
      scene.fog = new THREE.FogExp2(0xbae6fd, 0.00024);
      hemi.color.setHex(0xe0f2fe);
      hemi.groundColor.setHex(0x0ea5e9);
      hemi.intensity = 1.3;
      sunKey.color.setHex(0xfffbeb);
      sunKey.intensity = 2.35;
      sunKey.position.set(180, 260, 140);
      sunKey.target.position.set(0, 0, 0);
      neonRim.intensity = 0.3;
    }
  }

  function startPlaneTakeoff() {
    phase = 'planeTakeoff';
    phaseTimer = 0;
    takeoffLineStep = 0;
    planeX = 0;
    planeY = 1.85;
    planeVx = 0;
    planeVy = 0;
    planeHull = 100;
    flightTimer = 0;
    barrelTimer = 0;
    barrelCooldown = 0;
    flightInvuln = 0;
    missileWaveCooldown = 5.5;
    doomedMissileFired = false;
    blastTimer = 0;
    blastMesh.visible = false;
    bulletsDodged = 0;
    missilesDodged = 0;
    runwayGroup.position.z = 0;
    runwayGroup.visible = true;
    privateJet.group.position.set(0, planeY, 0);
    privateJet.group.rotation.set(0, 0, 0);
    privateJet.rightFlame.visible = true;
    privateJet.leftFlame.visible = true;
    fighters.forEach((f) => {
      f.rig.group.visible = false;
      f.fireTimer = 1.2 + Math.random() * 1.1;
    });
    bullets.forEach((b) => {
      b.active = false;
      b.mesh.visible = false;
    });
    missiles.forEach((m) => {
      m.active = false;
      m.doomed = false;
      m.rig.group.visible = false;
    });
    smokePool.forEach((s) => (s.mesh.visible = false));
    setActVisibility('sky');
    soundEngine.setAmbience('none');
    soundEngine.playSfx('jetEngine', 0.92, 0.9);
    setBannerLine('JADIH', "Private jet's warmed up on the strip — get in, we're flying out of here!", '#7dd3fc', 2.4);
  }

  function startPlaneFlight() {
    phase = 'planeFlight';
    phaseTimer = 0;
    flightTimer = 0;
    runwayGroup.visible = false;
    fighters.forEach((f, idx) => {
      f.rig.group.visible = true;
      f.x = idx === 0 ? -18 : 18;
      f.y = 24 + idx * 3;
      f.z = 92 + idx * 12;
      f.fireTimer = 1.3 + idx * 0.9;
    });
    showToast('DODGE BULLETS & MISSILES! (WASD / SPACE BARREL ROLL)', 3.0);
    soundEngine.playSfx('jetEngine', 1.12, 0.72);
  }

  function triggerPlaneShootDown() {
    if (phase === 'planeCrash' || phase === 'blackout' || phase === 'beachWake' || phase === 'bahamasZoomOut') return;
    phase = 'planeCrash';
    phaseTimer = 0;
    crashSpin = 0;
    crashVy = -5.5;
    shake = 1.25;
    flashWhite = 0.78;
    blastTimer = 0.75;
    blastMesh.visible = true;
    blastMesh.position.set(planeX + 1.8, planeY + 0.4, 2.2);
    blastMesh.scale.setScalar(1.2);
    privateJet.rightFlame.visible = false;
    soundEngine.playSfx('dramaticBoom', 0.78, 1.0);
    soundEngine.playSfx('crash', 0.72, 0.95);
    setBannerLine('JADIH', 'MAYDAY! MAYDAY! ENGINE IS OUT—HOLD ON!', '#fb923c', 2.5);
    missiles.forEach((m) => {
      m.active = false;
      m.rig.group.visible = false;
    });
  }

  function fireBullet(origin: THREE.Vector3, target: THREE.Vector3) {
    const slot = bullets.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.pos.copy(origin);
    const spreadX = (Math.random() - 0.5) * 4.5;
    const spreadY = (Math.random() - 0.5) * 3.4;
    slot.vel.set(target.x + spreadX - origin.x, target.y + spreadY - origin.y, target.z - origin.z).normalize().multiplyScalar(118);
    slot.mesh.position.copy(slot.pos);
    slot.mesh.lookAt(slot.pos.x + slot.vel.x, slot.pos.y + slot.vel.y, slot.pos.z + slot.vel.z);
    slot.mesh.visible = true;
    soundEngine.playSfx('bulletFire', 0.96 + Math.random() * 0.08, 0.24);
  }

  function fireMissile(origin: THREE.Vector3, doomed = false) {
    const slot = missiles.find((m) => !m.active);
    if (!slot) return;
    slot.active = true;
    slot.doomed = doomed;
    slot.life = 0;
    slot.pos.copy(origin);
    slot.vel.set((planeX - origin.x) * 0.35, (planeY - origin.y) * 0.35, doomed ? -56 : -44);
    slot.rig.group.position.copy(slot.pos);
    slot.rig.group.lookAt(slot.pos.x - slot.vel.x, slot.pos.y - slot.vel.y, slot.pos.z - slot.vel.z);
    slot.rig.group.visible = true;
    soundEngine.playSfx('missileLock', doomed ? 1.18 : 1.0, doomed ? 0.85 : 0.62);
    showToast(doomed ? 'INCOMING LOCK — BRACE FOR IMPACT!' : 'MISSILE LOCK! EVADE!', 1.8);
  }

  function isSpotBlocked(candX: number, candZ: number, selfObj: object | null, minSameLaneZ: number, isHazard: boolean): boolean {
    let sliceHazards = 0;
    const check = (obj: object, ox: number, oz: number, hazard: boolean) => {
      if (obj === selfObj) return false;
      const dz = Math.abs(oz - candZ);
      if (Math.abs(ox - candX) < 3.6 && dz < minSameLaneZ) return true;
      if (isHazard && hazard && dz < 20) {
        sliceHazards += 1;
        if (sliceHazards >= 2) return true;
      }
      return false;
    };
    for (const t of traffic) if (check(t, LANE_CENTERS[t.lane], t.z, true)) return true;
    for (const b of barriers) if (check(b, b.x, b.z, true)) return true;
    for (const s of spikes) if (check(s, s.x, s.z, true)) return true;
    for (const r of ramps) if (check(r, r.x, r.z, false)) return true;
    for (const bp of boostPads) if (check(bp, bp.x, bp.z, false)) return true;
    for (const c of cashPickups) if (!c.collected && check(c, c.x, c.z, false)) return true;
    for (const rep of repairs) if (check(rep, rep.x, rep.z, false)) return true;
    return false;
  }

  function findSafeSpawn(
    minZ: number,
    randZ: number,
    selfObj: object | null,
    minSameLaneZ = 34,
    isHazard = false,
    preferLane = -1
  ): { lane: number; x: number; z: number } {
    const startLane = preferLane >= 0 ? preferLane : Math.floor(Math.random() * LANE_CENTERS.length);
    for (let attempt = 0; attempt < 24; attempt++) {
      const lane = (startLane + attempt) % LANE_CENTERS.length;
      const x = LANE_CENTERS[lane];
      const z = minZ - Math.random() * randZ - Math.floor(attempt / LANE_CENTERS.length) * 32;
      if (!isSpotBlocked(x, z, selfObj, minSameLaneZ, isHazard)) {
        return { lane, x, z };
      }
    }
    const fallbackLane = startLane % LANE_CENTERS.length;
    return { lane: fallbackLane, x: LANE_CENTERS[fallbackLane], z: minZ - randZ - 48 };
  }

  function resetLevel() {
    phase = 'wakeIntro';
    phaseTimer = 0;
    totalTime = 0;
    fadeBlack = 0;
    flashWhite = 0;
    locationReveal = null;

    carX = 2.6;
    carY = 0;
    carVy = 0;
    carVx = 0;
    speed = 35;
    distance = 0;
    nitro = 100;
    nitroActive = false;
    nitroCooldown = 0;
    nitroBurnTime = 0;
    hits = 0;
    invulnTimer = 0;
    bustedMeter = 0;
    cashFound = 0;
    jumpsLanded = 0;
    nearMisses = 0;
    conesSmashed = 0;
    score = 0;
    shake = 0;
    toast = null;
    toastTimer = 0;
    sirenTimer = 0.6;
    completeReported = false;
    chopperActive = false;
    rampCalloutDone = false;
    sprintActive = false;
    spotX = 0;

    playerCar.group.position.set(carX, 0, 0);
    playerCar.group.rotation.set(0, 0, 0);
    escapeArch.visible = false;
    chopper.group.visible = false;
    spotDisc.visible = false;

    roadSegments.forEach((seg, i) => {
      seg.position.z = -i * SEG_LEN + SEG_LEN * 1.5;
    });

    // Park everything far away first so findSafeSpawn places each item cleanly without overlaps!
    traffic.forEach((t) => { t.z = 9999; });
    barriers.forEach((b) => { b.z = 9999; });
    spikes.forEach((s) => { s.z = 9999; });
    ramps.forEach((r) => { r.z = 9999; });
    boostPads.forEach((bp) => { bp.z = 9999; });
    cashPickups.forEach((c) => { c.z = 9999; c.collected = false; });
    repairs.forEach((r) => { r.z = 9999; });

    traffic.forEach((t, i) => {
      const sp = findSafeSpawn(-68 - i * 44, 16, t, 34, true, i % LANE_CENTERS.length);
      t.lane = sp.lane;
      t.z = sp.z;
      t.hitCooldown = 0;
      t.nearMissed = false;
      t.mesh.position.set(sp.x, 0, t.z);
    });
    barriers.forEach((b, i) => {
      const sp = findSafeSpawn(-108 - i * 74, 18, b, 34, true, (i * 2 + 1) % LANE_CENTERS.length);
      b.x = sp.x;
      b.z = sp.z;
      b.hitCooldown = 0;
      b.nearMissed = false;
      b.mesh.position.set(b.x, 0, b.z);
    });
    spikes.forEach((s, i) => {
      const sp = findSafeSpawn(-165 - i * 96, 18, s, 32, true, (i + 1) % LANE_CENTERS.length);
      s.x = sp.x;
      s.z = sp.z;
      s.cooldown = 0;
      s.mesh.position.set(s.x, 0, s.z);
    });
    ramps.forEach((r, i) => {
      const sp = findSafeSpawn(-142 - i * 116, 16, r, 32, false, (i * 3) % LANE_CENTERS.length);
      r.x = sp.x;
      r.z = sp.z;
      r.triggered = false;
      r.mesh.position.set(r.x, 0, r.z);
    });
    cones.forEach((c, i) => {
      c.flying = false;
      c.y = 0;
      c.vx = 0;
      c.vy = 0;
      c.vz = 0;
      c.x = i % 2 === 0 ? -10.1 : 10.1;
      c.z = -46 - i * 26;
      c.mesh.rotation.set(0, 0, 0);
      c.mesh.position.set(c.x, 0, c.z);
    });
    boostPads.forEach((bp, i) => {
      const sp = findSafeSpawn(-92 - i * 82, 16, bp, 30, false, (i + 2) % LANE_CENTERS.length);
      bp.x = sp.x;
      bp.z = sp.z;
      bp.cooldown = 0;
      bp.mesh.position.set(bp.x, 0, bp.z);
    });
    cashPickups.forEach((c, i) => {
      const sp = findSafeSpawn(-64 - i * 135, 16, c, 28, false, (i * 3) % LANE_CENTERS.length);
      c.x = sp.x;
      c.z = sp.z;
      c.collected = false;
      c.mesh.visible = true;
      c.mesh.position.set(c.x, 1.15, c.z);
    });
    repairs.forEach((r, i) => {
      const sp = findSafeSpawn(-225 - i * 185, 16, r, 28, false, (i * 2 + 1) % LANE_CENTERS.length);
      r.x = sp.x;
      r.z = sp.z;
      r.cooldown = 0;
      r.mesh.visible = true;
      r.mesh.position.set(r.x, 1.25, r.z);
    });
    cops.forEach((c, i) => {
      c.active = i < 3;
      c.rig.group.visible = c.active;
      c.zOffset = i < 3 ? 10.5 + i * 4.5 : 42;
      c.x = i === 0 ? -2.6 : i === 1 ? 2.8 : i === 2 ? 0 : -6.5;
      c.rig.group.position.set(c.x, 0, c.zOffset);
    });

    setActVisibility('chase');
    soundEngine.setAmbience('chase');
    soundEngine.setMuffled(0);
    showIntroLine(0);
  }

  const onKeyDown = (e: KeyboardEvent) => {
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && phase === 'wakeIntro') {
      advanceDialogue();
    }
    if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && phase === 'planeFlight' && barrelCooldown <= 0) {
      barrelTimer = 0.62;
      barrelCooldown = 1.65;
      flightInvuln = Math.max(flightInvuln, 0.72);
      soundEngine.playSfx('whoosh', 1.25, 0.72);
      showToast('EVASIVE ROLL!', 0.85);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  resetLevel();

  function triggerCrash(label: string) {
    if (invulnTimer > 0 || phase !== 'chase' || carY > 1.45) return;
    hits += 1;
    invulnTimer = 1.45;
    shake = 0.88;
    speed = Math.max(17, speed * 0.56);
    soundEngine.playSfx('crash', 0.96, 0.95);
    soundEngine.playSfx('siren', 1.12, 0.55);
    showToast(`${label} (${MAX_HITS - hits} hits left)`, 2.0);
    bustedMeter = Math.min(100, bustedMeter + 20);
    if (hits >= MAX_HITS) {
      phase = 'busted';
      phaseTimer = 0;
      soundEngine.playSfx('dramaticBoom', 0.85, 0.9);
    }
  }

  return {
    update: (dtRaw: number) => {
      const dt = Math.min(dtRaw, 0.05);
      elapsed += dt;
      phaseTimer += dt;
      if (phase === 'wakeIntro' || phase === 'chase' || phase === 'planeTakeoff' || phase === 'planeFlight') {
        totalTime += dt;
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) toast = null;
      }
      if (invulnTimer > 0) invulnTimer -= dt;
      if (flightInvuln > 0) flightInvuln -= dt;
      if (screechCooldown > 0) screechCooldown -= dt;
      shake = Math.max(0, shake - dt * 2.4);
      flashWhite = Math.max(0, flashWhite - dt * 2.2);

      if (dialogue) {
        dialogueElapsed += dt;
        if (dialogueElapsed >= dialogueDuration) {
          if (phase === 'wakeIntro') showIntroLine(introIdx + 1);
          else dialogue = null;
        }
      }

      // =====================================================================
      // ACT 1 UPDATE: VICE BOULEVARD POLICE CHASE
      // =====================================================================
      if (phase === 'wakeIntro' || phase === 'chase' || phase === 'escaped' || phase === 'busted') {
        let activeSpeed = speed;
        if (phase === 'wakeIntro') activeSpeed = 24;
        else if (phase === 'busted') activeSpeed = Math.max(0, speed * Math.max(0, 1 - phaseTimer * 1.4));
        else if (phase === 'escaped') activeSpeed = Math.max(16, speed * Math.max(0.45, 1 - phaseTimer * 0.25));

        let steerInput = 0;
        let braking = false;
        if (phase === 'chase') {
          if (keys.has('KeyA') || keys.has('ArrowLeft')) steerInput -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) steerInput += 1;
          const accel = keys.has('KeyW') || keys.has('ArrowUp');
          braking = keys.has('KeyS') || keys.has('ArrowDown');
          const wantNitro = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');

          if (nitroCooldown > 0) {
            nitroCooldown = Math.max(0, nitroCooldown - dt);
            nitroActive = false;
            nitroBurnTime = 0;
            nitro = Math.min(100, nitro + (100 / NITRO_COOLDOWN_SEC) * dt);
          } else if (wantNitro && nitro > 2) {
            if (!nitroActive) soundEngine.playSfx('boost', 1.0, 0.85);
            nitroActive = true;
            nitroBurnTime += dt;
            nitro = Math.max(0, nitro - 38 * dt);
            if (nitro <= 0) {
              nitroActive = false;
              nitroBurnTime = 0;
              nitroCooldown = NITRO_COOLDOWN_SEC;
              showToast('NITRO DEPLETED — COOLING DOWN', 1.4);
            }
          } else {
            if (nitroActive && nitroBurnTime >= 0.25) {
              nitroCooldown = NITRO_COOLDOWN_SEC;
            }
            nitroActive = false;
            nitroBurnTime = 0;
            nitro = Math.min(100, nitro + 12 * dt);
          }

          const targetSpeed = nitroActive ? 64 : braking ? 19 : accel ? 47 : 37;
          speed = THREE.MathUtils.lerp(speed, targetSpeed, dt * (nitroActive ? 3.5 : braking ? 4.2 : 2.1));
          activeSpeed = speed;

          carVx = THREE.MathUtils.lerp(carVx, steerInput * 17.2, dt * 8.0);
          carX += carVx * dt;
          if (carX < -ROAD_HALF_BOUND) {
            carX = -ROAD_HALF_BOUND;
            carVx = Math.max(0, carVx * -0.2);
            shake = Math.max(shake, 0.16);
          } else if (carX > ROAD_HALF_BOUND) {
            carX = ROAD_HALF_BOUND;
            carVx = Math.min(0, carVx * -0.2);
            shake = Math.max(shake, 0.16);
          }

          if (carY > 0 || carVy > 0) {
            carVy -= 26 * dt;
            carY += carVy * dt;
            if (carY <= 0) {
              carY = 0;
              carVy = 0;
              shake = Math.max(shake, 0.42);
              soundEngine.playSfx('crash', 0.72, 0.22);
            }
          }

          if (carY === 0 && Math.abs(steerInput) > 0.5 && Math.abs(carVx) > 10.5 && screechCooldown <= 0) {
            soundEngine.playSfx('tireScreech', 1.0, 0.16);
            screechCooldown = 2.2;
          }

          distance = Math.min(TARGET_DISTANCE, distance + activeSpeed * dt * 1.15);
          score += Math.round(activeSpeed * dt * (nitroActive ? 3.0 : carY > 0.4 ? 3.6 : 1.5));

          if (!chopperActive && distance >= 320) {
            chopperActive = true;
            chopper.group.visible = true;
            spotDisc.visible = true;
            soundEngine.playSfx('siren', 0.95, 0.45);
            setBannerLine('JADIH', 'Chopper just locked on! Stay out of the spotlight!', '#7dd3fc', 3.4);
            showToast('VCPD HELICOPTER INBOUND!', 2.4);
          }
          if (!rampCalloutDone && distance >= 700) {
            rampCalloutDone = true;
            setBannerLine('KYLEE', 'WAIT—why is there a STUNT RAMP in the middle of the highway?!', '#fda4af', 3.4);
            showToast('HIT STUNT RAMPS TO JUMP BARRIERS!', 2.4);
          }
          if (!sprintActive && distance >= 1120) {
            sprintActive = true;
            cops[3].active = true;
            cops[3].rig.group.visible = true;
            cops[3].zOffset = 28;
            soundEngine.playSfx('siren', 1.05, 0.5);
            setBannerLine('JADIH', '4th cruiser closing in! Punch it to the private airstrip!', '#7dd3fc', 3.2);
            showToast('FINAL SPRINT! 4 CRUISERS PURSUING!', 2.4);
          }

          let riskDelta = activeSpeed < 22 ? 22 : -14;
          if (chopperActive && Math.abs(carX - spotX) < 3.6 && carY < 1.2) riskDelta += 18;
          bustedMeter = THREE.MathUtils.clamp(bustedMeter + riskDelta * dt, 0, 100);
          if (bustedMeter >= 100) {
            phase = 'busted';
            phaseTimer = 0;
            soundEngine.playSfx('siren', 1.0, 0.55);
            soundEngine.playSfx('dramaticBoom', 0.85, 0.78);
          }

          void sirenTimer;

          const remaining = TARGET_DISTANCE - distance;
          if (remaining < 240) {
            escapeArch.visible = true;
            escapeArch.position.z = -remaining * 1.05;
          }

          if (distance >= TARGET_DISTANCE) {
            phase = 'escaped';
            phaseTimer = 0;
            nitroActive = false;
            carY = 0;
            carVy = 0;
            soundEngine.playSfx('checkpoint', 1.1, 0.85);
            setBannerLine('JADIH', "We lost 'em! Hang on — cutting straight to the private jet!", '#7dd3fc', 2.4);
            showToast('ESCAPED! HEADING TO THE AIRSTRIP!', 2.2);
          }
        } else if (phase === 'escaped') {
          carX = THREE.MathUtils.lerp(carX, 0, dt * 1.5);
          escapeArch.position.z += activeSpeed * dt;
          fadeBlack = phaseTimer > 1.75 ? Math.min(1, (phaseTimer - 1.75) / 0.55) : 0;
          if (phaseTimer > 2.35) {
            startPlaneTakeoff();
          }
        }

        playerCar.group.position.set(carX, carY, 0);
        playerCar.group.rotation.z = THREE.MathUtils.lerp(playerCar.group.rotation.z, -carVx * 0.011, dt * 10);
        playerCar.group.rotation.y = THREE.MathUtils.lerp(playerCar.group.rotation.y, -carVx * 0.014, dt * 10);
        playerCar.group.rotation.x = THREE.MathUtils.lerp(
          playerCar.group.rotation.x,
          carY > 0.05 ? THREE.MathUtils.clamp(carVy * 0.032, -0.22, 0.34) : 0,
          dt * 8
        );
        playerCar.steeringWheel.rotation.z = -carVx * 0.06;
        playerCar.frontWheelPivots.forEach((p) => (p.rotation.y = -carVx * 0.025));
        const wheelSpin = activeSpeed * dt * 2.1;
        playerCar.wheels.forEach((w) => (w.rotation.x -= wheelSpin));
        playerCar.exhaustGlows.forEach((fl) => {
          fl.visible = nitroActive;
          if (nitroActive) {
            const s = 0.85 + Math.sin(elapsed * 42) * 0.25;
            fl.scale.set(s, 0.9 + Math.random() * 0.5, s);
          }
        });
        playerCar.brakeLights.forEach((bl) => {
          (bl.material as THREE.MeshStandardMaterial).emissiveIntensity = braking ? 2.6 : 1.1;
        });

        jadih.animate(elapsed, phase === 'escaped' ? 'wave' : 'sit', 1.0);
        kylee.animate(elapsed, phase === 'wakeIntro' ? 'shock' : phase === 'escaped' || carY > 1.2 ? 'blessed' : 'sit', 1.0);

        if (chopperActive) {
          const hoverX = Math.sin(elapsed * 0.55) * 9.5 + carX * 0.3;
          const hoverY = phase === 'escaped' ? 32 : 16.5 + Math.sin(elapsed * 2.1) * 0.9;
          const hoverZ = phase === 'escaped' ? -40 : -14 + Math.cos(elapsed * 0.7) * 4;
          chopper.group.position.lerp(new THREE.Vector3(hoverX, hoverY, hoverZ), dt * 2.6);
          chopper.group.rotation.z = -Math.cos(elapsed * 0.55) * 0.16;
          chopper.group.rotation.x = 0.12;
          chopper.mainRotor.rotation.y += dt * 22;
          chopper.tailRotor.rotation.x += dt * 34;
          chopper.strobeMat.emissiveIntensity = Math.sin(elapsed * 12) > 0 ? 2.6 : 0.2;
          spotX = Math.sin(elapsed * 0.85) * 6.8 + carX * 0.25;
          chopper.spotlightCone.rotation.z = Math.atan2(spotX - chopper.group.position.x, hoverY);
          chopper.spotlightCone.rotation.x = -Math.atan2(-2 - chopper.group.position.z, hoverY);
          spotDisc.position.set(spotX, 0.06, -2);
          spotDisc.visible = phase === 'chase';
        }

        for (const seg of roadSegments) {
          seg.position.z += activeSpeed * dt;
          if (seg.position.z > SEG_LEN * 2.1) seg.position.z -= SEG_LEN * SEG_COUNT;
        }
        for (const t of traffic) {
          t.hitCooldown = Math.max(0, t.hitCooldown - dt);
          t.z += (activeSpeed - t.speed) * dt;
          if (t.z > 28) {
            const sp = findSafeSpawn(-255, 95, t, 34, true);
            t.z = sp.z;
            t.lane = sp.lane;
            t.speed = 13 + Math.random() * 7;
            t.nearMissed = false;
          }
          const tx = LANE_CENTERS[t.lane];
          t.mesh.position.set(tx, 0, t.z);
          if (phase === 'chase' && carY < 1.45) {
            if (Math.abs(t.z) < 4.1 && Math.abs(tx - carX) < 1.95) {
              t.hitCooldown = 1.2;
              triggerCrash('CLIPPED TRAFFIC!');
            } else if (!t.nearMissed && t.z > 2.0 && t.z < 5.5 && Math.abs(tx - carX) < 3.55 && activeSpeed > 32) {
              t.nearMissed = true;
              nearMisses += 1;
              score += 120;
              nitro = Math.min(100, nitro + 12);
              soundEngine.playSfx('whoosh', 1.15, 0.55);
              showToast('NEAR MISS! +120', 1.1);
            }
          }
        }
        const flashVal = Math.sin(elapsed * 14) > 0 ? 2.2 : 0.35;
        for (const b of barriers) {
          b.hitCooldown = Math.max(0, b.hitCooldown - dt);
          b.flasher.emissiveIntensity = flashVal;
          b.z += activeSpeed * dt;
          if (b.z > 24) {
            const sp = findSafeSpawn(-260, 110, b, 34, true);
            b.z = sp.z;
            b.x = sp.x;
            b.nearMissed = false;
          }
          b.mesh.position.set(b.x, 0, b.z);
          if (phase === 'chase' && carY < 1.5) {
            if (Math.abs(b.z) < 2.2 && Math.abs(b.x - carX) < b.width * 0.5 + 0.72) {
              b.hitCooldown = 1.2;
              triggerCrash('SMASHED ROADBLOCK!');
            } else if (!b.nearMissed && b.z > 2.0 && b.z < 5.2 && Math.abs(b.x - carX) < b.width * 0.5 + 2.1) {
              b.nearMissed = true;
              nearMisses += 1;
              score += 100;
            }
          }
        }
        for (const s of spikes) {
          s.cooldown = Math.max(0, s.cooldown - dt);
          s.z += activeSpeed * dt;
          if (s.z > 24) {
            const sp = findSafeSpawn(-265, 115, s, 32, true);
            s.z = sp.z;
            s.x = sp.x;
          }
          s.mesh.position.set(s.x, 0, s.z);
          if (phase === 'chase' && carY < 0.45 && s.cooldown <= 0 && Math.abs(s.z) < 1.8 && Math.abs(s.x - carX) < s.width * 0.5 + 0.55) {
            s.cooldown = 1.6;
            speed = Math.max(15, speed * 0.62);
            bustedMeter = Math.min(100, bustedMeter + 16);
            shake = Math.max(shake, 0.55);
            soundEngine.playSfx('tireScreech', 1.2, 0.85);
            showToast('SPIKE STRIP! SLOWED!', 1.5);
          }
        }
        for (const r of ramps) {
          r.z += activeSpeed * dt;
          if (r.z > 28) {
            const sp = findSafeSpawn(-290, 120, r, 32, false);
            r.z = sp.z;
            r.x = sp.x;
            r.triggered = false;
          }
          r.mesh.position.set(r.x, 0, r.z);
          if (phase === 'chase' && !r.triggered && carY < 0.8 && Math.abs(r.z) < 4.2 && Math.abs(r.x - carX) < 2.2) {
            r.triggered = true;
            carVy = 14.5;
            carY = 0.25;
            speed = Math.min(64, speed + 10);
            nitro = Math.min(100, nitro + 28);
            jumpsLanded += 1;
            score += 400;
            soundEngine.playSfx('boost', 1.2, 0.9);
            showToast('STUNT JUMP! +400', 1.8);
          }
        }
        for (const c of cones) {
          if (c.flying) {
            c.vy -= 24 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.z += (c.vz + activeSpeed * 0.3) * dt;
            c.mesh.rotation.x += c.rx * dt;
            c.mesh.rotation.z += c.rz * dt;
            if (c.y < -1 || c.z > 32) {
              c.flying = false;
              c.y = 0;
              c.z = -255 - Math.random() * 90;
              c.x = Math.random() > 0.5 ? -10.1 : 10.1;
              c.mesh.rotation.set(0, 0, 0);
            }
          } else {
            c.z += activeSpeed * dt;
            if (c.z > 24) {
              c.z = -255 - Math.random() * 90;
              c.x = Math.random() > 0.5 ? -10.1 : 10.1;
            }
            if (phase === 'chase' && carY < 0.7 && Math.abs(c.z) < 2.2 && Math.abs(c.x - carX) < 1.35) {
              c.flying = true;
              c.vx = (c.x - carX) * 6 + (Math.random() - 0.5) * 6;
              c.vy = 11 + Math.random() * 5;
              c.vz = -18;
              c.rx = 10 + Math.random() * 8;
              c.rz = (Math.random() - 0.5) * 14;
              conesSmashed += 1;
              score += 25;
            }
          }
          c.mesh.position.set(c.x, c.y, c.z);
        }
        for (const bp of boostPads) {
          bp.cooldown = Math.max(0, bp.cooldown - dt);
          bp.z += activeSpeed * dt;
          if (bp.z > 24) {
            const sp = findSafeSpawn(-260, 85, bp, 30, false);
            bp.z = sp.z;
            bp.x = sp.x;
          }
          bp.mesh.position.set(bp.x, 0, bp.z);
          if (phase === 'chase' && bp.cooldown <= 0 && carY < 0.6 && Math.abs(bp.z) < 3.4 && Math.abs(bp.x - carX) < 2.15) {
            bp.cooldown = 1.5;
            nitro = Math.min(100, nitro + 36);
            speed = Math.min(64, speed + 14);
            score += 150;
            soundEngine.playSfx('boost', 1.12, 0.8);
            showToast('TURBO BOOST! +36 NITRO', 1.3);
          }
        }
        for (const c of cashPickups) {
          c.z += activeSpeed * dt;
          if (c.z > 22 && !c.collected && distance < TARGET_DISTANCE - 140) {
            const sp = findSafeSpawn(-245, 120, c, 28, false);
            c.z = sp.z;
            c.x = sp.x;
          }
          c.mesh.position.set(c.x, 1.15 + Math.sin(elapsed * 4 + c.x) * 0.18, c.z);
          c.mesh.rotation.y += dt * 2.4;
          if (phase === 'chase' && !c.collected && Math.abs(c.z) < 2.8 && Math.abs(c.x - carX) < 2.1) {
            c.collected = true;
            c.mesh.visible = false;
            cashFound += 1;
            nitro = Math.min(100, nitro + 22);
            score += 250;
            soundEngine.playSfx('collect', 1.0 + cashFound * 0.04, 0.78);
            showToast(`VICE CASH ${cashFound}/${TOTAL_CASH}`, 1.2);
          }
        }
        for (const r of repairs) {
          r.cooldown = Math.max(0, r.cooldown - dt);
          r.z += activeSpeed * dt;
          if (r.z > 24) {
            const sp = findSafeSpawn(-310, 120, r, 28, false);
            r.z = sp.z;
            r.x = sp.x;
            r.mesh.visible = hits > 0;
          }
          r.mesh.position.set(r.x, 1.25 + Math.sin(elapsed * 3.6 + r.x) * 0.18, r.z);
          r.mesh.rotation.y += dt * 2.1;
          if (phase === 'chase' && r.cooldown <= 0 && hits > 0 && Math.abs(r.z) < 2.9 && Math.abs(r.x - carX) < 2.1) {
            r.cooldown = 3.0;
            r.mesh.visible = false;
            hits = Math.max(0, hits - 1);
            bustedMeter = Math.max(0, bustedMeter - 20);
            soundEngine.playSfx('impressChime', 1.15, 0.75);
            showToast(`CAR REPAIRED! HULL ${MAX_HITS - hits}/${MAX_HITS}`, 1.8);
          }
        }

        const strobe = Math.sin(elapsed * 16) > 0;
        copBounce.color.setHex(strobe ? 0xff2255 : 0x2299ff);
        copBounce.position.set(carX, 2.8, 9.5);
        cops.forEach((c, idx) => {
          if (!c.active) return;
          c.rig.redMat.emissiveIntensity = strobe ? 2.6 : 0.2;
          c.rig.blueMat.emissiveIntensity = strobe ? 0.2 : 2.6;
          const speedClose = Math.max(0, (38 - activeSpeed) * 0.18);
          const baseZ = phase === 'escaped'
            ? 28 + idx * 9
            : phase === 'busted'
            ? 5.8 + idx * 2.6
            : 10.2 + idx * 4.2 - speedClose - (nitroActive ? -3.4 : 0) + (bustedMeter / 100) * -4.2;
          c.zOffset = THREE.MathUtils.lerp(c.zOffset, baseZ, dt * 3.2);
          const weave = Math.sin(elapsed * 1.6 + c.phase) * 0.85;
          const wantX = THREE.MathUtils.clamp(carX + c.targetLaneOffset + weave, -ROAD_HALF_BOUND, ROAD_HALF_BOUND);
          c.x = THREE.MathUtils.lerp(c.x, wantX, dt * 2.9);
          c.rig.group.position.set(c.x, 0, c.zOffset);
          c.rig.group.rotation.y = (wantX - c.x) * -0.08;
          c.rig.wheels.forEach((w) => (w.rotation.x -= wheelSpin));
        });

        sunKey.position.set(carX + 38, 42, -32);
        sunKey.target.position.set(carX, 0, 0);

        const jx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
        const jy = shake > 0 ? (Math.random() - 0.5) * shake * 0.7 : 0;
        if (phase === 'wakeIntro') {
          const sw = Math.sin(elapsed * 0.65) * 0.72;
          const push = Math.min(1, phaseTimer / 4.5);
          tmpCamTarget.set(carX + THREE.MathUtils.lerp(1.45, 0.75, push) + sw, THREE.MathUtils.lerp(2.05, 2.5, push), THREE.MathUtils.lerp(-3.8, -4.9, push));
          tmpLookTarget.set(carX + 0.05, 1.38, 0.25);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 5.2));
          camera.lookAt(tmpLookTarget);
          camera.fov = THREE.MathUtils.lerp(camera.fov, THREE.MathUtils.lerp(38, 48, push), dt * 4);
          camera.updateProjectionMatrix();
        } else if (phase === 'chase') {
          const targetFov = nitroActive ? 68 : carY > 0.5 ? 64 : 54 + Math.max(0, (activeSpeed - 30) * 0.22);
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 5);
          camera.updateProjectionMatrix();
          tmpCamTarget.set(carX * 0.78 + jx, 4.35 + carY * 0.55 + jy, 9.8 + (nitroActive ? 0.9 : 0) + carY * 0.5);
          tmpLookTarget.set(carX * 0.92, 1.45 + carY * 0.4, -18);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 6.5));
          camera.lookAt(tmpLookTarget);
        } else if (phase === 'escaped') {
          const ang = phaseTimer * 0.45 + 0.55;
          tmpCamTarget.set(carX + Math.sin(ang) * 7.8, 3.1, Math.cos(ang) * 7.8);
          tmpLookTarget.set(carX, 1.35, 0.1);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 3.5));
          camera.lookAt(tmpLookTarget);
        } else {
          tmpCamTarget.set(carX + 4.8, 2.4, 8.6);
          tmpLookTarget.set(carX, 1.1, 1.2);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 3.2));
          camera.lookAt(tmpLookTarget);
        }

        postFx.setGrade({
          dreamAmount: 0,
          bloomStrength: nitroActive ? 0.075 : 0.05,
          bloomThreshold: 1.5,
          bloomRadius: 0.22,
          saturation: nitroActive ? 1.24 : 1.18,
          contrast: 1.06,
          vignette: phase === 'busted' ? 0.45 : nitroActive ? 0.32 : 0.2,
          tint: new THREE.Color(strobe ? 0xffc6da : 0xbae6fd),
          tintStrength: 0.05,
        });
      }

      // =====================================================================
      // ACT 2 UPDATE: PRIVATE JET TAKEOFF, DOGFIGHT & CRASH
      // =====================================================================
      else if (phase === 'planeTakeoff' || phase === 'planeFlight' || phase === 'planeCrash') {
        const jetSpeed = phase === 'planeTakeoff' ? 70 + phaseTimer * 18 : 112;
        foamStripes.forEach((f) => {
          f.position.z += jetSpeed * dt;
          if (f.position.z > 140) f.position.z -= 440;
        });
        clouds.forEach((c) => {
          c.position.z += (jetSpeed * 0.48) * dt;
          if (c.position.z > 90) c.position.z -= 450;
        });
        privateJet.navStrobes.emissiveIntensity = Math.sin(elapsed * 10) > 0.2 ? 2.2 : 0.2;
        const flScale = 0.85 + Math.sin(elapsed * 48) * 0.22 + (barrelTimer > 0 ? 0.55 : 0);
        privateJet.leftFlame.scale.set(1, flScale, 1);
        privateJet.rightFlame.scale.set(1, flScale, 1);

        // Animate smoke & fire particles
        for (const p of smokePool) {
          if (!p.mesh.visible) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.mesh.visible = false;
            continue;
          }
          p.mesh.position.addScaledVector(p.vel, dt);
          const s = 0.9 + (p.life / p.maxLife) * p.growRate;
          p.mesh.scale.setScalar(s);
        }

        if (blastTimer > 0) {
          blastTimer -= dt;
          blastMesh.scale.setScalar(1.2 + (0.75 - blastTimer) * 14);
          (blastMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, blastTimer / 0.75);
          if (blastTimer <= 0) blastMesh.visible = false;
        }

        if (phase === 'planeTakeoff') {
          fadeBlack = Math.max(0, 1 - phaseTimer / 0.55);
          runwayGroup.position.z += (52 + phaseTimer * 24) * dt;

          if (phaseTimer < 2.2) {
            planeY = 1.85;
            privateJet.group.rotation.x = 0;
          } else {
            const liftT = (phaseTimer - 2.2) / 3.8;
            planeY = 1.85 + Math.pow(Math.min(1.1, liftT), 1.6) * 20;
            privateJet.group.rotation.x = THREE.MathUtils.lerp(privateJet.group.rotation.x, 0.22, dt * 2.5);
          }
          privateJet.group.position.set(0, planeY, 0);

          if (takeoffLineStep === 0 && phaseTimer > 2.3) {
            takeoffLineStep = 1;
            setBannerLine('KYLEE', "WAIT—do you even know how to fly a private jet?!", '#fda4af', 2.2);
          } else if (takeoffLineStep === 1 && phaseTimer > 4.2) {
            takeoffLineStep = 2;
            setBannerLine('JADIH', 'How hard can it be?! Oh no... fighter jets on our tail!', '#7dd3fc', 2.4);
            soundEngine.playSfx('missileLock', 1.0, 0.7);
            fighters.forEach((f, idx) => {
              f.rig.group.visible = true;
              f.rig.group.position.set(idx === 0 ? -42 : 42, 26, 145);
            });
          }
          if (takeoffLineStep === 2) {
            fighters.forEach((f, idx) => {
              f.rig.group.position.lerp(new THREE.Vector3(idx === 0 ? -18 : 18, 24 + idx * 2, 88 + idx * 10), dt * 2.0);
              f.rig.flames.forEach((fl) => fl.scale.set(1, 0.9 + Math.random() * 0.4, 1));
            });
          }

          // Dramatic runway camera that turns around ahead of the jet to face the chasing fighters behind!
          const pan = Math.min(1, phaseTimer / 6.0);
          const easePan = pan * pan * (3 - 2 * pan);
          tmpCamTarget.set(
            THREE.MathUtils.lerp(16.5, 0.0, easePan),
            THREE.MathUtils.lerp(2.8, planeY + 4.8, easePan),
            THREE.MathUtils.lerp(9.5, -18.5, easePan)
          );
          tmpLookTarget.set(0, planeY + 0.8, THREE.MathUtils.lerp(-14, 34, easePan));
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 5.0));
          camera.lookAt(tmpLookTarget);
          camera.fov = THREE.MathUtils.lerp(camera.fov, THREE.MathUtils.lerp(42, 56, easePan), dt * 3.5);
          camera.updateProjectionMatrix();

          if (phaseTimer >= 6.4) {
            startPlaneFlight();
          }
        } else if (phase === 'planeFlight') {
          fadeBlack = 0;
          flightTimer += dt;
          if (barrelCooldown > 0) barrelCooldown -= dt;
          if (barrelTimer > 0) barrelTimer = Math.max(0, barrelTimer - dt);

          jetSfxTimer -= dt;
          if (jetSfxTimer <= 0) {
            soundEngine.playSfx('jetEngine', 1.0, 0.16);
            jetSfxTimer = 4.6;
          }

          // Camera is ahead of the nose looking BACK (+Z) at the pursuing fighters,
          // so screen-left is +X and screen-right is -X.
          let ix = 0;
          let iy = 0;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) ix += 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) ix -= 1;
          if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;

          const dodgeSpeed = barrelTimer > 0 ? 38 : 26;
          planeVx = THREE.MathUtils.lerp(planeVx, ix * dodgeSpeed, dt * 6.5);
          planeVy = THREE.MathUtils.lerp(planeVy, iy * (dodgeSpeed * 0.72), dt * 6.5);
          planeX = THREE.MathUtils.clamp(planeX + planeVx * dt, -FLIGHT_X_BOUND, FLIGHT_X_BOUND);
          planeY = THREE.MathUtils.clamp(planeY + planeVy * dt, FLIGHT_Y_MIN, FLIGHT_Y_MAX);

          privateJet.group.position.set(planeX, planeY, 0);
          const targetRoll = barrelTimer > 0 ? (1 - barrelTimer / 0.62) * Math.PI * 2 * (ix >= 0 ? 1 : -1) : -planeVx * 0.025;
          privateJet.group.rotation.z = barrelTimer > 0 ? targetRoll : THREE.MathUtils.lerp(privateJet.group.rotation.z, targetRoll, dt * 7);
          privateJet.group.rotation.x = THREE.MathUtils.lerp(privateJet.group.rotation.x, planeVy * 0.018, dt * 7);
          privateJet.group.rotation.y = THREE.MathUtils.lerp(privateJet.group.rotation.y, planeVx * 0.008, dt * 6);

          score += Math.round(dt * 48);

          // Damage smoke when hull drops below 60
          if (planeHull < 60) {
            crashSmokeTimer -= dt;
            if (crashSmokeTimer <= 0) {
              crashSmokeTimer = 0.09;
              privateJet.damageAnchor.getWorldPosition(tmpWorld);
              spawnSmoke(tmpWorld, planeHull < 35 && Math.random() > 0.45, 0.75);
            }
          }

          // Wave escalation for fighters pursuing from BEHIND (+Z, noses facing -Z at our tail)
          const wave2 = flightTimer >= 9;
          const wave3 = flightTimer >= 19;
          fighters.forEach((f, idx) => {
            const ampX = wave3 ? 16 : 21;
            const targetFx = Math.sin(elapsed * (wave3 ? 1.15 : 0.78) + f.phase) * ampX + (idx === 0 ? -6 : 6);
            const targetFy = 21 + Math.cos(elapsed * 0.92 + f.phase) * 7.5;
            const targetFz = wave3 ? 66 + idx * 8 : 84 + idx * 10;
            f.x = THREE.MathUtils.lerp(f.x, targetFx, dt * 2.1);
            f.y = THREE.MathUtils.lerp(f.y, targetFy, dt * 2.1);
            f.z = THREE.MathUtils.lerp(f.z, targetFz, dt * 2.0);
            f.rig.group.position.set(f.x, f.y, f.z);
            f.rig.group.rotation.z = Math.cos(elapsed * 0.8 + f.phase) * 0.42;
            f.rig.flames.forEach((fl) => fl.scale.set(1, 0.9 + Math.random() * 0.45, 1));

            f.flashTimer = Math.max(0, f.flashTimer - dt);
            f.rig.muzzleFlash.visible = f.flashTimer > 0;

            f.fireTimer -= dt;
            if (f.fireTimer <= 0 && !doomedMissileFired) {
              const rate = wave3 ? 0.58 : wave2 ? 0.86 : 1.18;
              f.fireTimer = rate + Math.random() * 0.35;
              f.flashTimer = 0.08;
              fireBullet(
                new THREE.Vector3(f.x, f.y - 0.2, f.z - 5),
                new THREE.Vector3(planeX, planeY, 0)
              );
            }
          });

          // Launch periodic homing missiles from wave 2 onward
          if (wave2 && !doomedMissileFired) {
            missileWaveCooldown -= dt;
            if (missileWaveCooldown <= 0) {
              missileWaveCooldown = wave3 ? 3.2 : 4.6;
              const f = fighters[Math.floor(Math.random() * fighters.length)];
              fireMissile(new THREE.Vector3(f.x, f.y - 0.5, f.z - 4), false);
            }
          }

          // Scripted final shoot-down missile when finale peaks (or if hull <= 0)
          if (!doomedMissileFired && (flightTimer >= FLIGHT_MAX_TIME || planeHull <= 0)) {
            doomedMissileFired = true;
            if (planeHull <= 0) {
              triggerPlaneShootDown();
            } else {
              fireMissile(new THREE.Vector3(fighters[0].x, fighters[0].y, fighters[0].z - 5), true);
            }
          }

          // Update bullets (flying from +Z behind toward -Z past the camera)
          for (const b of bullets) {
            if (!b.active) continue;
            b.life += dt;
            b.pos.addScaledVector(b.vel, dt);
            b.mesh.position.copy(b.pos);
            if (Math.abs(b.pos.z) < 3.6 && Math.hypot(b.pos.x - planeX, b.pos.y - planeY) < 2.8) {
              b.active = false;
              b.mesh.visible = false;
              if (flightInvuln <= 0) {
                planeHull = Math.max(0, planeHull - 10);
                flightInvuln = 0.45;
                shake = Math.max(shake, 0.55);
                soundEngine.playSfx('crash', 1.25, 0.58);
                showToast(`HIT! HULL ${planeHull}%`, 1.0);
              }
            } else if (b.pos.z < -26 || b.life > 3.5) {
              b.active = false;
              b.mesh.visible = false;
              bulletsDodged += 1;
            }
          }

          // Update homing missiles (flying from +Z behind toward -Z at the private jet)
          for (const m of missiles) {
            if (!m.active) continue;
            m.life += dt;
            const steerGain = m.doomed ? 5.8 : 2.15;
            const dx = planeX - m.pos.x;
            const dy = planeY - m.pos.y;
            const targetVx = THREE.MathUtils.clamp(dx * steerGain, -36, 36);
            const targetVy = THREE.MathUtils.clamp(dy * steerGain, -30, 30);
            m.vel.x = THREE.MathUtils.lerp(m.vel.x, targetVx, dt * (m.doomed ? 6.5 : 2.6));
            m.vel.y = THREE.MathUtils.lerp(m.vel.y, targetVy, dt * (m.doomed ? 6.5 : 2.6));
            m.pos.addScaledVector(m.vel, dt);
            m.rig.group.position.copy(m.pos);
            m.rig.group.lookAt(m.pos.x - m.vel.x, m.pos.y - m.vel.y, m.pos.z - m.vel.z);
            m.rig.exhaust.scale.set(1, 0.8 + Math.random() * 0.5, 1);

            if (Math.random() > 0.35) spawnSmoke(m.pos, false, 0.35);

            const hitRad = m.doomed ? 4.4 : 3.2;
            if (Math.abs(m.pos.z) < 4.5 && Math.hypot(m.pos.x - planeX, m.pos.y - planeY) < hitRad) {
              m.active = false;
              m.rig.group.visible = false;
              if (m.doomed) {
                triggerPlaneShootDown();
              } else if (flightInvuln <= 0) {
                planeHull = Math.max(0, planeHull - 24);
                flightInvuln = 0.8;
                shake = Math.max(shake, 0.9);
                blastTimer = 0.45;
                blastMesh.visible = true;
                blastMesh.position.set(planeX, planeY, 0);
                blastMesh.scale.setScalar(1.0);
                soundEngine.playSfx('dramaticBoom', 1.1, 0.72);
                showToast(`MISSILE IMPACT! HULL ${planeHull}%`, 1.4);
              }
            } else if (m.pos.z < -26 || m.life > 5.0) {
              m.active = false;
              m.rig.group.visible = false;
              missilesDodged += 1;
              score += 180;
              if (m.doomed) triggerPlaneShootDown();
            }
          }

          const jx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
          const jy = shake > 0 ? (Math.random() - 0.5) * shake * 0.7 : 0;
          tmpCamTarget.set(planeX * 0.78 + jx, planeY + 4.8 + jy, -18.5 - (barrelTimer > 0 ? 2.4 : 0));
          tmpLookTarget.set(planeX * 0.88, planeY + 0.6, 36);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 6));
          camera.lookAt(tmpLookTarget);
          camera.fov = THREE.MathUtils.lerp(camera.fov, barrelTimer > 0 ? 64 : 56, dt * 5);
          camera.updateProjectionMatrix();
        } else if (phase === 'planeCrash') {
          crashSpin += dt * 4.4;
          crashVy -= 14 * dt;
          planeY += crashVy * dt;
          planeX += Math.sin(phaseTimer * 2.2) * 8 * dt;
          privateJet.group.position.set(planeX, Math.max(0, planeY), 0);
          privateJet.group.rotation.x = THREE.MathUtils.lerp(privateJet.group.rotation.x, -0.78, dt * 2.6);
          privateJet.group.rotation.z = crashSpin * 0.85;
          shake = Math.max(shake, 0.42);

          crashSmokeTimer -= dt;
          if (crashSmokeTimer <= 0) {
            crashSmokeTimer = 0.04;
            privateJet.damageAnchor.getWorldPosition(tmpWorld);
            spawnSmoke(tmpWorld, Math.random() > 0.35, 1.3);
          }

          const jx = (Math.random() - 0.5) * shake;
          const jy = (Math.random() - 0.5) * shake * 0.6;
          tmpCamTarget.set(planeX + 12 + jx, Math.max(3.5, planeY + 6.5) + jy, -18);
          tmpLookTarget.set(planeX, Math.max(0.5, planeY), 0);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 5.2));
          camera.lookAt(tmpLookTarget);

          // INSTANT HARD CUT TO PITCH BLACK the exact moment the plane hits the water!
          if (planeY <= 0.4) {
            phase = 'blackout';
            phaseTimer = 0;
            fadeBlack = 1.0;
            flashWhite = 0;
            dialogue = null;
            toast = null;
            soundEngine.setAmbience('none');
            soundEngine.playSfx('waterSplash', 0.95, 1.0);
            soundEngine.playSfx('dramaticBoom', 0.68, 0.85);
          }
        }

        postFx.setGrade({
          dreamAmount: 0,
          bloomStrength: 0.05,
          bloomThreshold: 1.5,
          bloomRadius: 0.22,
          saturation: 1.15,
          contrast: 1.06,
          vignette: phase === 'planeCrash' ? 0.46 : planeHull < 40 ? 0.32 : 0.18,
          tint: new THREE.Color(phase === 'planeCrash' ? 0xffb38a : 0xffedd5),
          tintStrength: 0.04,
        });
      }

      // =====================================================================
      // ACT 3 UPDATE: BLACKOUT -> BAHAMAS BEACH WAKE -> MASSIVE ZOOM-OUT
      // =====================================================================
      else if (phase === 'blackout') {
        fadeBlack = 1.0;
        if (phaseTimer > 1.0) {
          soundEngine.setAmbience('ocean');
        }
        if (phaseTimer > 2.2) {
          phase = 'beachWake';
          phaseTimer = 0;
          setActVisibility('bahamas');
          soundEngine.setAmbience('ocean');
          kyleeBeach.setExpression('shock');
          camera.position.set(5.4, 2.7, 68.5);
          camera.lookAt(4.0, 1.55, 62.0);
          camera.fov = 48;
          camera.updateProjectionMatrix();
        }
      } else if (phase === 'beachWake' || phase === 'bahamasZoomOut' || phase === 'complete') {
        // Gentle swaying tropical palms & pulsing shoreline foam
        const foamPulse = 1 + Math.sin(elapsed * 1.45) * 0.025;
        foamRing.scale.set(1.22 * foamPulse, 0.82 * foamPulse, 1);
        bahamasPalms.forEach((p, idx) => {
          p.rotation.z = Math.sin(elapsed * 0.9 + idx * 1.1) * 0.032;
        });

        if (phase === 'beachWake') {
          fadeBlack = Math.max(0, 1 - phaseTimer / 1.35);
          kyleeBeach.animate(elapsed, phaseTimer < 2.2 ? 'shock' : 'wave', 0.85);
          if (phaseTimer > 1.4 && !dialogue) {
            setBannerLine('KYLEE', '...Wait. Am I alive? ...Where am I?', '#fda4af', 3.4);
          }

          tmpCamTarget.set(5.8 + Math.sin(phaseTimer * 0.4) * 1.8, 2.7, 70.5);
          tmpLookTarget.set(3.8, 1.55, 61.5);
          camera.position.lerp(tmpCamTarget, Math.min(1, dt * 2.5));
          camera.lookAt(tmpLookTarget);

          if (phaseTimer > 5.2) {
            phase = 'bahamasZoomOut';
            phaseTimer = 0;
            dialogue = null;
            soundEngine.playSfx('bahamasVictory', 1.0, 0.85);
          }
        } else if (phase === 'bahamasZoomOut') {
          fadeBlack = 0;
          kyleeBeach.animate(elapsed, 'blessed', 0.9);
          // Massive aerial pull-out revealing the huge turquoise Bahamas island & surrounding cays!
          const t = Math.min(1, phaseTimer / 6.8);
          const ease = 1 - Math.pow(1 - t, 3);
          const camX = THREE.MathUtils.lerp(5.8, -155, ease);
          const camY = THREE.MathUtils.lerp(2.7, 380, ease);
          const camZ = THREE.MathUtils.lerp(70.5, 560, ease);
          camera.position.set(camX, camY, camZ);
          camera.lookAt(0, THREE.MathUtils.lerp(1.4, 0, ease), THREE.MathUtils.lerp(60.0, 0, ease));
          camera.fov = THREE.MathUtils.lerp(48, 52, ease);
          camera.updateProjectionMatrix();

          const revealOp = phaseTimer > 2.6 ? Math.min(1, (phaseTimer - 2.6) / 1.2) : 0;
          locationReveal = revealOp > 0.01 ? { text: 'THE BAHAMAS', opacity: revealOp } : null;

          if (phaseTimer > 8.6) {
            locationReveal = null;
            phase = 'complete';
            phaseTimer = 0;
            if (!completeReported) {
              completeReported = true;
              score += 2200 + (MAX_HITS - hits) * 350 + jumpsLanded * 200 + missilesDodged * 180;
              opts.onComplete({
                score,
                completionTime: totalTime,
                collectiblesFound: cashFound,
                collectiblesTotal: TOTAL_CASH,
              });
            }
          }
        } else {
          // Hold sweeping aerial view over the huge island behind completion card
          const ang = elapsed * 0.06;
          camera.position.set(Math.sin(ang) * 560, 360, Math.cos(ang) * 560);
          camera.lookAt(0, 0, 0);
        }

        postFx.setGrade({
          dreamAmount: 0,
          bloomStrength: 0.05,
          bloomThreshold: 1.5,
          bloomRadius: 0.22,
          saturation: 1.22,
          contrast: 1.05,
          vignette: 0.1,
          tint: new THREE.Color(0xe0f7ff),
          tintStrength: 0.04,
        });
      }

      postFx.render(elapsed);

      const rem = Math.max(0, Math.round(TARGET_DISTANCE - distance));
      const mph = Math.round(
        (phase === 'planeFlight' || phase === 'planeTakeoff' ? 320 + flightTimer * 4 : speed * 2.15)
      );
      const flightLeft = Math.max(0, Math.ceil(FLIGHT_MAX_TIME - flightTimer));

      opts.onHud({
        phase,
        phaseLabel:
          phase === 'wakeIntro'
            ? 'Vice Boulevard — Wake Up'
            : phase === 'chase'
            ? `${sprintActive ? 'FINAL SPRINT' : chopperActive ? 'CHOPPER LOCK' : 'VCPD PURSUIT'} · ${mph} MPH`
            : phase === 'escaped'
            ? 'Airstrip Reached!'
            : phase === 'planeTakeoff'
            ? 'Private Jet Takeoff'
            : phase === 'planeFlight'
            ? `FIGHTER INTERCEPT · ${mph} KTS`
            : phase === 'planeCrash'
            ? 'MAYDAY!'
            : phase === 'busted'
            ? 'Busted'
            : phase === 'blackout' || phase === 'beachWake' || phase === 'bahamasZoomOut'
            ? ''
            : 'Chapter One Complete',
        objective:
          phase === 'chase'
            ? `Reach the airstrip (${rem}m left) · Dodge roadblocks, spikes & chopper spotlight`
            : phase === 'planeFlight'
            ? `Dodge bullets & homing missiles! (${flightLeft}s)`
            : '',
        objectives:
          phase === 'chase'
            ? [
                {
                  id: 'distance',
                  label: 'Airstrip Escape',
                  done: distance >= TARGET_DISTANCE,
                  progress: `${Math.round(distance)}/${TARGET_DISTANCE}m`,
                },
                {
                  id: 'hull',
                  label: 'Car Integrity',
                  done: false,
                  progress: `${MAX_HITS - hits}/${MAX_HITS}`,
                },
              ]
            : phase === 'planeFlight'
            ? [
                {
                  id: 'evade',
                  label: 'Outrun Interceptors',
                  done: false,
                  progress: `${flightLeft}s`,
                },
                {
                  id: 'jetHull',
                  label: 'Jet Integrity',
                  done: false,
                  progress: `${Math.max(0, Math.round(planeHull))}%`,
                },
              ]
            : undefined,
        collectibles: phase === 'chase' || phase === 'wakeIntro' ? { label: 'Vice Cash', found: cashFound, total: TOTAL_CASH } : null,
        meters:
          phase === 'chase'
            ? [
                {
                  label:
                    nitroCooldown > 0
                      ? `Nitro Cooldown · ${nitroCooldown.toFixed(1)}s`
                      : nitroActive
                      ? 'Nitro Boost ACTIVE'
                      : 'Nitro Boost READY',
                  value: nitroCooldown > 0 ? (1 - nitroCooldown / NITRO_COOLDOWN_SEC) * 100 : nitro,
                  max: 100,
                  color: nitroCooldown > 0 ? '#f59e0b' : nitroActive ? '#67e8f9' : '#22d3ee',
                },
                ...(bustedMeter > 6 ? [{ label: 'Caught Risk', value: bustedMeter, max: 100, color: '#ef4444' }] : []),
              ]
            : phase === 'planeFlight'
            ? [
                { label: 'Jet Hull', value: planeHull, max: 100, color: planeHull < 35 ? '#ef4444' : '#38bdf8' },
                { label: 'Roll Charge', value: Math.max(0, (1 - barrelCooldown / 1.65) * 100), max: 100, color: '#fbbf24' },
              ]
            : undefined,
        score,
        elapsedTime: totalTime,
        checkpointToast: phase === 'blackout' || phase === 'beachWake' || phase === 'bahamasZoomOut' ? null : toast,
        controlsHint:
          phase === 'chase'
            ? 'A/D or ←/→ Steer · W/S Speed · Space/Shift Nitro Boost'
            : phase === 'planeFlight'
            ? 'WASD / Arrows Fly · Space / Shift Evasive Barrel Roll'
            : undefined,
        dialogue: dialogue
          ? {
              ...dialogue,
              progress: dialogueDuration > 0 ? Math.min(1, dialogueElapsed / dialogueDuration) : 1,
              canAdvance: phase === 'wakeIntro',
            }
          : null,
        skipPrompt: phase === 'wakeIntro',
        letterbox: phase === 'planeTakeoff' || phase === 'planeCrash' || phase === 'beachWake' || phase === 'bahamasZoomOut',
        fadeBlack,
        flashWhite,
        locationReveal,
        vignetteStrength: phase === 'busted' ? 0.55 : phase === 'planeCrash' ? 0.45 : hits >= MAX_HITS - 1 && phase === 'chase' ? 0.28 : 0,
        banner:
          phase === 'busted'
            ? {
                eyebrow: 'CHASE FAILED',
                title: 'BUSTED!',
                subtitle: 'The Vice City cops boxed you in. Stay out of the spotlight and hit ramps to clear roadblocks!',
                tone: 'miss',
                showMenuButton: true,
                primaryLabel: 'Retry Level',
                stats: {
                  completionTime: totalTime,
                  score,
                  objectivesCompleted: 0,
                  objectivesTotal: 2,
                  collectiblesFound: cashFound,
                  collectiblesTotal: TOTAL_CASH,
                  extraLabel: 'Distance',
                  extraValue: `${Math.round(distance)}/${TARGET_DISTANCE}m`,
                },
              }
            : phase === 'complete'
            ? {
                eyebrow: 'THE BAHAMAS',
                title: 'CHAPTER ONE COMPLETE',
                subtitle: 'A pigeon, Joe in his Skims, 4 police cruisers, fighter jets, and a crashed private jet — somehow Kylee landed in paradise... or did she?',
                tone: 'finale',
                showMenuButton: true,
                secondaryLabel: 'Replay Level 3',
                stats: {
                  completionTime: totalTime,
                  score,
                  objectivesCompleted: 2,
                  objectivesTotal: 2,
                  collectiblesFound: cashFound,
                  collectiblesTotal: TOTAL_CASH,
                  extraLabel: 'Dodged',
                  extraValue: `${bulletsDodged} bullets · ${missilesDodged} missiles`,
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
      if (action === 'skip' && phase === 'wakeIntro') beginChase();
      if (action === 'banner-primary' && phase === 'busted') resetLevel();
      if (action === 'banner-secondary' && phase === 'complete') resetLevel();
    },
    setSettings: (s: GameSettings) => {
      settings = { ...s };
      soundEngine.applySettings(settings);
    },
    restart: () => resetLevel(),
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      soundEngine.setAmbience('none');
      postFx.dispose();
      disposeSceneResources(scene);
    },
  };
}
