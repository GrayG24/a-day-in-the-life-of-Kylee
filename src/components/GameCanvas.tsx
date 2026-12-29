import { useEffect, useRef, useState } from 'react';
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
  controllerRef: React.MutableRefObject<SceneController | null>;
}

export function GameCanvas({
  screen,
  settings,
  paused,
  onHudUpdate,
  onLevelComplete,
  onAdvanceScreen,
  controllerRef,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hudCbRef = useRef(onHudUpdate);
  const completeCbRef = useRef(onLevelComplete);
  const advanceCbRef = useRef(onAdvanceScreen);
  const settingsRef = useRef(settings);
  const pausedRef = useRef(paused);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  hudCbRef.current = onHudUpdate;
  completeCbRef.current = onLevelComplete;
  advanceCbRef.current = onAdvanceScreen;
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
    const renderer = createGameRenderer(container, settingsRef.current);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let controller: SceneController | null = null;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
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
          afterDraw(renderer, tick, (id) => {
            timerId = id;
          });
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      if (isSoftwareGl) {
        afterDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const boot = async () => {
      if (screen === 'menu') {
        setLoadingText(null);
        controller = createMenuScene(renderer);
      } else if (screen === 'level1') {
        setLoadingText('Loading Times Square...');
        controller = await createLevel1BirdIncident(renderer, {
          settings: settingsRef.current,
          onHud: (h) => hudCbRef.current(h),
          onComplete: (data) => completeCbRef.current('level1', data),
          onNext: () => advanceCbRef.current('level2'),
          onMenu: () => advanceCbRef.current('menu'),
        });
      } else if (screen === 'level2') {
        setLoadingText('Loading Neighborhood Plaza...');
        controller = await createLevel2FamilyFriendly(renderer, {
          settings: settingsRef.current,
          onHud: (h) => hudCbRef.current(h),
          onComplete: (data) => completeCbRef.current('level2', data),
          onNext: () => advanceCbRef.current('level3'),
          onMenu: () => advanceCbRef.current('menu'),
        });
      } else {
        setLoadingText('Launching Vice Boulevard...');
        controller = await createLevel3ViceChase(renderer, {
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
    };

    boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controller?.dispose();
      controllerRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [screen, controllerRef]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0d14]">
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
    </div>
  );
}
