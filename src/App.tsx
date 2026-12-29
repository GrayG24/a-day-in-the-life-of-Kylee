/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChapterProgress,
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  GameSettings,
  HudSnapshot,
  LevelCompletionData,
  LEVELS,
  ModalId,
  SceneController,
  ScreenId,
} from './types/game';
import { GameCanvas } from './components/GameCanvas';
import { MainMenu } from './components/MainMenu';
import { HudOverlay } from './components/HudOverlay';
import { Modals } from './components/Modals';
import { soundEngine } from './audio/soundEngine';

const SETTINGS_KEY = 'kylee_chaos_settings_v1';
const PROGRESS_KEY = 'kylee_chaos_progress_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [modal, setModal] = useState<ModalId>('none');
  const [settings, setSettings] = useState<GameSettings>(() => loadJson(SETTINGS_KEY, DEFAULT_SETTINGS));
  const [progress, setProgress] = useState<ChapterProgress>(() => {
    const loaded = loadJson(PROGRESS_KEY, DEFAULT_PROGRESS);
    return {
      ...DEFAULT_PROGRESS,
      ...loaded,
      levelStats: {
        level1: { ...DEFAULT_PROGRESS.levelStats.level1, ...(loaded.levelStats?.level1 ?? {}) },
        level2: { ...DEFAULT_PROGRESS.levelStats.level2, ...(loaded.levelStats?.level2 ?? {}) },
        level3: { ...DEFAULT_PROGRESS.levelStats.level3, ...(loaded.levelStats?.level3 ?? {}) },
      },
    };
  });
  const [hud, setHud] = useState<HudSnapshot>({});
  const controllerRef = useRef<SceneController | null>(null);

  // Persist preferences & chapter progress locally
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    soundEngine.applySettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  // Menu ambience & clean HUD reset on screen transitions
  useEffect(() => {
    if (screen === 'menu') {
      soundEngine.setAmbience('menu');
      soundEngine.setMuffled(0);
      setHud({});
    }
  }, [screen]);

  // Escape key pauses active gameplay or closes open modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      if (modal !== 'none') {
        setModal('none');
      } else if (screen !== 'menu') {
        setModal('pause');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, screen]);

  const unlockAudio = useCallback(() => {
    soundEngine.init();
    soundEngine.playSfx('uiClick');
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.init();
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleSelectLevel = useCallback(
    (id: Exclude<ScreenId, 'menu'>) => {
      unlockAudio();
      setHud({});
      setModal('none');
      setScreen(id);
    },
    [unlockAudio]
  );

  const handleReturnMenu = useCallback(() => {
    unlockAudio();
    setModal('none');
    setHud({});
    setScreen('menu');
  }, [unlockAudio]);

  const handleRestartLevel = useCallback(() => {
    unlockAudio();
    setModal('none');
    setHud({});
    controllerRef.current?.restart?.();
  }, [unlockAudio]);

  const handleHudAction = useCallback((action: string) => {
    soundEngine.init();
    soundEngine.playSfx('uiClick', 1.0, 0.45);
    controllerRef.current?.onAction?.(action);
  }, []);

  const handleLevelComplete = useCallback(
    (level: 'level1' | 'level2' | 'level3', data?: LevelCompletionData) => {
      setProgress((prev) => {
        const prevStat = prev.levelStats[level];
        const nextStat = {
          bestScore:
            data?.score != null
              ? prevStat.bestScore == null
                ? data.score
                : Math.max(prevStat.bestScore, data.score)
              : prevStat.bestScore,
          bestTime:
            data?.completionTime != null
              ? prevStat.bestTime == null
                ? data.completionTime
                : Math.min(prevStat.bestTime, data.completionTime)
              : prevStat.bestTime,
          bestCollectibles:
            data?.collectiblesFound != null
              ? prevStat.bestCollectibles == null
                ? data.collectiblesFound
                : Math.max(prevStat.bestCollectibles, data.collectiblesFound)
              : prevStat.bestCollectibles,
          totalCollectibles: data?.collectiblesTotal ?? prevStat.totalCollectibles,
        };
        const next: ChapterProgress = {
          ...prev,
          levelStats: {
            ...prev.levelStats,
            [level]: nextStat,
          },
        };
        if (level === 'level1') {
          next.level1Complete = true;
          if (data?.distance != null) {
            next.bestDropDistance =
              prev.bestDropDistance == null ? data.distance : Math.min(prev.bestDropDistance, data.distance);
          }
        } else if (level === 'level2') {
          next.level2Complete = true;
        } else {
          next.level3Complete = true;
          next.chapterComplete = true;
        }
        return next;
      });
    },
    []
  );

  const activeMeta = LEVELS.find((l) => l.id === screen);
  const paused = modal === 'pause' || (screen !== 'menu' && modal !== 'none');

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b0d14]">
      <GameCanvas
        screen={screen}
        settings={settings}
        paused={paused}
        onHudUpdate={setHud}
        onLevelComplete={handleLevelComplete}
        onAdvanceScreen={(next) => {
          setHud({});
          setModal('none');
          setScreen(next);
        }}
        controllerRef={controllerRef}
      />

      {screen === 'menu' && (
        <MainMenu
          progress={progress}
          muted={settings.muted}
          onPlay={() => handleSelectLevel('level1')}
          onLevelSelect={() => {
            unlockAudio();
            setModal('levels');
          }}
          onSettings={() => {
            unlockAudio();
            setModal('settings');
          }}
          onCredits={() => {
            unlockAudio();
            setModal('credits');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen !== 'menu' && activeMeta && (
        <HudOverlay
          levelNumber={activeMeta.number}
          levelTitle={activeMeta.title}
          hud={hud}
          muted={settings.muted}
          onPause={() => {
            unlockAudio();
            setModal('pause');
          }}
          onRestart={handleRestartLevel}
          onToggleMute={handleToggleMute}
          onAction={handleHudAction}
          onMenu={handleReturnMenu}
        />
      )}

      <Modals
        modal={modal}
        progress={progress}
        settings={settings}
        onClose={() => {
          unlockAudio();
          setModal('none');
        }}
        onSelectLevel={handleSelectLevel}
        onUpdateSettings={(next) => setSettings(next)}
        onRestartLevel={handleRestartLevel}
        onReturnMenu={handleReturnMenu}
        onResetProgress={() => {
          unlockAudio();
          setProgress(DEFAULT_PROGRESS);
        }}
      />
    </main>
  );
}
