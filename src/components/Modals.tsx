import { X, Play, RotateCcw, Home, Heart, Sparkles } from 'lucide-react';
import { ChapterProgress, LEVELS, ModalId, ScreenId } from '../types/game';
import { CoquetteBow } from './MainMenu';

interface ModalsProps {
  modal: ModalId;
  progress: ChapterProgress;
  onClose: () => void;
  onSelectLevel: (id: Exclude<ScreenId, 'menu'>) => void;
  onRestartLevel: () => void;
  onReturnMenu: () => void;
}

export function Modals({
  modal,
  progress,
  onClose,
  onSelectLevel,
  onRestartLevel,
  onReturnMenu,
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

        {modal === 'credits' && (
          <div className="py-8 text-center">
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#fff7fa]">
              Created by Graycen
            </p>
            <p className="mt-4 text-base text-pink-100/90">
              inspired by Kyleepedia by adan
            </p>
            <a
              href="https://kyleepedia.kyleelore.workers.dev/#archive"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-pink-300 underline decoration-pink-300/60 underline-offset-4 hover:text-amber-200 transition-colors break-all"
            >
              https://kyleepedia.kyleelore.workers.dev/#archive
            </a>
          </div>
        )}

        {modal === 'secret' && (
          <div className="py-8 text-center" aria-label="Secret popup">
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#fff7fa]">
              did you seriously just dry that wooden spoon with a hand towel?
            </p>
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
