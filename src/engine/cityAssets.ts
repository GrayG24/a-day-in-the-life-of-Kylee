import * as THREE from 'three';
import {
  BillboardSpec,
  createBillboardTexture,
  createBuildingFacadeTexture,
  createFacadePBRMaps,
  createPBRTextureSet,
  PBRTextureSet,
} from './textures';
import { ensureUv1 } from './renderer';
import { createVolumetricBeam } from './postEffects';

const stoneCache = new WeakMap<THREE.WebGLRenderer, PBRTextureSet>();
const woodCache = new WeakMap<THREE.WebGLRenderer, PBRTextureSet>();

function getStonePBR(renderer: THREE.WebGLRenderer): PBRTextureSet {
  let set = stoneCache.get(renderer);
  if (!set) {
    set = createPBRTextureSet(renderer, 'stone', 3, 4);
    stoneCache.set(renderer, set);
  }
  return set;
}

function getWoodPBR(renderer: THREE.WebGLRenderer): PBRTextureSet {
  let set = woodCache.get(renderer);
  if (!set) {
    set = createPBRTextureSet(renderer, 'wood', 2, 2);
    woodCache.set(renderer, set);
  }
  return set;
}

/**
 * Highly detailed architectural skyscraper with stepped setbacks, beveled stone cornices,
 * recessed storefront bays with double doors & brass handles, matched FBM normalMap/aoMap/roughnessMap,
 * rooftop parapet wall, HVAC chillers with fans & ductwork, lattice radio spire, satellite dish,
 * cross-braced wooden water tower, and truss-mounted bezel billboards with floodlights.
 */
export function createCityBuilding(
  renderer: THREE.WebGLRenderer,
  opts: {
    width: number;
    depth: number;
    height: number;
    palette: [string, string, string];
    billboardFaceDir?: 'east' | 'west' | 'south';
    billboards?: BillboardSpec[];
    hasWaterTower?: boolean;
    hasSpire?: boolean;
    awningColor?: number;
    hasSetback?: boolean;
  }
): { group: THREE.Group; beacon?: THREE.Mesh } {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h, palette } = opts;

  const stonePBR = getStonePBR(renderer);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x333c4d,
    roughness: 0.72,
    metalness: 0.24,
    normalMap: stonePBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    aoMap: stonePBR.aoMap,
    aoMapIntensity: 0.7,
    roughnessMap: stonePBR.roughnessMap,
  });
  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x222938,
    roughness: 0.75,
    metalness: 0.18,
    normalMap: stonePBR.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    aoMap: stonePBR.aoMap,
    aoMapIntensity: 0.85,
    roughnessMap: stonePBR.roughnessMap,
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.36, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a652, roughness: 0.28, metalness: 0.86 });
  const storeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7b8,
    emissive: 0xe6a83a,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.12,
  });

  // Ground-floor podium base + plinth step
  const podiumH = 7.0;
  const plinth = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 1.5, 0.7, d + 1.5)), trimMat);
  plinth.position.y = 0.35;
  plinth.receiveShadow = true;
  group.add(plinth);

  const podium = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 0.9, podiumH, d + 0.9)), podiumMat);
  podium.position.y = podiumH / 2;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  // Storefront molded cornice & dentil strip
  const podiumLip = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 1.75, 0.58, d + 1.75)), trimMat);
  podiumLip.position.y = podiumH + 0.25;
  const podiumTrim = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 1.25, 0.32, d + 1.25)), trimMat);
  podiumTrim.position.y = podiumH - 0.18;
  group.add(podiumLip, podiumTrim);

  // Recessed glowing storefront glass band + horizontal transom bar
  const shopBand = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 3.3, d + 1.0), storeGlowMat);
  shopBand.position.y = 2.65;
  const transom = new THREE.Mesh(new THREE.BoxGeometry(w + 1.12, 0.16, d + 1.12), darkMetal);
  transom.position.y = 3.55;
  group.add(shopBand, transom);

  // Architectural storefront pilasters + double glass entrance canopy with brass handles
  const colPositions = [-0.46, -0.22, 0, 0.22, 0.46];
  colPositions.forEach((f) => {
    const pFront = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(0.46, podiumH - 0.3, 0.42)), trimMat);
    pFront.position.set(f * w, podiumH / 2, d / 2 + 0.56);
    const pBack = pFront.clone();
    pBack.position.z = -d / 2 - 0.56;
    group.add(pFront, pBack);
  });
  [-0.36, 0, 0.36].forEach((f) => {
    const pSide = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(0.42, podiumH - 0.3, 0.46)), trimMat);
    pSide.position.set(w / 2 + 0.56, podiumH / 2, f * d);
    const pSide2 = pSide.clone();
    pSide2.position.x = -w / 2 - 0.56;
    group.add(pSide, pSide2);
  });

  // Entrance handles on front bay
  [-0.14, 0.14].forEach((hx) => {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), brassMat);
    handle.position.set(hx, 1.45, d / 2 + 0.58);
    group.add(handle);
  });

  // Main upper tower shaft with matched PBR normalMap + aoMap + roughnessMap (glossy glass vs matte masonry)
  const useSetback = opts.hasSetback !== false && h > 72;
  const mainH = useSetback ? h * 0.76 - podiumH : h - podiumH;
  const cols = Math.max(4, Math.round(w / 4.2));
  const rows = Math.max(6, Math.round(mainH / 5.2));
  const facadeTex = createBuildingFacadeTexture(renderer, palette[0], palette[1], palette[2], cols, rows);
  const facadePBR = createFacadePBRMaps(renderer, cols, rows);
  const shaftMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    normalMap: facadePBR.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    aoMap: facadePBR.aoMap,
    aoMapIntensity: 0.78,
    roughnessMap: facadePBR.roughnessMap,
    roughness: 0.94,
    metalness: 0.32,
    emissiveMap: facadeTex,
    emissive: new THREE.Color(0xffe9c2),
    emissiveIntensity: 0.12,
  });

  const shaft = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w, mainH, d)), shaftMat);
  shaft.position.y = podiumH + mainH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Corner beveled vertical fins + intermediate mullions
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const fin = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(0.85, mainH + 1.0, 0.85)), trimMat);
    fin.position.set(sx * (w / 2 + 0.1), podiumH + mainH / 2, sz * (d / 2 + 0.1));
    group.add(fin);
  });

  // Architectural belt courses every ~30m
  const bandStep = Math.max(1, Math.floor(mainH / 30));
  for (let b = 1; b < bandStep; b++) {
    const belt = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 0.76, 0.85, d + 0.76)), trimMat);
    belt.position.y = podiumH + (mainH / bandStep) * b;
    group.add(belt);
  }

  // Optional stepped Art-Deco upper setback tower
  let roofY = podiumH + mainH;
  let topW = w;
  let topD = d;
  if (useSetback) {
    const ledge = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(w + 1.2, 1.15, d + 1.2)), trimMat);
    ledge.position.y = roofY + 0.5;
    group.add(ledge);

    const upperH = h - roofY;
    topW = w * 0.78;
    topD = d * 0.78;
    const upperShaft = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(topW, upperH, topD)), shaftMat);
    upperShaft.position.y = roofY + upperH / 2;
    upperShaft.castShadow = true;
    upperShaft.receiveShadow = true;
    group.add(upperShaft);

    // Corner setback fins + railing accents
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const ufin = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(0.68, upperH + 0.6, 0.68)), trimMat);
      ufin.position.set(sx * (topW / 2 + 0.08), roofY + upperH / 2, sz * (topD / 2 + 0.08));
      group.add(ufin);
    });
    roofY = h;
  }

  // Parapet cornice walls & restrained neon crown strip (calibrated so bloom ONLY kisses the strip!)
  const cornice = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(topW + 1.3, 1.25, topD + 1.3)), trimMat);
  cornice.position.y = roofY + 0.6;
  group.add(cornice);

  const parapetH = 1.0;
  [
    [topW + 0.4, parapetH, 0.45, 0, roofY + 1.65, topD / 2 + 0.2],
    [topW + 0.4, parapetH, 0.45, 0, roofY + 1.65, -topD / 2 - 0.2],
    [0.45, parapetH, topD + 0.4, topW / 2 + 0.2, roofY + 1.65, 0],
    [0.45, parapetH, topD + 0.4, -topW / 2 - 0.2, roofY + 1.65, 0],
  ].forEach(([pw, ph, pd, px, py, pz]) => {
    const wall = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(pw, ph, pd)), trimMat);
    wall.position.set(px, py, pz);
    group.add(wall);
  });

  const crownAccentColor = opts.awningColor ?? 0xf9a8d4;
  const crownStrip = new THREE.Mesh(
    new THREE.BoxGeometry(topW + 1.36, 0.2, topD + 1.36),
    new THREE.MeshStandardMaterial({
      color: crownAccentColor,
      emissive: crownAccentColor,
      emissiveIntensity: 1.35, // Selective HDR bloom only kisses this thin accent!
      roughness: 0.2,
    })
  );
  crownStrip.position.y = roofY + 1.15;
  group.add(crownStrip);

  // Rooftop mechanical penthouse + louvered vents + ductwork
  const mechH = 5.4;
  const mech = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(topW * 0.54, mechH, topD * 0.52)), trimMat);
  mech.position.y = roofY + 1.2 + mechH / 2;
  mech.castShadow = true;
  group.add(mech);
  const mechCap = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(topW * 0.6, 0.45, topD * 0.58)), darkMetal);
  mechCap.position.y = roofY + 1.2 + mechH + 0.2;
  group.add(mechCap);

  // Twin HVAC chiller banks with recessed fans & pipe run
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.62, roughness: 0.42 });
  [-1, 1].forEach((side) => {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.45, 1.9), hvacMat);
    unit.position.set(topW * 0.22, roofY + 1.95, side * -topD * 0.2);
    const fanShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.26, 16), darkMetal);
    fanShroud.position.set(topW * 0.22, roofY + 2.75, side * -topD * 0.2);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), hvacMat);
    fanHub.position.copy(fanShroud.position);
    group.add(unit, fanShroud, fanHub);
  });

  // Parabolic satellite dish (LatheGeometry!)
  const dishPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.45, 0.08),
    new THREE.Vector2(0.95, 0.28),
    new THREE.Vector2(1.25, 0.52),
  ];
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPts, 18),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide })
  );
  dish.position.set(topW * 0.26, roofY + 2.5, topD * 0.22);
  dish.rotation.set(0.65, -0.5, 0);
  const dishStand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.4, 8), darkMetal);
  dishStand.position.set(topW * 0.26, roofY + 1.9, topD * 0.22);
  group.add(dish, dishStand);

  // Classic NYC cedar water tower on cross-braced steel legs with riser pipe, ladder, and steel hoops
  if (opts.hasWaterTower) {
    const wt = new THREE.Group();
    wt.position.set(-topW * 0.22, roofY + 1.2, topD * 0.22);
    const woodPBR = getWoodPBR(renderer);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x855a3b,
      roughness: 0.88,
      normalMap: woodPBR.normalMap,
      aoMap: woodPBR.aoMap,
      aoMapIntensity: 0.7,
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.2, 8), darkMetal);
      leg.position.set(lx * 1.12, 1.6, lz * 1.12);
      wt.add(leg);
    });
    // Cross-braces on two faces
    [1.12, -1.12].forEach((bz) => {
      const br1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.1), darkMetal);
      br1.position.set(0, 1.6, bz);
      br1.rotation.z = 0.68;
      const br2 = br1.clone();
      br2.rotation.z = -0.68;
      wt.add(br1, br2);
    });
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 10), darkMetal);
    riser.position.set(0, 1.7, 0);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.2, 16), darkMetal);
    deck.position.y = 3.2;
    const tank = new THREE.Mesh(ensureUv1(new THREE.CylinderGeometry(1.76, 1.78, 3.5, 18)), woodMat);
    tank.position.y = 4.95;
    [3.8, 4.6, 5.4, 6.2].forEach((hy) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.79, 0.045, 6, 20), darkMetal);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      wt.add(hoop);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.08, 1.85, 18), trimMat);
    roof.position.y = 7.6;
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.8, 8), darkMetal);
    finial.position.y = 8.7;
    wt.add(riser, deck, tank, roof, finial);
    group.add(wt);
  }

  let beacon: THREE.Mesh | undefined;
  if (opts.hasSpire) {
    const baseY = roofY + mechH + 1.4;
    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.15, 3.2, 12), darkMetal);
    spireBase.position.y = baseY + 1.6;
    const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.48, 20, 10), darkMetal);
    spireShaft.position.y = baseY + 12.6;
    // Lattice accent collar rings
    [4.5, 9.0, 13.5, 18.0].forEach((oy, idx) => {
      const r = 0.72 - idx * 0.14;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.07, 8, 16),
        idx === 0
          ? new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xf472b6, emissiveIntensity: 1.45 })
          : darkMetal
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = baseY + oy;
      group.add(ring);
    });
    group.add(spireBase, spireShaft);
    beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xff1e4d, emissiveIntensity: 2.2 })
    );
    beacon.position.y = baseY + 23.0;
    group.add(beacon);
  }

  // Integrated truss-mounted bezel digital billboards (calibrated brightness so ads stay crisp & legible!)
  if (opts.billboardFaceDir && opts.billboards && opts.billboards.length > 0) {
    const isEast = opts.billboardFaceDir === 'east';
    const isWest = opts.billboardFaceDir === 'west';
    const rotY = isEast ? Math.PI / 2 : isWest ? -Math.PI / 2 : 0;

    if (opts.awningColor != null) {
      const awLen = isEast || isWest ? d * 0.76 : w * 0.78;
      const awMat = new THREE.MeshStandardMaterial({ color: opts.awningColor, roughness: 0.48 });
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(isEast || isWest ? 2.8 : awLen, 0.44, isEast || isWest ? awLen : 2.8),
        awMat
      );
      awning.position.set(
        isEast ? w / 2 + 1.35 : isWest ? -w / 2 - 1.35 : 0,
        4.75,
        isEast || isWest ? 0 : d / 2 + 1.35
      );
      const neonLip = new THREE.Mesh(
        new THREE.BoxGeometry(isEast || isWest ? 0.14 : awLen, 0.14, isEast || isWest ? awLen : 0.14),
        new THREE.MeshStandardMaterial({
          color: opts.awningColor,
          emissive: opts.awningColor,
          emissiveIntensity: 1.45,
        })
      );
      neonLip.position.set(
        isEast ? w / 2 + 2.75 : isWest ? -w / 2 - 2.75 : 0,
        4.62,
        isEast || isWest ? 0 : d / 2 + 2.75
      );
      group.add(awning, neonLip);
    }

    opts.billboards.forEach((spec, idx) => {
      const bw = isEast || isWest ? d * 0.86 : w * 0.86;
      const bh = bw * (9 / 16);
      const by = 16.5 + idx * (bh + 8.5);
      if (by + bh / 2 > (useSetback ? h * 0.74 : h - 3)) return;

      const tex = createBillboardTexture(renderer, spec);
      const boardFrame = new THREE.Group();
      boardFrame.position.set(
        isEast ? w / 2 + 0.72 : isWest ? -w / 2 - 0.72 : 0,
        by,
        isEast || isWest ? 0 : d / 2 + 0.72
      );
      boardFrame.rotation.y = rotY;

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.25, bh + 1.25, 0.78), darkMetal);
      // Steel gantry struts + catwalk rail at bottom
      [-bw * 0.36, 0, bw * 0.36].forEach((tx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.42, bh + 2.0, 0.96), darkMetal);
        strut.position.set(tx, 0, -0.4);
        boardFrame.add(strut);
      });
      const catwalk = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.4, 0.18, 1.35), darkMetal);
      catwalk.position.set(0, -bh / 2 - 0.95, 0.35);
      const accentEdge =
        spec.theme === 'bloom'
          ? 0xf472b6
          : spec.theme === 'jadih'
          ? 0xff5ec7
          : spec.theme === 'crispyAlbum'
          ? 0xfbbf24
          : 0x38bdf8;
      const trimTop = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 1.3, 0.16, 0.82),
        new THREE.MeshStandardMaterial({ color: accentEdge, emissive: accentEdge, emissiveIntensity: 1.35 })
      );
      trimTop.position.set(0, bh / 2 + 0.62, 0.06);
      const trimBot = trimTop.clone();
      trimBot.position.y = -bh / 2 - 0.62;

      // Crisp screen illumination kept strictly below bloom washout threshold!
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(bw, bh),
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.42,
          roughness: 0.28,
          metalness: 0.08,
        })
      );
      screen.position.z = 0.42;
      boardFrame.add(bezel, catwalk, trimTop, trimBot, screen);
      group.add(boardFrame);
    });
  }

  return { group, beacon };
}

/**
 * Ornate NYC cast-iron streetlight with LatheGeometry fluted pedestal, curved TubeGeometry arm,
 * luminaire head, warm recessed diffuser, and restrained volumetric glow pool.
 */
export function createStreetLight(withCone = true): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.78, roughness: 0.34 });

  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.34, 0),
    new THREE.Vector2(0.32, 0.2),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.26, 0.48),
    new THREE.Vector2(0.18, 1.15),
    new THREE.Vector2(0.22, 1.24),
    new THREE.Vector2(0.14, 1.38),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 14), metal);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.135, 6.7, 12), metal);
  pole.position.y = 4.68;
  pole.castShadow = true;

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.35, 0),
    new THREE.Vector3(0.45, 8.05, 0),
    new THREE.Vector3(1.35, 8.22, 0),
    new THREE.Vector3(2.15, 8.0, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.065, 8, false), metal);
  const scrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.8, 0),
    new THREE.Vector3(0.5, 7.15, 0),
    new THREE.Vector3(0.9, 7.85, 0),
  ]);
  const scroll = new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 12, 0.032, 6, false), metal);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.19, 0.46), metal);
  head.position.set(2.18, 7.98, 0);
  const bulb = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffc86b, emissiveIntensity: 1.45 })
  );
  bulb.rotation.x = Math.PI / 2;
  bulb.position.set(2.18, 7.87, 0);
  g.add(base, pole, arm, scroll, head, bulb);

  if (withCone) {
    const beam = createVolumetricBeam(0xffdf9e, 0.34, 3.8, 7.8, 0.065);
    beam.position.set(2.18, 3.95, 0);
    g.add(beam);
  }
  return g;
}

/**
 * Modeled cantilevered traffic signal with LatheGeometry pedestal, gusseted mast arm,
 * guy-brace, louvered signal visors, pedestrian countdown box, and street-name blade.
 */
export function createTrafficSignal(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x262d3a, metalness: 0.72, roughness: 0.36 });
  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.2, 0.65),
    new THREE.Vector2(0.16, 0.8),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 12), metal);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.155, 6.2, 12), metal);
  pole.position.y = 3.5;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.7, 10), metal);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(2.25, 6.18, 0);
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 8), metal);
  brace.position.set(0.88, 5.55, 0);
  brace.rotation.z = -0.92;
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 1.38, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.55 })
  );
  housing.position.set(3.85, 5.42, 0);
  [0xff3b3b, 0xffbf24, 0x22e56b].forEach((c, i) => {
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 14),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 })
    );
    lens.position.set(3.85, 5.8 - i * 0.37, 0.21);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 12, 1, true, 0, Math.PI), metal);
    hood.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    hood.position.set(3.85, 5.82 - i * 0.37, 0.28);
    g.add(lens, hood);
  });
  // Green NYC street-name blade sign
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.32, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.42 })
  );
  blade.position.set(1.9, 6.46, 0.08);
  const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.3), metal);
  pedBox.position.set(0.28, 3.05, 0);
  const walkGlyph = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.9 })
  );
  walkGlyph.position.set(0.28, 3.05, 0.16);
  g.add(base, pole, arm, brace, housing, blade, pedBox, walkGlyph);
  return g;
}

/**
 * Stepped LatheGeometry NYC fire hydrant with bolted collar flange, domed bonnet, and hose nozzle caps.
 */
export function createFireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.38, metalness: 0.36 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.8 });
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.25, 0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.17, 0.14),
    new THREE.Vector2(0.16, 0.68),
    new THREE.Vector2(0.22, 0.72),
    new THREE.Vector2(0.22, 0.78),
    new THREE.Vector2(0.16, 0.8),
    new THREE.Vector2(0.13, 0.91),
    new THREE.Vector2(0.06, 0.97),
    new THREE.Vector2(0, 0.98),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), red);
  body.castShadow = true;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 6), silver);
  nut.position.y = 1.02;
  [-0.175, 0.175].forEach((sx) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 8), silver);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx, 0.56, 0);
    g.add(cap);
  });
  const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8), silver);
  frontCap.rotation.x = Math.PI / 2;
  frontCap.position.set(0, 0.45, 0.18);
  g.add(body, nut, frontCap);
  return g;
}

/**
 * Contoured park bench with ExtrudeGeometry curved cast-iron scroll frames & wood-grain normal-mapped slats.
 */
export function createParkBench(renderer?: THREE.WebGLRenderer): THREE.Group {
  const g = new THREE.Group();
  const woodPBR = renderer ? getWoodPBR(renderer) : undefined;
  const wood = new THREE.MeshStandardMaterial({
    color: 0x9b6437,
    roughness: 0.78,
    normalMap: woodPBR?.normalMap ?? null,
    aoMap: woodPBR?.aoMap ?? null,
    aoMapIntensity: 0.65,
  });
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.74, roughness: 0.36 });

  const frameShape = new THREE.Shape();
  frameShape.moveTo(-0.28, 0);
  frameShape.lineTo(-0.18, 0);
  frameShape.lineTo(-0.12, 0.42);
  frameShape.lineTo(0.24, 0.44);
  frameShape.lineTo(0.28, 0);
  frameShape.lineTo(0.36, 0);
  frameShape.lineTo(0.34, 0.68);
  frameShape.lineTo(0.18, 0.7);
  frameShape.lineTo(-0.18, 0.68);
  frameShape.lineTo(-0.22, 1.0);
  frameShape.lineTo(-0.32, 0.98);
  frameShape.closePath();
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  frameGeo.rotateY(Math.PI / 2);

  [-0.86, 0.82].forEach((lx) => {
    const f = new THREE.Mesh(frameGeo, iron);
    f.position.set(lx, 0, 0);
    f.castShadow = true;
    g.add(f);
  });

  // Ergonomic seat slats
  [-0.14, 0.0, 0.14, 0.27].forEach((sz, i) => {
    const slat = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(1.94, 0.048, 0.115)), wood);
    slat.position.set(0, 0.47 - (i === 0 ? 0.02 : 0), sz);
    slat.rotation.x = i === 0 ? 0.12 : 0;
    slat.castShadow = true;
    g.add(slat);
  });
  // Backrest slats
  [0.64, 0.79, 0.94].forEach((sy) => {
    const slat = new THREE.Mesh(ensureUv1(new THREE.BoxGeometry(1.94, 0.115, 0.045)), wood);
    slat.position.set(0, sy, -0.22 - (sy - 0.64) * 0.18);
    slat.rotation.x = -0.2;
    slat.castShadow = true;
    g.add(slat);
  });
  return g;
}

/**
 * Modeled Times Square corner newsstand with magazine racks, sloped corrugated canopy, and header sign.
 */
export function createNewsstand(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.48, roughness: 0.46 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.66, roughness: 0.36 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7b8,
    emissive: 0xe6a83a,
    emissiveIntensity: 0.45,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 2.3), baseMat);
  body.position.y = 1.35;
  body.castShadow = true;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.16, 0.92), roofMat);
  counter.position.set(0, 1.15, 1.24);
  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.18, 0.1), glowMat);
  windowBand.position.set(0, 1.78, 1.15);
  // Colorful magazine cover displays flanking counter
  [0xef4444, 0x38bdf8, 0xfbbf24, 0xf472b6, 0x22c55e, 0xa855f7].forEach((c, i) => {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.56, 0.08),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })
    );
    mag.position.set(-1.7 + i * 0.68, 0.62, 1.22);
    mag.rotation.x = -0.22;
    g.add(mag);
  });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.3, 3.2), roofMat);
  canopy.position.set(0, 2.86, 0.25);
  canopy.rotation.x = 0.08;
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.44, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 1.25 })
  );
  sign.position.set(0, 3.3, 1.55);
  g.add(body, counter, windowBand, canopy, sign);
  return g;
}

/**
 * Fluted LatheGeometry cast-iron sidewalk bollard with brass reflective collar.
 */
export function createStreetBollard(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.78, roughness: 0.34 });
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.105, 0.72),
    new THREE.Vector2(0.125, 0.78),
    new THREE.Vector2(0.105, 0.84),
    new THREE.Vector2(0.085, 0.94),
    new THREE.Vector2(0, 0.97),
  ];
  const post = new THREE.Mesh(new THREE.LatheGeometry(profile, 14), metal);
  post.castShadow = true;
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.116, 0.016, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.55 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.78;
  g.add(post, band);
  return g;
}

/**
 * Iconic NYC subway entrance enclosure with emerald cast-iron railings, descending stair pit,
 * arched sign portal, and twin glowing frosted globes.
 */
export function createSubwayEntrance(): THREE.Group {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.6, roughness: 0.4 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const darkPit = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.95 });

  // Stairwell curb & descending void
  const pit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 6.2), darkPit);
  pit.position.y = 0.02;
  g.add(pit);
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 0.6), stone);
    step.position.set(0, -0.05 - i * 0.1, 2.2 - i * 0.7);
    g.add(step);
  }
  // Side railing panels
  [-1.95, 1.95].forEach((rx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.35, 6.4), stone);
    curb.position.set(rx, 0.17, 0);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 6.4), green);
    topRail.position.set(rx, 1.15, 0);
    g.add(curb, topRail);
    for (let z = -3.0; z <= 3.0; z += 1.0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8), green);
      post.position.set(rx, 0.68, z);
      g.add(post);
    }
  });
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 0.14), green);
  backRail.position.set(0, 0.58, -3.12);
  g.add(backRail);

  // Tall entrance lamp standards + green glass globes
  [-1.95, 1.95].forEach((lx) => {
    const std = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 3.0, 10), green);
    std.position.set(lx, 1.5, 3.1);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.5 })
    );
    globe.position.set(lx, 3.15, 3.1);
    g.add(std, globe);
  });
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.52, 0.2), green);
  headerBar.position.set(0, 2.7, 3.1);
  g.add(headerBar);
  return g;
}

/**
 * Classic Midtown street vendor cart with stainless body, spoked wheels, and striped umbrella.
 */
export function createHotDogCart(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.26 });
  const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.52 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 1.1), steel);
  body.position.y = 0.82;
  body.castShadow = true;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.1, 1.24), red);
  counter.position.y = 1.3;
  // Wheels
  [-0.78, 0.78].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), dark);
    wheel.position.set(wx, 0.36, 0.62);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8), steel);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.36, 0.62);
    g.add(wheel, hub);
  });
  // Striped umbrella pole & canopy
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), steel);
  pole.position.set(0, 2.3, 0);
  for (let i = 0; i < 8; i++) {
    const slice = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 0.62, 4, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4),
      i % 2 === 0 ? red : yellow
    );
    slice.position.y = 3.25;
    g.add(slice);
  }
  g.add(body, counter, pole);
  return g;
}

/**
 * Glass-and-steel NYC bus shelter with cantilevered roof, bench, map kiosk, and warm overhead strip.
 */
export function createBusShelter(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
  });
  const adMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xec4899,
    emissiveIntensity: 0.48,
    roughness: 0.32,
  });

  // Curved steel support columns
  [-2.2, 0, 2.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.75, 10), steel);
    col.position.set(px, 1.375, -0.75);
    col.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 10), steel);
    foot.position.set(px, 0.04, -0.75);
    g.add(col, foot);
  });

  // Arched canopy roof + fascia + overhead LED strip
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 2.1), steel);
  roof.position.set(0, 2.8, -0.05);
  roof.castShadow = true;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.08, 1.85), glass);
  roofCap.position.set(0, 2.9, -0.05);
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd580, emissiveIntensity: 1.15 })
  );
  strip.position.set(0, 2.7, -0.05);

  // Back & side glass panes
  const backPane = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.06), glass);
  backPane.position.set(0, 1.35, -0.75);
  const sidePane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 1.45), glass);
  sidePane.position.set(-2.2, 1.35, -0.05);

  // Illuminated ad frame on east side
  const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.15, 1.48), steel);
  adBox.position.set(2.2, 1.35, -0.05);
  const adPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.88), adMat);
  adPanel.rotation.y = -Math.PI / 2;
  adPanel.position.set(2.1, 1.35, -0.05);
  const adPanelOut = adPanel.clone();
  adPanelOut.rotation.y = Math.PI / 2;
  adPanelOut.position.x = 2.3;

  // Integrated wood-slat bench
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x9b6437, roughness: 0.72 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.46), slatMat);
  seat.position.set(-0.2, 0.52, -0.44);
  [-1.6, 1.2].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.36), steel);
    leg.position.set(bx, 0.25, -0.44);
    g.add(leg);
  });

  // Transit sign pole
  const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.0, 8), steel);
  signPole.position.set(2.85, 1.5, 0.75);
  const signDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
  );
  signDisc.rotation.x = Math.PI / 2;
  signDisc.position.set(2.85, 2.85, 0.75);

  g.add(roof, roofCap, strip, backPane, sidePane, adBox, adPanel, adPanelOut, seat, signPole, signDisc);
  return g;
}

/**
 * Tiered concrete sidewalk planter with dark soil bed, layered foliage shrubs, and blossoms.
 */
export function createStreetPlanter(blossomColor = 0xf472b6): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
  const soil = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.82 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: blossomColor, roughness: 0.55 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.72), rimMat);
  plinth.position.y = 0.08;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 1.56), stone);
  body.position.y = 0.47;
  body.castShadow = true;
  body.receiveShadow = true;
  const coping = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 1.76), rimMat);
  coping.position.y = 0.82;
  const dirt = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.42), soil);
  dirt.position.y = 0.86;
  g.add(plinth, body, coping, dirt);

  const tufts: [number, number, number, number, boolean][] = [
    [0, 1.18, 0, 0.48, true],
    [-0.36, 1.06, -0.32, 0.34, false],
    [0.36, 1.08, 0.28, 0.36, false],
    [-0.3, 1.04, 0.36, 0.3, true],
    [0.34, 1.04, -0.3, 0.32, true],
  ];
  tufts.forEach(([x, y, z, r, light]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), light ? leafLight : leafDark);
    puff.position.set(x, y, z);
    puff.scale.y = 0.82;
    puff.castShadow = true;
    g.add(puff);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), flowerMat);
    fl.position.set(Math.cos(a) * 0.42, 1.18 + (i % 2) * 0.14, Math.sin(a) * 0.42);
    g.add(fl);
  }
  return g;
}

/**
 * Ribbed steel municipal trash receptacle with dome lid and dark inner liner.
 */
export function createTrashBin(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });
  const rim = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 16), rim);
  base.position.y = 0.04;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.28, 0.78, 16), steel);
  barrel.position.y = 0.47;
  barrel.castShadow = true;
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.032, 8, 18), rim);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.86;
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.02, 6, 18), rim);
  midRing.rotation.x = Math.PI / 2;
  midRing.position.y = 0.46;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), steel);
  dome.position.y = 0.88;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.12), liner);
  slot.position.set(0, 0.98, 0.25);

  g.add(base, barrel, topRing, midRing, dome, slot);
  return g;
}

/**
 * Bistro café table with cast-iron tripod pedestal, tabletop cups, and two curved chairs.
 */
export function createCafeTableSet(tableColor = 0xfef3c7): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
  const topMat = new THREE.MeshStandardMaterial({ color: tableColor, roughness: 0.42 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x9b6437, roughness: 0.68 });

  // Pedestal table
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.06, 16), iron);
  baseDisc.position.y = 0.03;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.72, 10), iron);
  stem.position.y = 0.4;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.055, 20), topMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 8, 24), iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.78;

  // Tiny coffee cups & napkin holder
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  [[-0.18, 0.14], [0.22, -0.1]].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.1, 10), cupMat);
    cup.position.set(cx, 0.855, cz);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), iron);
    lid.position.set(cx, 0.91, cz);
    g.add(cup, lid);
  });
  const napkin = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.1, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 })
  );
  napkin.position.set(0.02, 0.855, 0.02);

  // Two flanking bistro chairs
  [-0.9, 0.9].forEach((side) => {
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14), seatMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.05), seatMat);
    back.position.set(0, 0.78, -0.2);
    back.rotation.x = -0.12;
    [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), iron);
      leg.position.set(lx, 0.23, lz);
      chair.add(leg);
    });
    [-0.16, 0.16].forEach((lx) => {
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.34, 6), iron);
      upright.position.set(lx, 0.62, -0.19);
      chair.add(upright);
    });
    chair.add(seat, back);
    chair.position.set(side, 0, 0);
    chair.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(chair);
  });

  g.add(baseDisc, stem, top, rim, napkin);
  return g;
}

/**
 * Multi-cluster organic park bush with optional flower blossoms.
 */
export function createParkBush(withFlowers = true, flowerColor = 0xf9a8d4): THREE.Group {
  const g = new THREE.Group();
  const darkLeaf = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.86 });
  const midLeaf = new THREE.MeshStandardMaterial({ color: 0x2f7d41, roughness: 0.8 });
  const lightLeaf = new THREE.MeshStandardMaterial({ color: 0x4ca657, roughness: 0.76 });

  const clusters: [number, number, number, number, THREE.Material][] = [
    [0, 0.56, 0, 0.72, midLeaf],
    [-0.58, 0.44, 0.24, 0.54, darkLeaf],
    [0.56, 0.46, -0.18, 0.56, darkLeaf],
    [0.24, 0.5, 0.48, 0.48, lightLeaf],
    [-0.22, 0.52, -0.44, 0.46, lightLeaf],
  ];
  clusters.forEach(([x, y, z, r, mat]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    m.scale.set(1.05, 0.78, 1.0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  if (withFlowers) {
    const fMat = new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.55 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = 0.45 + (i % 2) * 0.28;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), fMat);
      bud.position.set(Math.cos(a) * rad, 0.65 + (i % 3) * 0.14, Math.sin(a) * rad);
      g.add(bud);
    }
  }
  return g;
}

/**
 * Multi-part suburban house framing the neighborhood park horizon (pitched roof, porch, steps, chimney, windows).
 */
export function createSuburbanHouse(wallColor = 0xf1e8dc, roofColor = 0x4b5563): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.76 });
  const foundationMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfde68a,
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.15,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 });

  // Foundation plinth + main clapboard box
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.6, 8.2), foundationMat);
  foundation.position.y = 0.3;
  const body = new THREE.Mesh(new THREE.BoxGeometry(10.0, 5.2, 7.8), wallMat);
  body.position.y = 3.2;
  body.castShadow = true;
  body.receiveShadow = true;

  // Pitched gabled roof via ExtrudeGeometry
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-5.8, 0);
  roofShape.lineTo(0, 3.2);
  roofShape.lineTo(5.8, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 9.0,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 1,
  });
  roofGeo.translate(0, 0, -4.5);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 5.75;
  roof.castShadow = true;

  // Brick chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.5, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x8c3a32, roughness: 0.85 })
  );
  chimney.position.set(2.8, 7.6, -1.6);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.2, 1.32), foundationMat);
  chimCap.position.set(2.8, 8.9, -1.6);

  // Front porch, roof awning, posts, railing & steps
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.38, 2.3), foundationMat);
  porchDeck.position.set(0, 0.42, 4.9);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.28, 2.5), roofMat);
  porchRoof.position.set(0, 3.45, 4.95);
  porchRoof.rotation.x = 0.08;
  [-2.9, -1.0, 1.0, 2.9].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 0.18), trimMat);
    post.position.set(px, 1.98, 5.85);
    g.add(post);
  });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.65), foundationMat);
  step1.position.set(0, 0.11, 6.32);

  // Front door + brass knob
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.42, 0.12), doorMat);
  door.position.set(0, 1.82, 3.92);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.24 })
  );
  knob.position.set(0.42, 1.72, 4.02);

  // Recessed framed windows (front + upper + sides)
  const addWindow = (wx: number, wy: number, wz: number, ry = 0) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 0.14), trimMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.32), winMat);
    pane.position.z = 0.08;
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.05), trimMat);
    mullH.position.z = 0.09;
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.36, 0.05), trimMat);
    mullV.position.z = 0.09;
    wg.add(frame, pane, mullH, mullV);
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    g.add(wg);
  };
  addWindow(-2.8, 2.2, 3.92);
  addWindow(2.8, 2.2, 3.92);
  addWindow(-2.8, 4.4, 3.92);
  addWindow(0, 4.4, 3.92);
  addWindow(2.8, 4.4, 3.92);
  addWindow(-5.02, 2.8, 0, -Math.PI / 2);
  addWindow(5.02, 2.8, 0, Math.PI / 2);

  // Front foundation hedges
  [-3.8, 3.8].forEach((hx) => {
    const hedge = createParkBush(true, 0xfda4af);
    hedge.scale.setScalar(0.85);
    hedge.position.set(hx, 0, 4.65);
    g.add(hedge);
  });

  g.add(foundation, body, roof, chimney, chimCap, porchDeck, porchRoof, step1, door, knob);
  return g;
}

/**
 * Multi-part neighborhood playground combining an A-frame twin swing set and platform slide.
 */
export function createPlaygroundSet(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.4 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
  const slideMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.1 });
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });

  // Swing set A-frame
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 5.2, 10), metal);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(-1.8, 3.0, 0);
  topBar.castShadow = true;
  g.add(topBar);
  [-4.3, 0.7].forEach((sx) => {
    [-0.9, 0.9].forEach((sz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 3.25, 8), metal);
      leg.position.set(sx, 1.5, sz);
      leg.rotation.x = sz > 0 ? -0.32 : 0.32;
      leg.castShadow = true;
      g.add(leg);
    });
  });
  [-2.8, -0.8].forEach((swX) => {
    [-0.28, 0.28].forEach((dx) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.2, 6), chainMat);
      chain.position.set(swX + dx, 1.9, 0);
      g.add(chain);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.26), accent);
    seat.position.set(swX, 0.78, 0);
    g.add(seat);
  });

  // Slide platform tower + ladder + curved chute
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.9), wood);
  deck.position.set(3.2, 2.15, 0);
  deck.castShadow = true;
  [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 8), accent);
    post.position.set(3.2 + px, 1.55, pz);
    post.castShadow = true;
    g.add(post);
  });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.0, 4), metal);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(3.2, 3.55, 0);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 3.6), slideMat);
  chute.position.set(3.2, 1.15, 2.25);
  chute.rotation.x = 0.56;
  chute.castShadow = true;
  [-0.46, 0.46].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 3.6), slideMat);
    rail.position.set(3.2 + rx, 1.26, 2.25);
    rail.rotation.x = 0.56;
    g.add(rail);
  });
  // Ladder rungs
  for (let r = 0; r < 5; r++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 6), metal);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(3.2, 0.42 + r * 0.4, -1.05);
    g.add(rung);
  }
  g.add(deck, roof, chute);
  return g;
}

/**
 * Fluted marble dream-shrine pedestal with glowing accent rim for Level 3 memory shrines.
 */
export function createDreamPedestal(accentColor = 0xf472b6): THREE.Group {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: 0xf5f3ff, roughness: 0.34, metalness: 0.08 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.82, roughness: 0.24 });
  const glow = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.95,
    roughness: 0.28,
  });

  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.05, 0),
    new THREE.Vector2(1.02, 0.16),
    new THREE.Vector2(0.84, 0.3),
    new THREE.Vector2(0.62, 0.46),
    new THREE.Vector2(0.56, 1.15),
    new THREE.Vector2(0.76, 1.32),
    new THREE.Vector2(0.88, 1.48),
    new THREE.Vector2(0, 1.48),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(profile, 20), marble);
  base.castShadow = true;
  base.receiveShadow = true;

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 8, 28), trim);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 1.48;

  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 8, 32), glow);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.56;

  g.add(base, goldRing, halo);
  return g;
}

/**
 * Ornate triple-arm brass candelabra with wax tapers and animated flame meshes.
 */
export function createCandelabra(): { group: THREE.Group; flames: THREE.Mesh[] } {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.84, roughness: 0.28 });
  const wax = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });

  const standProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.065, 0.85),
    new THREE.Vector2(0.12, 0.96),
    new THREE.Vector2(0.065, 1.08),
    new THREE.Vector2(0.055, 1.65),
    new THREE.Vector2(0.14, 1.72),
    new THREE.Vector2(0, 1.74),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 14), brass);
  stand.castShadow = true;
  group.add(stand);

  const flames: THREE.Mesh[] = [];
  const addCandle = (x: number, y: number, h: number) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.06, 10), brass);
    cup.position.set(x, y, 0);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, h, 8), wax);
    candle.position.set(x, y + h / 2 + 0.02, 0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), flameMat);
    flame.position.set(x, y + h + 0.1, 0);
    group.add(cup, candle, flame);
    flames.push(flame);
  };

  addCandle(0, 1.74, 0.36);
  [-0.36, 0.36].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.38, 0),
      new THREE.Vector3(side * 0.55, 1.24, 0),
      new THREE.Vector3(side, 1.56, 0),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.024, 6, false), brass));
    addCandle(side, 1.56, 0.28);
  });

  return { group, flames };
}

/**
 * Ornate sanctuary Dream Bell hanging from a stone-and-brass arched yoke with swinging clapper.
 */
export function createDreamBell(): {
  group: THREE.Group;
  bell: THREE.Group;
  glowRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x312e47, roughness: 0.7 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 0.84, roughness: 0.26 });

  // Base dais & twin arch pillars
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.24, 20), stone);
  dais.position.y = 0.12;
  dais.receiveShadow = true;
  group.add(dais);
  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.15, 10), stone);
    post.position.set(px, 1.25, 0);
    post.castShadow = true;
    group.add(post);
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.11, 8, 22, Math.PI), brass);
  arch.position.set(0, 2.28, 0);
  group.add(arch);

  // Bell pivot group so it can swing convincingly when rung!
  const bell = new THREE.Group();
  bell.position.set(0, 2.28, 0);
  const bellProfile = [
    new THREE.Vector2(0, -0.92),
    new THREE.Vector2(0.14, -0.9),
    new THREE.Vector2(0.24, -0.62),
    new THREE.Vector2(0.32, -0.25),
    new THREE.Vector2(0.56, -0.04),
    new THREE.Vector2(0.62, 0.04),
    new THREE.Vector2(0.42, 0.04),
    new THREE.Vector2(0.2, -0.58),
  ];
  // Re-orient upright hanging down
  const bellGeo = new THREE.LatheGeometry(bellProfile.map((p) => new THREE.Vector2(p.x, -p.y - 1.05)), 22);
  const bellMesh = new THREE.Mesh(bellGeo, brass);
  bellMesh.castShadow = true;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), brass);
  clapper.position.y = -1.12;
  bell.add(bellMesh, clapper);
  group.add(bell);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.075, 8, 32),
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.65,
    })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.25;
  group.add(glowRing);

  return { group, bell, glowRing };
}

/**
 * Bahamas beach tiki cabana with lashed bamboo posts, layered thatch roof, bar counter, stools, and string bulbs.
 */
export function createTikiCabana(): THREE.Group {
  const g = new THREE.Group();
  const bamboo = new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.78 });
  const thatch = new THREE.MeshStandardMaterial({ color: 0xc29b5b, roughness: 0.94 });
  const thatchDark = new THREE.MeshStandardMaterial({ color: 0x9c763e, roughness: 0.96 });
  const barTop = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.25,
  });

  // Bamboo corner posts
  [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.2, 10), bamboo);
    post.position.set(px, 1.6, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Layered thatch roof
  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(4.05, 1.45, 8), thatchDark);
  tier1.position.y = 3.62;
  tier1.castShadow = true;
  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.2, 8), thatch);
  tier2.position.y = 4.22;
  g.add(tier1, tier2);

  // Woven bar front + polished countertop + 2 bar stools
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 0.95), bamboo);
  barBase.position.set(0, 0.525, 0.4);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 1.28), barTop);
  top.position.set(0, 1.1, 0.4);
  [-1.0, 1.0].forEach((sx) => {
    const stLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), bamboo);
    stLeg.position.set(sx, 0.36, 1.45);
    const stTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), barTop);
    stTop.position.set(sx, 0.74, 1.45);
    g.add(stLeg, stTop);
  });

  // Warm string bulbs along front eave
  for (let i = -3; i <= 3; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), bulbMat);
    bulb.position.set(i * 0.62, 2.95 + Math.abs(i) * 0.03, 1.65);
    g.add(bulb);
  }
  g.add(barBase, top);
  return g;
}

/**
 * Wooden A-frame beach surfboard rack holding three colorful curved surfboards.
 */
export function createSurfboardRack(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.82 });

  [-1.25, 1.25].forEach((rx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), wood);
    post.position.set(rx, 0.75, 0);
    g.add(post);
  });
  const baseRail = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 0.22), wood);
  baseRail.position.set(0, 0.12, 0.12);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.1, 0.18), wood);
  topRail.position.set(0, 1.28, -0.05);
  g.add(baseRail, topRail);

  const boardShape = new THREE.Shape();
  boardShape.moveTo(0, -1.05);
  boardShape.quadraticCurveTo(0.32, -0.3, 0.28, 0.55);
  boardShape.quadraticCurveTo(0.14, 1.05, 0, 1.22);
  boardShape.quadraticCurveTo(-0.14, 1.05, -0.28, 0.55);
  boardShape.quadraticCurveTo(-0.32, -0.3, 0, -1.05);
  const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });

  [0xf472b6, 0x38bdf8, 0xfbbf24].forEach((col, i) => {
    const bg = new THREE.Group();
    const board = new THREE.Mesh(boardGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.24, metalness: 0.08 }));
    board.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.9, 0.085),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    stripe.position.y = 0.08;
    bg.add(board, stripe);
    bg.position.set(-0.78 + i * 0.78, 1.18, 0.06);
    bg.rotation.x = -0.18;
    g.add(bg);
  });
  return g;
}

/**
 * Twisted golden NYC street pretzel pickup with coarse salt dots and luminous pickup halo.
 */
export function createPretzelPickup(): THREE.Group {
  const g = new THREE.Group();
  const dough = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.22,
    roughness: 0.52,
  });
  const salt = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 });

  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.95, 0.24, 52, 10, 2, 3), dough);
  knot.scale.set(1.0, 0.92, 0.52);
  knot.castShadow = true;
  g.add(knot);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const speck = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), salt);
    speck.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.75, 0.22);
    g.add(speck);
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.1, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfbbf24, emissiveIntensity: 1.1 })
  );
  halo.rotation.x = Math.PI / 2;
  g.add(halo);
  return g;
}

export interface MuscleCarRig {
  group: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  brakeLights: THREE.Mesh[];
  exhaustGlows: THREE.Mesh[];
  seatDriverPos: THREE.Vector3;
  seatPassengerPos: THREE.Vector3;
}

function buildSpokedWheel(
  radius = 0.44,
  width = 0.34,
  rimHex = 0xe2e8f0,
  caliperHex = 0xef4444
): { pivot: THREE.Group; spin: THREE.Group } {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.86, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.18, metalness: 0.92 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.36, metalness: 0.84 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperHex, roughness: 0.32, metalness: 0.42 });
  const lugMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.95 });

  // Sculpted LatheGeometry tire profile with rounded shoulder treads & rim bead lip
  const hw = width * 0.5;
  const tireProfile = [
    new THREE.Vector2(radius * 0.62, -hw * 0.9),
    new THREE.Vector2(radius * 0.82, -hw),
    new THREE.Vector2(radius * 0.96, -hw * 0.92),
    new THREE.Vector2(radius, -hw * 0.62),
    new THREE.Vector2(radius * 1.005, 0),
    new THREE.Vector2(radius, hw * 0.62),
    new THREE.Vector2(radius * 0.96, hw * 0.92),
    new THREE.Vector2(radius * 0.82, hw),
    new THREE.Vector2(radius * 0.62, hw * 0.9),
    new THREE.Vector2(radius * 0.6, hw * 0.68),
    new THREE.Vector2(radius * 0.6, -hw * 0.68),
    new THREE.Vector2(radius * 0.62, -hw * 0.9),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 32);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spin.add(tire);

  // Outer stepped deep-dish alloy rim barrel
  const rimBarrel = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.61, 0.032, 12, 32),
    rimMat
  );
  rimBarrel.rotation.y = Math.PI / 2;
  rimBarrel.position.x = hw * 0.72;
  const rimBarrelIn = rimBarrel.clone();
  rimBarrelIn.position.x = -hw * 0.72;
  spin.add(rimBarrel, rimBarrelIn);

  // Inner brake rotor disc
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width * 0.16, 28), rotorMat);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = -0.02;
  spin.add(rotor);

  // 5 sculpted Y-twin alloy spokes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    [-0.14, 0.14].forEach((off) => {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, radius * 0.56, 8), rimMat);
      spoke.position.set(
        hw * 0.55,
        Math.cos(a + off) * radius * 0.34,
        Math.sin(a + off) * radius * 0.34
      );
      spoke.rotation.x = a + off + Math.PI / 2;
      spoke.rotation.z = 0.16;
      spin.add(spoke);
    });
  }

  // Center hubcap + 5 lug nuts
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, width * 0.32, 18), rimMat);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = hw * 0.45;
  spin.add(hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 6), lugMat);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(hw * 0.62, Math.cos(a) * 0.068, Math.sin(a) * 0.068);
    spin.add(lug);
  }

  // Stationary Brembo-style brake caliper
  const caliperCurve = new THREE.TorusGeometry(radius * 0.42, 0.052, 8, 12, Math.PI * 0.42);
  const caliper = new THREE.Mesh(caliperCurve, caliperMat);
  caliper.rotation.y = Math.PI / 2;
  caliper.rotation.x = -0.35;
  caliper.position.x = -0.02;
  pivot.add(caliper);

  return { pivot, spin };
}

/**
 * High-detail sculpted widebody Vice City convertible muscle coupe (faces -Z)
 * with curved ExtrudeGeometry fenders, wheel-arch flares, shaker hood blower,
 * wrap-around curved windshield, full open cabin with bolstered seats, 3-dial gauge
 * binnacle, shifter, roll hoops, swan-neck wing, rear diffuser & quad chrome exhausts.
 */
export function createJadihMuscleCar(): MuscleCarRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe64564,
    roughness: 0.18,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef3c7,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.95,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.38, metalness: 0.52 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1c191d, roughness: 0.7, metalness: 0.08 });
  const tanSeatMat = new THREE.MeshStandardMaterial({ color: 0x734f3a, roughness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.06,
    metalness: 0.08,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  // Lower sculpted undertray + side skirts
  const pan = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 4.74), carbonMat);
  pan.position.set(0, 0.38, 0);
  pan.castShadow = true;
  group.add(pan);
  [-1.12, 1.12].forEach((sx) => {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.52, 12), carbonMat);
    skirt.rotation.x = Math.PI / 2;
    skirt.position.set(sx, 0.32, 0);
    group.add(skirt);
  });

  // Curved widebody side panels around open cockpit (ExtrudeGeometry with curved splines & wheel cutouts)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-2.34, 0.38);
  sideShape.lineTo(-1.92, 0.38);
  sideShape.absarc(-1.42, 0.42, 0.5, Math.PI, 0, true);
  sideShape.lineTo(0.92, 0.38);
  sideShape.absarc(1.42, 0.42, 0.5, Math.PI, 0, true);
  sideShape.lineTo(2.36, 0.44);
  sideShape.quadraticCurveTo(2.42, 0.82, 2.26, 1.0);
  sideShape.quadraticCurveTo(1.72, 1.12, 1.15, 1.08);
  sideShape.lineTo(-0.92, 1.02);
  sideShape.quadraticCurveTo(-1.62, 1.06, -2.26, 0.92);
  sideShape.quadraticCurveTo(-2.42, 0.72, -2.34, 0.38);

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.28,
    curveSegments: 18,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.055,
    bevelSegments: 4,
  });
  [-1.08, 0.8].forEach((x) => {
    const wall = new THREE.Mesh(sideGeo, bodyMat);
    wall.rotation.y = Math.PI / 2;
    wall.position.set(x, 0, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  });

  // Sculpted flared wheel arch lips around all 4 wheels
  [
    [-1.12, -1.42],
    [1.12, -1.42],
    [-1.12, 1.42],
    [1.12, 1.42],
  ].forEach(([wx, wz]) => {
    const flare = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.065, 10, 24, Math.PI * 1.08), bodyMat);
    flare.rotation.y = Math.PI / 2;
    flare.rotation.z = -0.04;
    flare.position.set(wx > 0 ? wx - 0.02 : wx + 0.02, 0.44, wz);
    group.add(flare);
  });

  // Contoured curved hood with smooth rounded bevel + twin racing stripes
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-1.02, 0.88);
  hoodShape.quadraticCurveTo(0, 1.08, 1.02, 0.88);
  hoodShape.lineTo(1.02, 0.62);
  hoodShape.lineTo(-1.02, 0.62);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.54,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  const hood = new THREE.Mesh(hoodGeo, bodyMat);
  hood.position.set(0, 0.06, -2.26);
  hood.castShadow = true;
  hood.receiveShadow = true;
  group.add(hood);

  // Twin contoured racing stripes on hood and trunk
  [-0.25, 0.25].forEach((sx) => {
    const hStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 1.58), stripeMat);
    hStripe.position.set(sx, 1.12, -1.5);
    hStripe.rotation.x = 0.04;
    const tStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 1.06), stripeMat);
    tStripe.position.set(sx, 1.14, 1.72);
    group.add(hStripe, tStripe);
  });

  // Sculpted shaker supercharger scoop with triple red butterfly intake valves
  const scoopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.16, 20), carbonMat);
  scoopBase.scale.set(1.2, 1, 1.65);
  scoopBase.position.set(0, 1.16, -1.54);
  const scoopRim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 10, 22), chromeMat);
  scoopRim.scale.set(1.18, 0.38, 1);
  scoopRim.position.set(0, 1.2, -1.98);
  const valveMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.4 });
  [-0.18, 0, 0.18].forEach((vx) => {
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), valveMat);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(vx, 1.2, -2.01);
    group.add(valve);
  });
  group.add(scoopBase, scoopRim);

  // Sculpted rear deck / trunk lid (+Z) with beveled lip
  const trunkGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.08,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  const trunk = new THREE.Mesh(trunkGeo, bodyMat);
  trunk.position.set(0, 0.08, 1.14);
  trunk.castShadow = true;
  group.add(trunk);

  // Aerodynamic curved rear wing on sculpted swan-neck pylons
  const wingCurve = new THREE.Shape();
  wingCurve.moveTo(-0.18, 0);
  wingCurve.quadraticCurveTo(0, 0.06, 0.2, 0.02);
  wingCurve.quadraticCurveTo(0, -0.02, -0.18, 0);
  const wingGeo = new THREE.ExtrudeGeometry(wingCurve, { depth: 2.18, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
  wingGeo.rotateY(Math.PI / 2);
  const wing = new THREE.Mesh(wingGeo, carbonMat);
  wing.position.set(-1.09, 1.38, 2.08);
  wing.rotation.x = 0.16;
  wing.castShadow = true;
  group.add(wing);
  [-1.09, 1.09].forEach((px) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.44), bodyMat);
    endplate.position.set(px, 1.4, 2.08);
    group.add(endplate);
  });
  [-0.68, 0.68].forEach((px) => {
    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 1.06, 1.98),
      new THREE.Vector3(px, 1.24, 2.12),
      new THREE.Vector3(px, 1.38, 2.04),
    ]);
    const pylon = new THREE.Mesh(new THREE.TubeGeometry(pylonCurve, 12, 0.035, 8, false), carbonMat);
    group.add(pylon);
  });

  // Sculpted front splitter, honeycomb grille & chrome bumper
  const splitter = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.2, 0.08, 24), carbonMat);
  splitter.scale.set(1.0, 1, 0.35);
  splitter.position.set(0, 0.32, -2.26);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.14), carbonMat);
  frontGrille.position.set(0, 0.72, -2.3);
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.02, 0.16), chromeMat);
    bar.position.set(0, 0.62 + i * 0.068, -2.31);
    group.add(bar);
  }
  const frontBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.18, 14), chromeMat);
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.48, -2.36);
  group.add(splitter, frontGrille, frontBumper);

  // Quad halo projector headlights (-Z)
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.5 });
  [-0.84, -0.62, 0.62, 0.84].forEach((hx) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 10, 20), chromeMat);
    bezel.position.set(hx, 0.76, -2.32);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 12), headlightMat);
    lens.scale.set(1, 1, 0.45);
    lens.position.set(hx, 0.76, -2.31);
    group.add(bezel, lens);
  });

  // Rear diffuser fins, chrome bumper & quad sculpted exhaust pipes
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.26, 0.22), carbonMat);
  diffuser.position.set(0, 0.42, 2.3);
  for (let f = -3; f <= 3; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.28), carbonMat);
    fin.position.set(f * 0.26, 0.4, 2.34);
    group.add(fin);
  }
  const rearBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.16, 14), chromeMat);
  rearBumper.rotation.z = Math.PI / 2;
  rearBumper.position.set(0, 0.56, 2.36);
  group.add(diffuser, rearBumper);

  const exhaustGlows: THREE.Mesh[] = [];
  [-0.72, -0.5, 0.5, 0.72].forEach((ex, idx) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.26, 16), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.42, 2.38);
    group.add(pipe);
    if (idx === 1 || idx === 2) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.65, 16),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.9,
          transparent: true,
          opacity: 0.88,
        })
      );
      flame.rotation.x = Math.PI / 2;
      flame.position.set(ex, 0.42, 2.74);
      flame.visible = false;
      group.add(flame);
      exhaustGlows.push(flame);
    }
  });

  // Sculpted quad taillights inside dark bezel
  const tailBezel = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.1), carbonMat);
  tailBezel.position.set(0, 0.84, 2.28);
  group.add(tailBezel);
  const brakeLights: THREE.Mesh[] = [];
  [-0.74, -0.44, 0.44, 0.74].forEach((tx) => {
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2 });
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 16), tailMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(tx, 0.84, 2.33);
    group.add(tail);
    brakeLights.push(tail);
  });

  // Flush wrap-around convertible windshield seated cleanly into the dashboard cowl
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 0.94, -0.78);
  wsGroup.rotation.x = 0.52;
  const wsGlassShape = new THREE.Shape();
  wsGlassShape.moveTo(-0.96, 0);
  wsGlassShape.quadraticCurveTo(-0.94, 0.56, -0.88, 0.6);
  wsGlassShape.quadraticCurveTo(0, 0.67, 0.88, 0.6);
  wsGlassShape.quadraticCurveTo(0.94, 0.56, 0.96, 0);
  wsGlassShape.closePath();
  const wsGlass = new THREE.Mesh(
    new THREE.ShapeGeometry(wsGlassShape, 24),
    glassMat
  );
  wsGlass.position.set(0, 0, -0.02);
  const wsCowlBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 0.14), carbonMat);
  wsCowlBar.position.set(0, 0.01, -0.01);
  const wsArch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.97, 0, -0.01),
    new THREE.Vector3(-0.91, 0.58, -0.01),
    new THREE.Vector3(0, 0.65, -0.01),
    new THREE.Vector3(0.91, 0.58, -0.01),
    new THREE.Vector3(0.97, 0, -0.01),
  ]);
  const wsFrame = new THREE.Mesh(new THREE.TubeGeometry(wsArch, 28, 0.042, 10, false), chromeMat);
  wsGroup.add(wsGlass, wsCowlBar, wsFrame);
  // Dual windshield wipers resting flush along the glass base
  [-0.36, 0.28].forEach((wx) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.024, 0.026), carbonMat);
    wiper.position.set(wx, 0.07, -0.055);
    wiper.rotation.z = -0.1;
    wsGroup.add(wiper);
  });
  // Sculpted teardrop aerodynamic side mirrors mounted flush on cowl shoulders
  [-1.08, 1.08].forEach((mx) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.16, 8), bodyMat);
    stalk.rotation.z = mx > 0 ? -1.05 : 1.05;
    stalk.position.set(mx * 0.9, 0.08, 0.06);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10), bodyMat);
    pod.scale.set(1.25, 0.78, 0.95);
    pod.position.set(mx, 0.13, 0.08);
    wsGroup.add(stalk, pod);
  });
  group.add(wsGroup);

  // Open convertible cabin: floor, sculpted dashboard with 3 circular dials, center console & chrome shifter
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 2.02), leatherMat);
  floor.position.set(0, 0.56, 0.16);
  const dash = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.78, 16), leatherMat);
  dash.rotation.z = Math.PI / 2;
  dash.scale.set(1, 1, 1.1);
  dash.position.set(0, 0.94, -0.68);
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.54), leatherMat);
  consoleBox.position.set(0, 0.68, 0.12);
  const shifterStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), chromeMat);
  shifterStalk.position.set(0, 0.89, -0.08);
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), stripeMat);
  shifterKnob.position.set(0, 1.03, -0.08);
  group.add(floor, dash, consoleBox, shifterStalk, shifterKnob);

  // 3 Glowing circular dashboard gauges
  const dialGlow = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0 });
  [-0.64, -0.46, -0.28].forEach((gx) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 16), chromeMat);
    bezel.position.set(gx, 0.98, -0.44);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.062, 16), dialGlow);
    face.position.set(gx, 0.98, -0.445);
    group.add(bezel, face);
  });

  // Sculpted sport steering wheel
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.46, 0.98, -0.34);
  steeringWheel.rotation.x = 0.42;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 12, 28), leatherMat);
  [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.022), chromeMat);
    sp.position.set(Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0);
    sp.rotation.z = -a;
    steeringWheel.add(sp);
  });
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.06, 16), carbonMat);
  swHub.rotation.x = Math.PI / 2;
  steeringWheel.add(swRim, swHub);
  group.add(steeringWheel);

  // Two bolstered leather bucket seats (left = Jadih driver, right = Kylee passenger)
  [-0.46, 0.46].forEach((sx) => {
    const cushion = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.22, 6, 12), tanSeatMat);
    cushion.rotation.z = Math.PI / 2;
    cushion.scale.set(0.75, 1, 1.35);
    cushion.position.set(sx, 0.64, 0.22);
    const backrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.42, 6, 12), tanSeatMat);
    backrest.scale.set(1.05, 1, 0.48);
    backrest.position.set(sx, 0.96, 0.48);
    backrest.rotation.x = -0.18;
    const headrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 12), tanSeatMat);
    headrest.rotation.z = Math.PI / 2;
    headrest.position.set(sx, 1.34, 0.56);
    // Individual sculpted chrome roll hoop behind each seat
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.034, 10, 22, Math.PI), chromeMat);
    hoop.position.set(sx, 1.12, 0.88);
    group.add(cushion, backrest, headrest, hoop);
  });

  // 4 high-detail spoked wheels
  const wheelCoords: [number, number, boolean][] = [
    [-1.12, -1.42, true],
    [1.12, -1.42, true],
    [-1.12, 1.42, false],
    [1.12, 1.42, false],
  ];
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  wheelCoords.forEach(([wx, wz, isFront]) => {
    const { pivot, spin } = buildSpokedWheel(0.44, 0.34, 0xf1f5f9, 0xef4444);
    pivot.position.set(wx, 0.44, wz);
    group.add(pivot);
    wheels.push(spin);
    if (isFront) frontWheelPivots.push(pivot);
  });

  return {
    group,
    wheels,
    frontWheelPivots,
    steeringWheel,
    brakeLights,
    exhaustGlows,
    seatDriverPos: new THREE.Vector3(-0.46, 0.52, 0.18),
    seatPassengerPos: new THREE.Vector3(0.46, 0.52, 0.18),
  };
}

export interface PoliceCruiserRig {
  group: THREE.Group;
  wheels: THREE.Group[];
  redLight: THREE.Mesh;
  blueLight: THREE.Mesh;
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
}

/**
 * High-detail sculpted VCPD Interceptor Sedan (faces -Z) with curved ExtrudeGeometry
 * fastback silhouette, beveled fenders, tubular steel bull-bar push bumper, A-pillar
 * spotlight pods, sculpted multi-lens roof lightbar, dual whip antennas, and 32-seg wheels.
 */
export function createPoliceCruiser(): PoliceCruiserRig {
  const group = new THREE.Group();

  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.58, clearcoat: 1.0 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.18, clearcoat: 0.95 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0d1524, roughness: 0.06, metalness: 0.78, clearcoat: 1.0 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.94 });

  // Sculpted curved sedan side profile with sloped hood, curved fastback roof & wheel arches
  const profile = new THREE.Shape();
  profile.moveTo(-2.36, 0.38);
  profile.lineTo(-1.86, 0.38);
  profile.absarc(-1.42, 0.42, 0.46, Math.PI, 0, true);
  profile.lineTo(0.96, 0.38);
  profile.absarc(1.42, 0.42, 0.46, Math.PI, 0, true);
  profile.lineTo(2.38, 0.44);
  profile.quadraticCurveTo(2.44, 0.84, 2.28, 0.98);
  profile.lineTo(1.56, 1.05);
  profile.quadraticCurveTo(1.06, 1.56, 0.34, 1.6);
  profile.lineTo(-0.42, 1.6);
  profile.quadraticCurveTo(-1.02, 1.52, -1.34, 1.02);
  profile.quadraticCurveTo(-1.98, 0.98, -2.32, 0.82);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.88,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, blackMat);
  body.position.set(0, 0.96, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Flush white police roof panel & sleek side livery panels matching curved profile
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 1.38), whiteMat);
  roofCap.position.set(0, 1.56, 0.12);
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 1.72), whiteMat);
  doorL.position.set(-1.055, 0.72, 0.02);
  const doorR = doorL.clone();
  doorR.position.x = 1.055;
  group.add(roofCap, doorL, doorR);

  // Correctly angled windshield (sloping back into roof), rear window (sloping forward), and side windows
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.54, 0.07), glassMat);
  frontGlass.position.set(0, 1.28, -0.88);
  frontGlass.rotation.x = 0.72;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.54, 0.07), glassMat);
  rearGlass.position.set(0, 1.29, 1.1);
  rearGlass.rotation.x = -0.78;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.36, 1.56), glassMat);
  sideGlass.position.set(0, 1.28, 0.11);
  group.add(frontGlass, rearGlass, sideGlass);

  // Side badge accent stripe & mirrors & door handles
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.4 });
  [-1.085, 1.085].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 4.18), stripeMat);
    stripe.position.set(sx, 0.76, 0);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), blackMat);
    mirror.scale.set(1.2, 0.75, 0.9);
    mirror.position.set(sx * 1.04, 1.08, -0.82);
    // A-pillar search spotlight
    const spotPod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.16, 12), steelMat);
    spotPod.rotation.x = Math.PI / 2;
    spotPod.position.set(sx * 0.96, 1.24, -0.94);
    group.add(stripe, mirror, spotPod);
  });

  // Tubular steel bull-bar push bumper (-Z)
  const bullPts = [
    new THREE.Vector3(-0.62, 0.38, -2.42),
    new THREE.Vector3(-0.56, 0.94, -2.54),
    new THREE.Vector3(0.56, 0.94, -2.54),
    new THREE.Vector3(0.62, 0.38, -2.42),
  ];
  const bullBar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bullPts), 22, 0.048, 10, false), steelMat);
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.16, 10), steelMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 0.64, -2.5);
  group.add(bullBar, crossBar);

  // Dual trunk whip antennas
  [-0.58, 0.58].forEach((ax) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.95, 6), steelMat);
    ant.position.set(ax, 1.54, 1.98);
    ant.rotation.x = -0.18;
    group.add(ant);
  });

  // Headlights (-Z) & taillights (+Z) with chrome bezels
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 1.5 });
  [-0.76, 0.76].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), headMat);
    hl.scale.set(1.4, 0.65, 0.45);
    hl.position.set(hx, 0.76, -2.38);
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.15 })
    );
    tl.position.set(hx, 0.8, 2.38);
    group.add(hl, tl);
  });

  // Contoured multi-dome roof lightbar cleanly mounted on roof
  const barMount = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.24), chromeMat);
  barMount.position.set(0, 1.67, 0.08);
  group.add(barMount);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff1133, emissiveIntensity: 1.8 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2299ff, emissive: 0x0ea5e9, emissiveIntensity: 1.8 });
  const redLight = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 6, 12), redMat);
  redLight.rotation.z = Math.PI / 2;
  redLight.position.set(-0.36, 1.74, 0.08);
  const blueLight = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 6, 12), blueMat);
  blueLight.rotation.z = Math.PI / 2;
  blueLight.position.set(0.36, 1.74, 0.08);
  group.add(redLight, blueLight);

  const wheels: THREE.Group[] = [];
  [
    [-1.06, -1.42],
    [1.06, -1.42],
    [-1.06, 1.42],
    [1.06, 1.42],
  ].forEach(([wx, wz]) => {
    const { pivot, spin } = buildSpokedWheel(0.42, 0.3, 0x94a3b8, 0x0f172a);
    pivot.position.set(wx, 0.42, wz);
    group.add(pivot);
    wheels.push(spin);
  });

  return { group, wheels, redLight, blueLight, redMat, blueMat };
}

export interface PoliceHelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  spotlightCone: THREE.Mesh;
  strobeMat: THREE.MeshStandardMaterial;
}

/**
 * High-detail sculpted VCPD Pursuit Helicopter with LatheGeometry teardrop fuselage,
 * panoramic tinted canopy, tail boom, stabilizers, tubular landing skids, articulated
 * 4-blade main rotor, spinning tail rotor, and volumetric searchlight beam!
 */
export function createPoliceHelicopter(): PoliceHelicopterRig {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.52, clearcoat: 0.9 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.2, clearcoat: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.72, clearcoat: 1.0, transparent: true, opacity: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.85 });

  // Teardrop sculpted fuselage (LatheGeometry rotated to align along Z)
  const hullProfile = [
    new THREE.Vector2(0.0, -2.1),
    new THREE.Vector2(0.68, -1.78),
    new THREE.Vector2(1.08, -1.1),
    new THREE.Vector2(1.16, -0.2),
    new THREE.Vector2(1.02, 0.9),
    new THREE.Vector2(0.62, 1.8),
    new THREE.Vector2(0.28, 2.55),
    new THREE.Vector2(0.0, 2.65),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 28);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(0.95, 0.88, 1.0);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  group.add(hull);

  // White livery stripe & panoramic curved canopy bubble
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.98, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), glassMat);
  canopy.rotation.x = -Math.PI * 0.42;
  canopy.scale.set(0.92, 0.84, 0.92);
  canopy.position.set(0, 0.24, -1.12);
  const bellyStripe = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 10, 24), whiteMat);
  bellyStripe.scale.set(1.0, 0.35, 1.25);
  bellyStripe.position.set(0, -0.22, -0.15);
  group.add(canopy, bellyStripe);

  // Tapered tail boom (+Z) with vertical fin & horizontal stabilizer
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.6, 16), hullMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.22, 3.8);
  const finShape = new THREE.Shape();
  finShape.moveTo(0, -0.6);
  finShape.lineTo(0.9, 1.15);
  finShape.lineTo(0.35, 1.35);
  finShape.lineTo(-0.4, -0.5);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  finGeo.rotateY(Math.PI / 2);
  const vFin = new THREE.Mesh(finGeo, whiteMat);
  vFin.position.set(-0.06, 0.15, 5.85);
  const hFin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.42), hullMat);
  hFin.position.set(0, 0.28, 5.1);
  group.add(boom, vFin, hFin);

  // Tubular landing skids
  [-1.08, 1.08].forEach((sx) => {
    const skidPts = [
      new THREE.Vector3(sx, -1.08, -2.0),
      new THREE.Vector3(sx, -1.32, -1.6),
      new THREE.Vector3(sx, -1.32, 1.6),
      new THREE.Vector3(sx, -1.2, 1.9),
    ];
    const skid = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(skidPts), 16, 0.065, 8, false), metalMat);
    group.add(skid);
    [-0.9, 0.9].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 8), metalMat);
      strut.position.set(sx * 0.85, -0.88, sz);
      strut.rotation.z = sx > 0 ? 0.35 : -0.35;
      group.add(strut);
    });
  });

  // Main 4-blade articulated rotor hub
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.24, -0.15);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.56, 14), metalMat);
  mast.position.y = -0.22;
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), metalMat);
  hubCap.scale.set(1, 0.5, 1);
  mainRotor.add(mast, hubCap);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 5.4), metalMat);
    blade.rotation.y = (i / 4) * Math.PI * 2;
    blade.position.set(Math.sin((i / 4) * Math.PI * 2) * 2.7, 0.04, Math.cos((i / 4) * Math.PI * 2) * 2.7);
    mainRotor.add(blade);
  }
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 0.65, 6.08);
  for (let i = 0; i < 2; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.45, 0.14), whiteMat);
    tb.rotation.x = (i / 2) * Math.PI;
    tailRotor.add(tb);
  }
  group.add(tailRotor);

  // Belly strobe & volumetric searchlight beam
  const strobeMat = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff1133, emissiveIntensity: 2.2 });
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), strobeMat);
  strobe.position.set(0, -0.68, 1.4);
  group.add(strobe);

  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), metalMat);
  gimbal.position.set(0, -0.92, -1.22);
  group.add(gimbal);

  const spotlightCone = createVolumetricBeam(0xe0f2fe, 0.28, 4.8, 22, 0.22);
  spotlightCone.geometry.translate(0, -11, 0);
  spotlightCone.position.set(0, -0.92, -1.22);
  group.add(spotlightCone);

  return { group, mainRotor, tailRotor, spotlightCone, strobeMat };
}

/**
 * Chamfered trapezoidal New Jersey concrete highway jersey barrier (ExtrudeGeometry)
 * with diagonal orange/white chevron panels and twin caged amber beacon lamps.
 */
export function createRoadBarrier(width = 4.4): { group: THREE.Group; flasher: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88, metalness: 0.05 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 });

  const jersey = new THREE.Shape();
  jersey.moveTo(-0.46, 0);
  jersey.lineTo(0.46, 0);
  jersey.lineTo(0.42, 0.24);
  jersey.lineTo(0.22, 0.56);
  jersey.lineTo(0.16, 1.18);
  jersey.lineTo(-0.16, 1.18);
  jersey.lineTo(-0.22, 0.56);
  jersey.lineTo(-0.42, 0.24);
  jersey.closePath();

  const bGeo = new THREE.ExtrudeGeometry(jersey, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  bGeo.rotateY(Math.PI / 2);
  bGeo.center();
  const concrete = new THREE.Mesh(bGeo, concreteMat);
  concrete.position.y = 0.6;
  concrete.castShadow = true;
  concrete.receiveShadow = true;
  group.add(concrete);

  // Diagonal hazard stripe board bolted along top
  const stripeCount = Math.max(5, Math.floor(width / 0.58));
  for (let i = 0; i < stripeCount; i++) {
    const sx = -width / 2 + 0.35 + (i * (width - 0.7)) / Math.max(1, stripeCount - 1);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.38), i % 2 === 0 ? orangeMat : whiteMat);
    panel.position.set(sx, 0.96, 0);
    group.add(panel);
  }

  const flasher = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.7 });
  [-width * 0.36, width * 0.36].forEach((fx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.34, 10), steelMat);
    post.position.set(fx, 1.24, 0);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 12), steelMat);
    cage.position.set(fx, 1.44, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), flasher);
    bulb.position.set(fx, 1.44, 0);
    group.add(post, cage, bulb);
  });

  return { group, flasher };
}

/**
 * Concave curved highway stunt launch ramp (ExtrudeGeometry) with side truss rails & glowing arrows!
 */
export function createStuntRamp(): THREE.Group {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.82 });

  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(8.5, 0);
  rampShape.lineTo(8.5, 2.35);
  rampShape.quadraticCurveTo(4.0, 0.85, 0, 0.14);
  rampShape.closePath();

  const geo = new THREE.ExtrudeGeometry(rampShape, {
    depth: 3.6,
    curveSegments: 16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.center();
  // Orient so low entry faces +Z (player approaches from +Z heading -Z)
  const deck = new THREE.Mesh(geo, deckMat);
  deck.position.set(0, 1.18, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Side chevron rails
  [-1.92, 1.92].forEach((sx) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.25, 4.1),
      new THREE.Vector3(sx, 1.05, 0),
      new THREE.Vector3(sx, 2.6, -4.1),
    ]);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 16, 0.09, 8, false), yellowMat);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), steelMat);
    strut.position.set(sx, 1.2, -3.7);
    g.add(rail, strut);
  });

  // Glowing takeoff strip across lip
  const lip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.45), yellowMat);
  lip.position.set(0, 2.38, -4.05);
  g.add(lip);

  return g;
}

/**
 * Multi-part metallic police stinger spike strip with rows of conical spikes.
 */
export function createSpikeStrip(width = 4.2): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.8 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.96 });
  const warnMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.45 });

  const mat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.72), baseMat);
  mat.position.y = 0.04;
  g.add(mat);

  [-width / 2 - 0.12, width / 2 + 0.12].forEach((ex) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.76, 12), warnMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(ex, 0.08, 0);
    g.add(cap);
  });

  const cols = Math.floor(width / 0.34);
  for (let c = 0; c < cols; c++) {
    const sx = -width / 2 + 0.25 + (c * (width - 0.5)) / Math.max(1, cols - 1);
    [-0.18, 0.18].forEach((sz) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 8), spikeMat);
      spike.position.set(sx, 0.22, sz);
      g.add(spike);
    });
  }
  return g;
}

/**
 * High-detail tapered highway safety cone (LatheGeometry) with reflective white collars.
 */
export function createTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf1f5f9, emissiveIntensity: 0.25, roughness: 0.25 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.07, 8), baseMat);
  base.position.y = 0.035;
  const coneProfile = [
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.08, 0.86),
    new THREE.Vector2(0.065, 0.9),
    new THREE.Vector2(0.0, 0.9),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(coneProfile, 18), orangeMat);
  body.castShadow = true;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.12, 18, 1, true), whiteMat);
  band1.position.y = 0.62;
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.185, 0.1, 18, 1, true), whiteMat);
  band2.position.y = 0.36;
  g.add(base, body, band1, band2);
  return g;
}

/**
 * Glowing emerald double-ended chrome wrench repair pickup.
 */
export function createRepairPickup(): THREE.Group {
  const g = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.3 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.15, 14), chromeMat);
  shaft.rotation.z = Math.PI / 4;
  const jaw1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 10, 16, Math.PI * 1.45), chromeMat);
  jaw1.position.set(0.46, 0.46, 0);
  jaw1.rotation.z = -0.35;
  const jaw2 = jaw1.clone();
  jaw2.position.set(-0.46, -0.46, 0);
  jaw2.rotation.z = Math.PI - 0.35;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.075, 10, 28), glowMat);
  halo.rotation.x = Math.PI / 2;
  g.add(shaft, jaw1, jaw2, halo);
  return g;
}

/**
 * Overhead steel highway gantry spanning the boulevard with illuminated Vice City exit sign.
 */
export function createHighwayGantry(roadWidth = 24, label = 'VICE CAUSEWAY', sub = 'ESCAPE -> 1.2 MI'): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.44, metalness: 0.82 });

  [-roadWidth / 2 - 1.2, roadWidth / 2 + 1.2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 10.6, 16), steelMat);
    post.position.set(px, 5.3, 0);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.9, 0.8, 8), steelMat);
    foot.position.set(px, 0.4, 0);
    g.add(post, foot);
  });

  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.2, 0.42, 0.65), steelMat);
  beamTop.position.set(0, 10.1, 0);
  const beamBot = beamTop.clone();
  beamBot.position.y = 8.9;
  g.add(beamTop, beamBot);

  for (let i = -5; i <= 5; i++) {
    const diag = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), steelMat);
    diag.position.set(i * 2.1, 9.5, 0);
    diag.rotation.z = i % 2 === 0 ? 0.62 : -0.62;
    g.add(diag);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f5132';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 72);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(sub, 256, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 3.2, 0.34),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.38,
      roughness: 0.34,
    })
  );
  sign.position.set(0, 9.5, 0.42);
  g.add(sign);

  return g;
}

/**
 * Glowing neon cyan/pink chevron boost strip embedded flush on the asphalt.
 */
export function createBoostPad(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.06, 5.2), frameMat);
  base.position.y = 0.04;
  g.add(base);

  [-1.3, 0, 1.3].forEach((cz) => {
    const lWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 1.15, 6, 10), neonMat);
    lWing.rotation.z = Math.PI / 2;
    lWing.rotation.y = 0.52;
    lWing.position.set(-0.5, 0.1, cz);
    const rWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 1.15, 6, 10), neonMat);
    rWing.rotation.z = Math.PI / 2;
    rWing.rotation.y = -0.52;
    rWing.position.set(0.5, 0.1, cz);
    g.add(lWing, rWing);
  });

  return g;
}

/**
 * Layered fanned Vice City cash stack pickup with curved gold band and glowing halo.
 */
export function createViceCashPickup(): THREE.Group {
  const g = new THREE.Group();
  const billMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.48,
    roughness: 0.34,
  });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.72 });

  for (let i = 0; i < 4; i++) {
    const layer = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 0.88), billMat);
    layer.position.y = -0.2 + i * 0.14;
    layer.rotation.y = (i - 1.5) * 0.08;
    layer.castShadow = true;
    g.add(layer);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 22), bandMat);
  band.rotation.y = Math.PI / 2;
  band.scale.set(1.0, 0.72, 1.0);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.075, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 1.25 })
  );
  halo.rotation.x = Math.PI / 2;
  g.add(band, halo);
  return g;
}

export interface PrivateJetRig {
  group: THREE.Group;
  leftFlame: THREE.Mesh;
  rightFlame: THREE.Mesh;
  damageAnchor: THREE.Object3D;
  navStrobes: THREE.MeshStandardMaterial;
}

/**
 * Sleek luxury twin-engine executive private jet with sculpted LatheGeometry fuselage,
 * rose-gold & navy cheatline stripe, cockpit glass, oval cabin windows, swept wings w/ winglets,
 * T-tail stabilizer, and twin turbofan nacelles with animated afterburner cones.
 * Faces -Z in local space.
 */
export function createPrivateJet(): PrivateJetRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdfbf7,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const stripePink = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.25,
    metalness: 0.35,
  });
  const stripeNavy = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.28,
    metalness: 0.5,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c4a6e,
    roughness: 0.08,
    metalness: 0.72,
    clearcoat: 1.0,
  });
  const windowLitMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.85,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const navStrobes = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.8,
  });

  // Sculpted streamlined fuselage (ascending Y for outward LatheGeometry normals, oriented along -Z after rotating X -PI/2)
  const fuseProfile = [
    new THREE.Vector2(0.0, -5.6),
    new THREE.Vector2(0.24, -5.25),
    new THREE.Vector2(0.58, -4.3),
    new THREE.Vector2(0.86, -3.1),
    new THREE.Vector2(0.95, -1.9),
    new THREE.Vector2(0.95, 1.2),
    new THREE.Vector2(0.88, 2.7),
    new THREE.Vector2(0.62, 4.1),
    new THREE.Vector2(0.22, 5.15),
    new THREE.Vector2(0.0, 5.6),
  ];
  const fuseGeo = new THREE.LatheGeometry(fuseProfile, 28);
  fuseGeo.computeVertexNormals();
  const fuselage = new THREE.Mesh(fuseGeo, bodyMat);
  fuselage.rotation.x = -Math.PI / 2;
  fuselage.scale.set(1.0, 1.0, 1.06);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  group.add(fuselage);

  // Subtle decorative cheatline rings along fuselage flanks
  [-1, 1].forEach((side) => {
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 7.6), stripeNavy);
    s1.position.set(side * 0.92, -0.1, 0.25);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 7.1), stripePink);
    s2.position.set(side * 0.93, 0.05, 0.15);
    group.add(s1, s2);

    // Oval cabin windows
    for (let i = 0; i < 6; i++) {
      const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.12, 4, 8), windowLitMat);
      win.rotation.z = Math.PI / 2;
      win.rotation.x = Math.PI / 2;
      win.position.set(side * 0.91, 0.26, -2.0 + i * 0.72);
      group.add(win);
    }
  });

  // Sleek wrap-around flush cockpit windshield & nose glare shield
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassMat
  );
  canopy.position.set(0, 0.3, -3.35);
  canopy.scale.set(0.84, 0.5, 1.38);
  const cockpitDivider = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.9), bodyMat);
  cockpitDivider.position.set(0, 0.45, -3.85);
  cockpitDivider.rotation.x = 0.55;
  group.add(canopy, cockpitDivider);

  // Swept low-mount main wings using extruded airfoil shape
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.0);
  wingShape.lineTo(5.6, 1.65);
  wingShape.lineTo(5.6, 2.35);
  wingShape.lineTo(0, 1.35);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((side) => {
    const w = new THREE.Mesh(wingGeo, bodyMat);
    w.scale.x = side;
    w.position.set(side * 0.55, -0.26, -0.2);
    w.rotation.z = side * 0.06;
    w.castShadow = true;
    w.receiveShadow = true;
    group.add(w);

    // Swept pink blended upward winglet anchored directly to the wingtip
    const wlShape = new THREE.Shape();
    wlShape.moveTo(0, 0);
    wlShape.lineTo(0.75, 0);
    wlShape.lineTo(1.05, 0.92);
    wlShape.lineTo(0.55, 0.92);
    wlShape.closePath();
    const wlGeo = new THREE.ExtrudeGeometry(wlShape, { depth: 0.08, bevelEnabled: false });
    wlGeo.rotateY(-Math.PI / 2);
    const winglet = new THREE.Mesh(wlGeo, stripePink);
    winglet.position.set(side * 6.08, 0.02, 1.42);
    winglet.rotation.z = side * -0.22;
    group.add(winglet);

    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), navStrobes);
    strobe.position.set(side * 6.26, 0.94, 2.15);
    group.add(strobe);
  });

  // Swept wing-root belly fairing connecting wings smoothly into fuselage
  const bellyFairing = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 2.6, 8, 16), bodyMat);
  bellyFairing.rotation.x = Math.PI / 2;
  bellyFairing.scale.set(1.18, 1.0, 0.52);
  bellyFairing.position.set(0, -0.58, 0.2);
  group.add(bellyFairing);

  // Swept T-Tail vertical fin oriented BACKWARD (+Z) + flush horizontal stabilizer
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(2.45, 0);
  finShape.lineTo(3.25, 2.55);
  finShape.lineTo(1.95, 2.55);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  finGeo.rotateY(-Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, stripeNavy);
  fin.position.set(0.08, 0.28, 2.25);
  fin.castShadow = true;
  group.add(fin);

  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 1.45), stripePink);
  finStripe.position.set(0, 2.12, 4.78);
  finStripe.rotation.x = -0.34;
  group.add(finStripe);

  const hTailShape = new THREE.Shape();
  hTailShape.moveTo(0, -0.45);
  hTailShape.lineTo(2.35, 0.65);
  hTailShape.lineTo(2.35, 1.05);
  hTailShape.lineTo(0, 0.65);
  hTailShape.closePath();
  const hTailGeo = new THREE.ExtrudeGeometry(hTailShape, { depth: 0.12, bevelEnabled: false });
  hTailGeo.rotateX(Math.PI / 2);
  const tBullet = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.35, 6, 12), bodyMat);
  tBullet.rotation.x = Math.PI / 2;
  tBullet.position.set(0, 2.86, 4.82);
  group.add(tBullet);
  [-1, 1].forEach((side) => {
    const hs = new THREE.Mesh(hTailGeo, bodyMat);
    hs.scale.x = side;
    hs.position.set(0, 2.88, 4.6);
    hs.castShadow = true;
    group.add(hs);
  });

  // Rear twin turbofan engine nacelles + pylons + flames
  const flames: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.85), metalMat);
    pylon.position.set(side * 1.05, 0.28, 3.1);
    group.add(pylon);

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.25, 20), bodyMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 1.48, 0.32, 3.2);
    pod.castShadow = true;
    group.add(pod);

    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.055, 8, 20), metalMat);
    intake.position.set(side * 1.48, 0.32, 2.08);
    group.add(intake);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.38, 16), darkMetal);
    core.rotation.x = Math.PI / 2;
    core.position.set(side * 1.48, 0.32, 4.38);
    group.add(core);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.4, 12), flameMat.clone());
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side * 1.48, 0.32, 5.55);
    group.add(flame);
    flames.push(flame);
  });

  const damageAnchor = new THREE.Object3D();
  damageAnchor.position.set(1.8, 0.2, 2.6);
  group.add(damageAnchor);

  return {
    group,
    leftFlame: flames[0],
    rightFlame: flames[1],
    damageAnchor,
    navStrobes,
  };
}

export interface FighterJetRig {
  group: THREE.Group;
  flames: THREE.Mesh[];
  muzzleFlash: THREE.Mesh;
}

/**
 * Aggressive interceptor fighter jet with sharp needle nose, tinted bubble canopy,
 * delta wings, twin canted vertical tails, underwing missiles, and glowing afterburners.
 * Faces -Z in local space.
 */
export function createFighterJet(): FighterJetRig {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.34,
    metalness: 0.4,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.08,
    metalness: 0.85,
    clearcoat: 1.0,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.8 });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 6.2, 14), hullMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.3, 1.0, 0.68);
  body.castShadow = true;
  group.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 14), darkMat);
  nose.rotation.x = -Math.PI / 2;
  nose.scale.set(1.1, 1.0, 0.72);
  nose.position.set(0, 0, -4.4);
  group.add(nose);

  const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.65, 8, 14), canopyMat);
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(0, 0.38, -1.75);
  group.add(canopy);

  // Delta swept wings
  const deltaShape = new THREE.Shape();
  deltaShape.moveTo(0, -1.6);
  deltaShape.lineTo(3.85, 1.7);
  deltaShape.lineTo(3.85, 2.35);
  deltaShape.lineTo(0, 2.1);
  deltaShape.closePath();
  const deltaGeo = new THREE.ExtrudeGeometry(deltaShape, { depth: 0.12, bevelEnabled: false });
  deltaGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(deltaGeo, hullMat);
    wing.scale.x = side;
    wing.position.set(side * 0.45, 0, -0.25);
    wing.castShadow = true;
    group.add(wing);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 0.65), trimMat);
    stripe.position.set(side * 3.15, 0.02, 1.4);
    group.add(stripe);

    // Twin swept canted vertical stabilizers
    const vTailShape = new THREE.Shape();
    vTailShape.moveTo(0, 0);
    vTailShape.lineTo(1.55, 0);
    vTailShape.lineTo(2.05, 1.4);
    vTailShape.lineTo(1.18, 1.4);
    vTailShape.closePath();
    const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, { depth: 0.08, bevelEnabled: false });
    vTailGeo.rotateY(-Math.PI / 2);
    const tail = new THREE.Mesh(vTailGeo, hullMat);
    tail.position.set(side * 0.68, 0.14, 1.45);
    tail.rotation.z = side * -0.3;
    group.add(tail);

    // Underwing dummy missile
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.65, 8), trimMat);
    m.rotation.x = Math.PI / 2;
    m.position.set(side * 2.15, -0.24, 0.85);
    group.add(m);
  });

  const flames: THREE.Mesh[] = [];
  [-0.36, 0.36].forEach((ex) => {
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.5, 12), darkMat);
    noz.rotation.x = Math.PI / 2;
    noz.position.set(ex, 0, 3.25);
    group.add(noz);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 10), flameMat.clone());
    flame.rotation.x = Math.PI / 2;
    flame.position.set(ex, 0, 4.55);
    group.add(flame);
    flames.push(flame);
  });

  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    })
  );
  muzzleFlash.position.set(0, -0.1, -5.85);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, flames, muzzleFlash };
}

/**
 * Air-to-air homing missile with white body, red warning band, swept tail fins, and rocket exhaust.
 * Faces -Z in local space.
 */
export function createMissile(): { group: THREE.Group; exhaust: THREE.Mesh } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.25 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 12), bodyMat);
  tube.rotation.x = Math.PI / 2;
  group.add(tube);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 12), redMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.42;
  group.add(nose);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.26, 12), redMat);
  band.rotation.x = Math.PI / 2;
  band.position.z = -0.5;
  group.add(band);

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.48), darkMat);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    fin.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.82);
    fin.rotation.z = a;
    group.add(fin);
  }

  const exhaust = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 1.9, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.z = 2.0;
  group.add(exhaust);

  return { group, exhaust };
}

/**
 * Striped tropical beach umbrella with tilted wooden pole and scalloped valance.
 */
export function createBeachUmbrella(colorHex = 0xf472b6): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 2.7, 10),
    new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.78 })
  );
  pole.position.y = 1.35;
  pole.castShadow = true;
  g.add(pole);

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.95, 0.68, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65, side: THREE.DoubleSide })
  );
  canopy.position.y = 2.48;
  canopy.castShadow = true;
  g.add(canopy);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.94, 0.06, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xfff8dc, roughness: 0.7 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 2.16;
  g.add(band);

  g.rotation.z = 0.08;
  return g;
}

/**
 * Slatted teak beach lounge chair with bright folded towel cushion.
 */
export function createBeachLoungeChair(towelColor = 0x38bdf8): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.72 });
  const cushion = new THREE.MeshStandardMaterial({ color: towelColor, roughness: 0.85 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 1.95), wood);
  frame.position.y = 0.34;
  frame.castShadow = true;
  g.add(frame);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.85), wood);
  back.position.set(0, 0.62, -0.78);
  back.rotation.x = -0.72;
  back.castShadow = true;
  g.add(back);

  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 1.45), cushion);
  towel.position.set(0, 0.42, 0.18);
  g.add(towel);

  [[-0.34, -0.75], [0.34, -0.75], [-0.34, 0.75], [0.34, 0.75]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), wood);
    leg.position.set(lx, 0.17, lz);
    g.add(leg);
  });

  return g;
}

