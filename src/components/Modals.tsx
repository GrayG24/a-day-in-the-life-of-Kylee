import { X, Play, RotateCcw, Home, Heart, Sparkles } from 'lucide-react';
import { ChapterProgress, GameSettings, LEVELS, ModalId, ScreenId } from '../types/game';
import { CoquetteBow } from './MainMenu';

interface ModalsProps {
  modal: ModalId;
  progress: ChapterProgress;
  settings: GameSettings;
  onClose: () => void;
  onSelectLevel: (id: Exclude<ScreenId, 'menu'>) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onRestartLevel: () => void;
  onReturnMenu: () => void;
  onResetProgress: () => void;
}

export function Modals({
  modal,
  progress,
  settings,
  onClose,
  onSelectLevel,
  onUpdateSettings,
  onRestartLevel,
  onReturnMenu,
  onResetProgress,
}: ModalsProps) {
  if (modal === 'none') return null;

  const isDone = (id: Exclude<ScreenId, 'menu'>) => {
    if (id === 'level1') return progress.level1Complete;
    if (id === 'level2') return progress.level2Complete;
    return progress.level3Complete;
  };

  return (
    <div className="animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-[#120618]/74 px-4 py-6">
      <div className="coquette-card-solid relative w-full max-w-2xl rounded-3xl p-6 sm:p-8">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-pink-200/25 bg-pink-200/10 text-pink-100 hover:bg-pink-300/25 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {modal === 'levels' && (
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-pink-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>Chapter One</span>
            </div>
            <h2 className="font-display italic mt-1 text-3xl font-bold text-[#fff7fa]">Level Select</h2>
            <p className="mt-1 text-sm text-pink-100/80">
              All three episodes are unlocked so you can jump straight into any moment.
            </p>
            <div className="coquette-lace-divider mt-4" />
            <div className="mt-5 flex flex-col gap-3">
              {LEVELS.map((lvl) => {
                const done = isDone(lvl.id);
                return (
                  <button
                    key={lvl.id}
                    onClick={() => onSelectLevel(lvl.id)}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-pink-200/20 bg-pink-100/[0.04] px-5 py-4 text-left hover:border-pink-300/70 hover:bg-pink-200/[0.10] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-pink-200/80">
                        <span className="font-mono-num font-bold" style={{ color: lvl.accent }}>
                          {lvl.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{lvl.location}</span>
                        {done && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-pink-300 font-semibold">
                              <Heart className="h-3 w-3 fill-pink-300" />
                              Completed
                            </span>
                          </>
                        )}
                        {lvl.id === 'level1' && progress.bestDropDistance != null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num text-amber-200">
                              Best {progress.bestDropDistance.toFixed(1)}m
                            </span>
                          </>
                        )}
                        {progress.levelStats[lvl.id].bestScore != null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num text-pink-200">
                              {progress.levelStats[lvl.id].bestScore?.toLocaleString()} pts
                            </span>
                          </>
                        )}
                      </div>
                      <div className="font-display mt-1 text-xl font-bold text-white group-hover:text-pink-200 transition-colors">
                        {lvl.title}
                      </div>
                      <div className="mt-1 text-xs text-pink-100/80">{lvl.summary}</div>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-200/15 text-pink-100 group-hover:bg-gradient-to-br group-hover:from-pink-300 group-hover:to-amber-200 group-hover:text-[#2b0f27] transition-all">
                      <Play className="h-4 w-4 fill-current" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {modal === 'settings' && (
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-pink-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>Preferences</span>
            </div>
            <h2 className="font-display italic mt-1 text-3xl font-bold text-[#fff7fa]">Settings</h2>
            <div className="coquette-lace-divider mt-4" />

            <div className="mt-5 space-y-5">
              <div>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-pink-50">Master Volume</span>
                  <span className="font-mono-num text-pink-300">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ ...settings, masterVolume: parseFloat(e.target.value) })}
                  className="rose-slider mt-2 w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-pink-50">Sound Effects</span>
                  <span className="font-mono-num text-pink-300">{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: parseFloat(e.target.value) })}
                  className="rose-slider mt-2 w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-pink-50">Music &amp; Ambience</span>
                  <span className="font-mono-num text-pink-300">{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.musicVolume}
                  onChange={(e) => onUpdateSettings({ ...settings, musicVolume: parseFloat(e.target.value) })}
                  className="rose-slider mt-2 w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-pink-50">Mouse Sensitivity</span>
                  <span className="font-mono-num text-pink-300">{settings.mouseSensitivity.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) => onUpdateSettings({ ...settings, mouseSensitivity: parseFloat(e.target.value) })}
                  className="rose-slider mt-2 w-full"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pink-200/15 pt-4">
                <label className="flex items-center gap-2.5 text-sm text-pink-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.invertY}
                    onChange={(e) => onUpdateSettings({ ...settings, invertY: e.target.checked })}
                    className="h-4 w-4 accent-pink-400"
                  />
                  <span>Invert flight vertical axis</span>
                </label>

                <div className="flex items-center gap-1 rounded-full bg-pink-200/10 p-1">
                  {(['standard', 'high'] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => onUpdateSettings({ ...settings, quality: q })}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                        settings.quality === q
                          ? 'bg-gradient-to-r from-pink-300 to-amber-200 text-[#2b0f27]'
                          : 'text-pink-100 hover:text-white'
                      }`}
                    >
                      {q} Graphics
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-pink-200/15 pt-4">
                <button
                  onClick={onResetProgress}
                  className="text-xs font-medium text-rose-300 hover:text-rose-200 underline underline-offset-4"
                >
                  Reset Chapter Progress
                </button>
                <button
                  onClick={onClose}
                  className="rounded-full bg-gradient-to-r from-pink-300 to-amber-200 px-6 py-2 text-sm font-bold text-[#2b0f27] hover:brightness-105 transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {modal === 'credits' && (
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-pink-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>Production</span>
            </div>
            <h2 className="font-display italic mt-1 text-3xl font-bold text-[#fff7fa]">Credits</h2>
            <p className="mt-2 text-sm text-pink-100/85">
              KYLEE: The Chaos Chronicles — Chapter One: The Unfortunate Adventures
            </p>
            <div className="coquette-lace-divider mt-4" />
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Game Engine &amp; 3D Rendering</span>
                <span className="font-medium text-white">Three.js &amp; WebGL</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Physics &amp; Collisions</span>
                <span className="font-medium text-white">Rapier 3D Physics</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Audio Engine</span>
                <span className="font-medium text-white">Howler.js (Procedural Synthesis)</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Character Rig Pipeline</span>
                <span className="font-medium text-white text-right">GLTFLoader + Procedural Fallback</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Cast</span>
                <span className="font-medium text-white text-right">Kylee, Crispy, Bazerk, Joe, Justin, JD, Jadih</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Favorite Picnic Drink</span>
                <span className="font-medium text-pink-300">Bloom Sparkling Energy</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-pink-200/75">Getaway Ride</span>
                <span className="font-medium text-amber-200">Vice City Convertible</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={onClose}
                className="rounded-full bg-gradient-to-r from-pink-300 to-amber-200 px-6 py-2 text-sm font-bold text-[#2b0f27] hover:brightness-105 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {modal === 'pause' && (
          <div className="text-center">
            <CoquetteBow className="mx-auto h-7 w-14 text-pink-300" />
            <div className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] text-pink-300">
              Game Paused
            </div>
            <h2 className="font-display italic mt-1 text-3xl font-bold text-[#fff7fa]">Take a Breather</h2>
            <div className="mt-7 flex flex-col gap-2.5 max-w-xs mx-auto">
              <button
                onClick={onClose}
                className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200 px-5 py-3 text-sm font-bold text-[#2b0f27] hover:brightness-105 transition-all"
              >
                <Play className="h-4 w-4 fill-[#2b0f27]" />
                Resume Game
              </button>
              <button
                onClick={onRestartLevel}
                className="flex items-center justify-center gap-2 rounded-full border border-pink-200/30 bg-pink-200/10 px-5 py-3 text-sm font-semibold text-pink-50 hover:bg-pink-200/20 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                onClick={onReturnMenu}
                className="flex items-center justify-center gap-2 rounded-full border border-pink-200/30 bg-pink-200/10 px-5 py-3 text-sm font-semibold text-pink-50 hover:bg-pink-200/20 transition-colors"
              >
                <Home className="h-4 w-4" />
                Return to Main Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
