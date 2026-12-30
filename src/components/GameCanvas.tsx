import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { GameSettings, HudSnapshot, LevelCompletionData, SceneController, ScreenId } from '../types/game';
import { afterDraw, createGameRenderer, isSoftwareGl } from '../engine/renderer';
import { createMenuScene } from '../levels/menuScene';
import { createLevel1BirdIncident } from '../levels/level1BirdIncident';
import { createLevel2FamilyFriendly } from '../levels/level2FamilyFriendly';
import { createLevel3ViceChase } from '../levels/level3ViceChase';

interface GameCanvasProps {
  screen: ScreenId;
  settings: GameSettings;
  paused: boolean;
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (level: 'level1' | 'level2' | 'level3', data?: LevelCompletionData) => void;
  onAdvanceScreen: (screen: ScreenId) => void;
  onSecretTrigger?: () => void;
  controllerRef: React.MutableRefObject<SceneController | null>;
}

export function GameCanvas({
  screen,
  settings,
  paused,
  onHudUpdate,
  onLevelComplete,
  onAdvanceScreen,
  onSecretTrigger,
  controllerRef,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hudCbRef = useRef(onHudUpdate);
  const completeCbRef = useRef(onLevelComplete);
  const advanceCbRef = useRef(onAdvanceScreen);
  const secretCbRef = useRef(onSecretTrigger);
  const settingsRef = useRef(settings);
  const pausedRef = useRef(paused);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  hudCbRef.current = onHudUpdate;
  completeCbRef.current = onLevelComplete;
  advanceCbRef.current = onAdvanceScreen;
  secretCbRef.current = onSecretTrigger;
  settingsRef.current = settings;
  pausedRef.current = paused;

  useEffect(() => {
    controllerRef.current?.setPaused?.(paused);
  }, [paused, controllerRef]);

  useEffect(() => {
    controllerRef.current?.setSettings?.(settings);
  }, [settings, controllerRef]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let timerId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    setLoadError(null);

    try {
      renderer = createGameRenderer(container, settingsRef.current);
    } catch (err) {
      console.error('WebGL initialization failed:', err);
      setLoadingText(null);
      setLoadError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL graphics.');
      return;
    }

    const activeRenderer = renderer;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    activeRenderer.domElement.addEventListener('webglcontextlost', onContextLost);
    activeRenderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let controller: SceneController | null = null;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      activeRenderer.setSize(w, h);
      controller?.resize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const startLoop = () => {
      let lastTime = performance.now();
      let elapsed = 0;
      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const dt = pausedRef.current ? 0 : rawDt;
        if (!pausedRef.current) elapsed += dt;

        try {
          controller?.update(dt, elapsed);
        } catch (err) {
          console.error('Render tick error:', err);
        }

        if (isSoftwareGl) {
          afterDraw(activeRenderer, tick, (id) => {
            timerId = id;
          });
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      if (isSoftwareGl) {
        afterDraw(activeRenderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const boot = async () => {
      try {
        if (screen === 'menu') {
          setLoadingText(null);
          controller = createMenuScene(activeRenderer, () => secretCbRef.current?.());
        } else if (screen === 'level1') {
          setLoadingText('Loading Times Square...');
          controller = await createLevel1BirdIncident(activeRenderer, {
            settings: settingsRef.current,
            onHud: (h) => hudCbRef.current(h),
            onComplete: (data) => completeCbRef.current('level1', data),
            onNext: () => advanceCbRef.current('level2'),
            onMenu: () => advanceCbRef.current('menu'),
          });
        } else if (screen === 'level2') {
          setLoadingText('Loading Neighborhood Plaza...');
          controller = await createLevel2FamilyFriendly(activeRenderer, {
            settings: settingsRef.current,
            onHud: (h) => hudCbRef.current(h),
            onComplete: (data) => completeCbRef.current('level2', data),
            onNext: () => advanceCbRef.current('level3'),
            onMenu: () => advanceCbRef.current('menu'),
          });
        } else {
          setLoadingText('Launching Vice Boulevard...');
          controller = await createLevel3ViceChase(activeRenderer, {
            settings: settingsRef.current,
            onHud: (h) => hudCbRef.current(h),
            onComplete: (data) => completeCbRef.current('level3', data),
            onMenu: () => advanceCbRef.current('menu'),
          });
        }

        if (disposed) {
          controller?.dispose();
          return;
        }

        controllerRef.current = controller;
        controller?.setPaused?.(pausedRef.current);
        setLoadingText(null);
        handleResize();
        startLoop();
      } catch (err) {
        console.error('Scene boot failed:', err);
        if (!disposed) {
          setLoadingText(null);
          setLoadError(err instanceof Error ? err.message : 'Unable to load the 3D scene.');
        }
      }
    };

    boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      activeRenderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      activeRenderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controller?.dispose();
      controllerRef.current = null;
      activeRenderer.dispose();
      if (activeRenderer.domElement.parentNode === container) {
        container.removeChild(activeRenderer.domElement);
      }
    };
  }, [screen, controllerRef]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#1f1436] via-[#5c234d] to-[#b86b77]">
      <div ref={mountRef} className="w-full h-full" />
      {loadingText && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b0d14]/90 text-white">
          <div className="text-center">
            <div className="font-display text-2xl font-bold tracking-tight text-amber-300">{loadingText}</div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">Initializing 3D World &amp; Physics</div>
          </div>
        </div>
      )}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0b0d14] text-white">
          <div className="text-center max-w-md px-6">
            <h2 className="font-display text-2xl font-bold text-amber-300">Graphics Context Paused</h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL temporarily lost its rendering context. It will restore automatically in a moment.
            </p>
          </div>
        </div>
      )}
      {loadError && screen !== 'menu' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#120618]/92 text-white px-6">
          <div className="coquette-card-solid max-w-md rounded-3xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-pink-200">Unable to Start 3D Scene</h2>
            <p className="mt-2 text-sm text-pink-100/80">{loadError}</p>
            <button
              onClick={() => advanceCbRef.current('menu')}
              className="mt-5 rounded-full bg-gradient-to-r from-pink-300 to-amber-200 px-6 py-2 text-sm font-bold text-[#2b0f27]"
            >
              Back to Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
