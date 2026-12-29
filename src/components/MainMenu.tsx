import { Play, Layers, Settings, Info, Volume2, VolumeX, Heart, Sparkles } from 'lucide-react';
import { ChapterProgress } from '../types/game';

interface MainMenuProps {
  progress: ChapterProgress;
  muted: boolean;
  onPlay: () => void;
  onLevelSelect: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onToggleMute: () => void;
}

export function CoquetteBow({ className = 'h-7 w-14 text-pink-300' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 40" fill="none" aria-hidden="true" className={className}>
      <path
        d="M36 20C28 6 10 4 8 16C6 27 24 27 36 20Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M44 20C52 6 70 4 72 16C74 27 56 27 44 20Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M35 23L26 37L34 32L39 36M45 23L54 37L46 32L41 36"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="20" r="5" fill="#fff1f5" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

export function MainMenu({
  progress,
  muted,
  onPlay,
  onLevelSelect,
  onSettings,
  onCredits,
  onToggleMute,
}: MainMenuProps) {
  const completedCount = [
    progress.level1Complete,
    progress.level2Complete,
    progress.level3Complete,
  ].filter(Boolean).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      <div className="menu-scrim pointer-events-none absolute inset-0" />

      {/* Top right dainty audio toggle */}
      <div className="relative z-10 flex items-center justify-end px-8 pt-6">
        <button
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="coquette-card pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-pink-100 hover:border-pink-300/70 hover:text-white transition-colors"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-rose-300" />
          ) : (
            <Volume2 className="h-4 w-4 text-pink-300" />
          )}
          <span className="whitespace-nowrap">{muted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>

      {/* Left-anchored romantic boutique title & ribbon buttons */}
      <div className="relative z-10 my-auto max-w-2xl px-8 sm:px-14">
        <div className="animate-title-float">
          <div className="flex items-center gap-3">
            <CoquetteBow className="h-7 w-14 text-pink-300 drop-shadow-[0_2px_10px_rgba(249,168,212,0.5)]" />
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.26em] text-pink-200/95 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>3D Comedy Adventure</span>
            </div>
          </div>

          <h1 className="font-display mt-3 text-5xl sm:text-6xl lg:text-7xl font-bold leading-[0.96] tracking-tight text-[#fff7fa] drop-shadow-[0_8px_30px_rgba(24,4,28,0.72)]">
            <span className="italic font-semibold text-pink-300">Kylee:</span>
            <br />
            The Chaos
            <br />
            <span className="text-amber-100">Chronicles</span>
          </h1>

          <div className="mt-4 flex items-center gap-3 max-w-md">
            <div className="coquette-lace-divider w-10" />
            <p className="font-display italic text-base sm:text-lg font-semibold tracking-[0.04em] text-pink-100/95">
              Chapter One: The Unfortunate Adventures
            </p>
          </div>
        </div>

        <nav className="pointer-events-auto mt-9 flex flex-col items-start gap-2.5" aria-label="Main Menu">
          <button
            onClick={onPlay}
            className="cute-ribbon-btn flex w-68 items-center justify-between rounded-2xl border border-pink-100/80 bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200 px-6 py-3.5 text-base font-bold text-[#2b0f27] shadow-[0_10px_28px_rgba(244,114,182,0.34)] hover:brightness-105"
          >
            <span className="flex items-center gap-2 whitespace-nowrap tracking-wide">
              <Heart className="h-4 w-4 fill-[#2b0f27]" />
              PLAY
            </span>
            <Play className="h-4 w-4 fill-[#2b0f27]" />
          </button>

          <button
            onClick={onLevelSelect}
            className="cute-ribbon-btn coquette-card flex w-68 items-center justify-between rounded-2xl px-6 py-3 text-sm font-semibold text-pink-50 hover:border-pink-300/75"
          >
            <span className="whitespace-nowrap tracking-wide">LEVEL SELECT</span>
            <Layers className="h-4 w-4 text-pink-300" />
          </button>

          <button
            onClick={onSettings}
            className="cute-ribbon-btn coquette-card flex w-68 items-center justify-between rounded-2xl px-6 py-3 text-sm font-semibold text-pink-50 hover:border-pink-300/75"
          >
            <span className="whitespace-nowrap tracking-wide">SETTINGS</span>
            <Settings className="h-4 w-4 text-pink-300" />
          </button>

          <button
            onClick={onCredits}
            className="cute-ribbon-btn coquette-card flex w-68 items-center justify-between rounded-2xl px-6 py-3 text-sm font-semibold text-pink-50 hover:border-pink-300/75"
          >
            <span className="whitespace-nowrap tracking-wide">CREDITS</span>
            <Info className="h-4 w-4 text-pink-300" />
          </button>
        </nav>
      </div>

      {/* Cute chapter progress footer */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 pb-6 sm:px-14 text-xs text-pink-100/90">
        <div className="flex items-center gap-2.5">
          <span className="font-display italic text-sm text-pink-200">Chapter One</span>
          <Heart className="h-3 w-3 fill-pink-300 text-pink-300" aria-hidden="true" />
          <span className="font-mono-num">{completedCount}/3 Levels Completed</span>
          {progress.chapterComplete && (
            <>
              <Heart className="h-3 w-3 fill-amber-200 text-amber-200" aria-hidden="true" />
              <span className="font-semibold text-amber-200">Finale Unlocked</span>
            </>
          )}
        </div>
        <div className="text-pink-200/75">
          Best enjoyed with headphones &amp; a Bloom in hand
        </div>
      </div>
    </div>
  );
}
