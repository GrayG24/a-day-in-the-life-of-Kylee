import * as THREE from 'three';
import { applyStudioEnvironment, disposeSceneResources } from '../engine/renderer';
import {
  createBillboardTexture,
  createBuildingFacadeTexture,
  createSandTexture,
  createSkyDome,
} from '../engine/textures';
import {
  createBloomCan,
  createCharacter,
  createDrone,
  createPalmTree,
  createStylizedBird,
} from '../engine/characterBuilder';
import { createBeachLoungeChair, createBeachUmbrella, createTikiCabana } from '../engine/cityAssets';
import { createVolumetricBeam } from '../engine/postEffects';
import { SceneController } from '../types/game';

/**
 * Reworked Main Menu scene: grounded sunset coastal boardwalk & sandy beach cove
 * overlooking a shimmering turquoise bay with a distant glowing city skyline,
 * soft volumetric sunset rays, Kylee/Crispy/Joe gathered by a Bloom can, and
 * the pigeon + drone cruising overhead. Zero floating island cone!
 */
export function createMenuScene(renderer: THREE.WebGLRenderer): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1436);
  scene.fog = new THREE.FogExp2(0x4c2459, 0.0085);
  applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 450);
  camera.position.set(-4.2, 3.8, 13.8);

  // Warm sunset gradient dome
  const sky = createSkyDome('#18103a', '#7c2d64', '#fbb6a0', 260);
  scene.add(sky);

  // Glowing sunset orb over the distant bay
  const sunOrb = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, fog: false })
  );
  sunOrb.position.set(22, 16, -120);
  scene.add(sunOrb);

  // Balanced sunset 3-point lighting
  const hemi = new THREE.HemisphereLight(0xfde2e8, 0x1e293b, 1.05);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffedd5, 2.2);
  keyLight.position.set(16, 20, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rimLight.position.set(-14, 10, -14);
  scene.add(rimLight);

  // Endless shimmering sunset bay ocean
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.18,
      metalness: 0.32,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
    })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.35;
  scene.add(ocean);

  // Grounded foreground sandy beach peninsula curving gently into the bay
  const sandTex = createSandTexture(renderer);
  sandTex.repeat.set(6, 6);
  const sandMat = new THREE.MeshStandardMaterial({
    map: sandTex,
    color: 0xf7dfc0,
    roughness: 0.92,
  });

  const beachMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 22, 1.1, 44),
    sandMat
  );
  beachMesh.scale.set(1.35, 1.0, 0.85);
  beachMesh.position.set(3.2, -0.52, 2.5);
  beachMesh.receiveShadow = true;
  scene.add(beachMesh);

  // Gentle lapping shoreline foam crescent
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(18.2, 19.6, 52),
    new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.scale.set(1.35, 0.85, 1);
  foam.position.set(3.2, -0.3, 2.5);
  scene.add(foam);

  // Wooden coastal boardwalk pier jutting out toward the skyline
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.84 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const pier = new THREE.Group();
  for (let i = 0; i < 20; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.52), i % 2 === 0 ? woodMat : darkWoodMat);
    plank.position.set(0, 0.08, -i * 0.6);
    plank.receiveShadow = true;
    pier.add(plank);
  }
  [-2.35, 2.35].forEach((px) => {
    for (let i = 0; i < 5; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.65, 10), darkWoodMat);
      post.position.set(px, 0.35, -i * 2.8);
      post.castShadow = true;
      pier.add(post);
    }
  });
  pier.position.set(4.5, 0.05, -2.5);
  pier.rotation.y = -0.22;
  scene.add(pier);

  // Cozy beach props grounding the left-to-right hero composition
  const tiki = createTikiCabana();
  tiki.position.set(9.2, 0.02, -4.6);
  tiki.rotation.y = -0.68;
  tiki.scale.setScalar(0.95);
  scene.add(tiki);

  const umb = createBeachUmbrella(0xf472b6);
  umb.position.set(6.4, 0.02, 2.8);
  scene.add(umb);

  const chair = createBeachLoungeChair(0x38bdf8);
  chair.position.set(5.4, 0.02, 4.1);
  chair.rotation.y = -0.65;
  scene.add(chair);

  // Natural curving coastal palm trees
  const palmConfigs: [number, number, number, number][] = [
    [7.8, 0.02, 0.2, 1.15],
    [11.2, 0.02, -1.6, 1.05],
    [-2.4, 0.02, -4.8, 1.0],
    [1.8, 0.02, -6.5, 1.2],
  ];
  const palms: THREE.Group[] = [];
  palmConfigs.forEach(([x, y, z, s], i) => {
    const p = createPalmTree(s);
    p.position.set(x, y, z);
    p.rotation.y = i * 1.6 + 0.5;
    scene.add(p);
    palms.push(p);
  });

  // Distant glowing Vice/NYC coastal skyline across the bay
  const skyline = new THREE.Group();
  const bldgConfigs: [number, number, number, number, string, string][] = [
    [-26, 22, -78, 8, '#1e293b', '#f472b6'],
    [-14, 34, -84, 9, '#1f1d38', '#38bdf8'],
    [-2, 26, -90, 10, '#231f42', '#fbbf24'],
    [12, 40, -86, 11, '#1c2541', '#f9a8d4'],
    [28, 30, -80, 9, '#1e293b', '#22d3ee'],
    [42, 24, -76, 8, '#281e3f', '#fb7185'],
    [54, 32, -82, 10, '#172554', '#fde047'],
  ];
  bldgConfigs.forEach(([bx, bh, bz, bw, wall, win], idx) => {
    const tex = createBuildingFacadeTexture(renderer, wall, win, '#0f172a', 5, Math.max(6, Math.round(bh / 4)));
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bw * 0.85),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.25 })
    );
    tower.position.set(bx, bh / 2 - 0.5, bz);
    skyline.add(tower);

    if (idx === 1 || idx === 3) {
      const bTex = createBillboardTexture(renderer, {
        theme: idx === 3 ? 'bloom' : 'familyFriendly',
        brand: idx === 3 ? 'Bloom' : 'Family Friendly',
        headline: idx === 3 ? 'Bloom' : 'FAMILY FRIENDLY',
        subline: idx === 3 ? 'Sparkling Energy' : 'New Videos Weekly',
        cta: idx === 3 ? 'Sip Sparkling' : 'Subscribe',
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 4.05),
        new THREE.MeshStandardMaterial({
          map: bTex,
          emissiveMap: bTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.36,
          roughness: 0.3,
        })
      );
      sign.position.set(bx, bh * 0.65, bz + bw * 0.44);
      skyline.add(sign);
    }
  });
  scene.add(skyline);

  // Soft volumetric sunset sky glow rays behind skyline
  const ray1 = createVolumetricBeam(0xf9a8d4, 2.5, 22, 85, 0.09);
  ray1.position.set(16, 22, -62);
  ray1.rotation.z = 0.28;
  const ray2 = createVolumetricBeam(0xfde68a, 3.0, 26, 95, 0.08);
  ray2.position.set(28, 25, -72);
  ray2.rotation.z = -0.22;
  scene.add(ray1, ray2);

  // Cast gathered cleanly on the sunlit beach stage (right-framed so left menu buttons breathe!)
  const kylee = createCharacter('kylee', renderer);
  kylee.root.position.set(2.4, 0.03, 2.1);
  kylee.root.rotation.y = -0.35;
  kylee.setExpression('happy');
  scene.add(kylee.root);

  const menuBloom = createBloomCan(renderer, true);
  menuBloom.scale.setScalar(1.3);
  menuBloom.position.set(3.25, 0.03, 2.45);
  menuBloom.rotation.y = -0.4;
  scene.add(menuBloom);

  const crispy = createCharacter('crispy', renderer);
  crispy.root.position.set(0.3, 0.03, 1.5);
  crispy.root.rotation.y = 0.5;
  crispy.setExpression('happy');
  scene.add(crispy.root);

  const joe = createCharacter('joe', renderer);
  joe.root.position.set(4.1, 0.03, 1.25);
  joe.root.rotation.y = -0.58;
  joe.setExpression('intense');
  scene.add(joe.root);

  // Soaring pigeon & orbiting drone overhead
  const bird = createStylizedBird();
  bird.root.scale.setScalar(0.95);
  scene.add(bird.root);

  const drone = createDrone();
  drone.root.scale.setScalar(0.88);
  scene.add(drone.root);

  // Gentle warm sunset dust motes / stars high in sky
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 140;
    starPos[i * 3 + 1] = 14 + Math.random() * 48;
    starPos[i * 3 + 2] = -25 - Math.random() * 90;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.24, transparent: true, opacity: 0.72 })
  );
  scene.add(stars);

  let mouseX = 0;
  let mouseY = 0;
  const onPointerMove = (e: PointerEvent) => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointerMove);

  const lookTarget = new THREE.Vector3(2.8, 2.0, -4.0);

  return {
    update: (dt: number, elapsed: number) => {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, -2.4 + mouseX * 1.15, 2.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.6 - mouseY * 0.5, 2.5, dt);
      camera.lookAt(lookTarget);

      const foamPulse = 1 + Math.sin(elapsed * 1.1) * 0.015;
      foam.scale.set(1.35 * foamPulse, 0.85 * foamPulse, 1);

      palms.forEach((p, idx) => {
        p.rotation.z = Math.sin(elapsed * 0.85 + idx * 1.3) * 0.024;
      });

      kylee.animate(elapsed, 'wave', 0.8);
      crispy.animate(elapsed + 1.1, 'impress', 0.9);
      joe.animate(elapsed + 0.5, 'idle', 0.7);

      const bt = elapsed * 0.75;
      const bx = 2.6 + Math.sin(bt) * 6.4;
      const bz = -2.0 + Math.sin(bt * 2) * 3.8;
      const by = 6.2 + Math.cos(bt * 2) * 0.65;
      const nbx = 2.6 + Math.sin(bt + 0.05) * 6.4;
      const nbz = -2.0 + Math.sin((bt + 0.05) * 2) * 3.8;
      bird.root.position.set(bx, by, bz);
      bird.root.lookAt(nbx, by, nbz);
      bird.animate(elapsed, 11);

      const dtAngle = -elapsed * 0.65;
      const dx = 1.6 + Math.cos(dtAngle) * 4.4;
      const dz = -1.8 + Math.sin(dtAngle) * 3.4;
      const dy = 4.6 + Math.sin(elapsed * 2.0) * 0.3;
      drone.root.position.set(dx, dy, dz);
      drone.root.rotation.y = -dtAngle;
      drone.animate(elapsed, 0.25);

      renderer.render(scene, camera);
    },
    resize: (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    dispose: () => {
      window.removeEventListener('pointermove', onPointerMove);
      disposeSceneResources(scene);
    },
  };
}
