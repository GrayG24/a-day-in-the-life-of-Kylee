import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { CharacterAnimState, CharacterId } from './characterBuilder';

/**
 * Optional manifest mapping character IDs to local or hosted rigged GLB/GLTF assets.
 * Leave entries unset to use the sculpted procedural character rigs with zero 404 requests.
 */
export const CHARACTER_GLB_MANIFEST: Partial<Record<CharacterId, string>> = {};

export interface LoadedGltfCharacter {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<CharacterAnimState, THREE.AnimationAction>>;
  play: (state: CharacterAnimState, fadeSeconds?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

const CLIP_MATCHERS: Record<CharacterAnimState, RegExp> = {
  idle: /idle|stand|breath/i,
  walk: /walk|stroll/i,
  run: /run|sprint|jog/i,
  turn: /turn|pivot/i,
  jump: /jump|hop/i,
  land: /land|fall_end/i,
  lookAround: /look|survey/i,
  talk: /talk|speak|chat/i,
  wave: /wave|greet/i,
  eat: /eat|drink/i,
  impress: /pose|show|flex/i,
  shock: /shock|surpris|startl/i,
  flying: /fly|float|air/i,
  fall: /fall/i,
  attack: /attack|punch|smash|hit/i,
  drySpoon: /work|wipe|craft/i,
  sit: /sit/i,
  lookUp: /look_?up/i,
  blessed: /celebrat|cheer|dance|victory/i,
};

const loader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF>>();

function loadCachedGltf(url: string): Promise<GLTF> {
  const cached = gltfCache.get(url);
  if (cached) return cached;
  const promise = new Promise<GLTF>((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
  gltfCache.set(url, promise);
  return promise;
}

/**
 * Loads a rigged GLB/GLTF character if configured in CHARACTER_GLB_MANIFEST.
 * Automatically normalizes height, enables shadow casting, and binds clips by name.
 */
export async function loadCharacterGltf(
  id: CharacterId,
  targetHeight = 1.72
): Promise<LoadedGltfCharacter | null> {
  const url = CHARACTER_GLB_MANIFEST[id];
  if (!url) return null;

  try {
    const gltf = await loadCachedGltf(url);
    const root = new THREE.Group();
    const model = gltf.scene.clone(true);

    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale = size.y > 0.001 ? targetHeight / size.y : 1;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    root.add(model);

    const mixer = new THREE.AnimationMixer(model);
    const actions: Partial<Record<CharacterAnimState, THREE.AnimationAction>> = {};
    (Object.keys(CLIP_MATCHERS) as CharacterAnimState[]).forEach((state) => {
      const matcher = CLIP_MATCHERS[state];
      const clip = gltf.animations.find((c) => matcher.test(c.name));
      if (clip) {
        actions[state] = mixer.clipAction(clip);
      }
    });

    let current: THREE.AnimationAction | null = actions.idle ?? null;
    if (current) current.play();

    return {
      root,
      mixer,
      actions,
      play: (state: CharacterAnimState, fadeSeconds = 0.22) => {
        const next = actions[state] ?? actions.idle;
        if (!next || next === current) return;
        next.reset().fadeIn(fadeSeconds).play();
        if (current) current.fadeOut(fadeSeconds);
        current = next;
      },
      update: (dt: number) => mixer.update(dt),
      dispose: () => {
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
      },
    };
  } catch (err) {
    console.warn(`GLTF pipeline fallback for "${id}":`, err);
    return null;
  }
}
