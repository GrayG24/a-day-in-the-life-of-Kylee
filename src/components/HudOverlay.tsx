import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Compass, FastForward, Heart, Pause, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../types/game';
import { CoquetteBow } from './MainMenu';

interface HudOverlayProps {
  levelTitle: string;
  levelNumber: string;
  hud: HudSnapshot;
  muted: boolean;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onAction: (action: string) => void;
  onMenu: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function HudOverlay({
  levelTitle,
  levelNumber,
  hud,
  muted,
  onPause,
  onRestart,
  onToggleMute,
  onAction,
  onMenu,
}: HudOverlayProps) {
  const hasBanner = Boolean(hud.banner);
  const blurStrength = hud.blurAmount ? Math.min(1, hud.blurAmount) : 0;
  const vignette = hud.vignetteStrength ?? 0;

  // Show instructions centered prominently for 2 seconds when a new level/phase starts, then minimize to the corner
  const lastShownKeyRef = useRef<string>('');
  const centerTimerRef = useRef<number | null>(null);
  const [showCenterInstructions, setShowCenterInstructions] = useState(false);

  const objectiveKey = `${levelNumber}:${hud.phase}`;
  const blockedByOverlay = !hud.objective || hasBanner || Boolean(hud.dialogue) || Boolean(hud.letterbox);

  useEffect(() => {
    if (blockedByOverlay) {
      if (centerTimerRef.current !== null) {
        window.clearTimeout(centerTimerRef.current);
        centerTimerRef.current = null;
      }
      setShowCenterInstructions(false);
      return;
    }
    if (objectiveKey !== lastShownKeyRef.current) {
      lastShownKeyRef.current = objectiveKey;
      setShowCenterInstructions(true);
      if (centerTimerRef.current !== null) {
        window.clearTimeout(centerTimerRef.current);
      }
      centerTimerRef.current = window.setTimeout(() => {
        centerTimerRef.current = null;
        setShowCenterInstructions(false);
      }, 2000);
    }
  }, [objectiveKey, blockedByOverlay]);

  useEffect(() => {
    return () => {
      if (centerTimerRef.current !== null) {
        window.clearTimeout(centerTimerRef.current);
        centerTimerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Center-of-screen instruction callout that minimizes smoothly to the corner */}
      {showCenterInstructions && hud.objective && !hasBanner && !hud.dialogue && !hud.letterbox && (
        <div className="pointer-events-none fixed inset-0 z-25 flex items-center justify-center px-6">
          <div className="coquette-card-solid animate-banner-pop max-w-lg w-full rounded-3xl px-7 py-5 text-center shadow-[0_20px_60px_rgba(20,6,28,0.65)]">
            <div className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-pink-300" />
              <span>Level {levelNumber} · {hud.phaseLabel || levelTitle}</span>
            </div>
            <div className="font-display mt-2 text-xl sm:text-2xl font-bold text-[#fff8fb] leading-snug">
              {hud.objective}
            </div>
            {hud.controlsHint && (
              <div className="mt-3 text-xs font-medium text-pink-200/90">
                {hud.controlsHint}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Subtle atmospheric vignette during tension / slow-mo */}
      {vignette > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at center, transparent 42%, rgba(20, 6, 26, ${Math.min(0.85, vignette)}) 100%)`,
          }}
        />
      )}

      {/* Green misty cloud overlay for Level 2 finale (no backdrop-filter over WebGL!) */}
      {blurStrength > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            background: `radial-gradient(circle at center, rgba(132, 204, 22, ${blurStrength * 0.45}) 0%, rgba(44, 72, 18, ${blurStrength * 0.72}) 100%)`,
          }}
        />
      )}

      {/* Flashback overlay (Level 3 nugget sting) */}
      {hud.flashbackActive && (
        <div className="animate-flashback pointer-events-none absolute inset-0 flex items-center justify-center bg-pink-500/35 mix-blend-screen">
          {hud.flashbackText && (
            <div className="font-display italic text-5xl sm:text-7xl font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
              {hud.flashbackText}
            </div>
          )}
        </div>
      )}

      {/* White flash / fade to black transitions */}
      {(hud.flashWhite ?? 0) > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 bg-[#fff5f9]"
          style={{ opacity: Math.min(1, hud.flashWhite ?? 0) }}
        />
      )}
      {(hud.fadeBlack ?? 0) > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 bg-black"
          style={{ opacity: Math.min(1, hud.fadeBlack ?? 0) }}
        />
      )}

      {/* Full-screen cinematic location reveal ("THE BAHAMAS") */}
      {hud.locationReveal && hud.locationReveal.opacity > 0.01 && !hasBanner && (
        <div
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-6"
          style={{ opacity: Math.min(1, hud.locationReveal.opacity) }}
        >
          <div className="text-center">
            <div className="font-display text-5xl sm:text-7xl md:text-8xl font-bold uppercase tracking-[0.22em] text-[#fffdf7] drop-shadow-[0_10px_36px_rgba(3,40,62,0.82)]">
              {hud.locationReveal.text}
            </div>
            <div className="mx-auto mt-4 h-[2px] w-40 bg-gradient-to-r from-transparent via-amber-200/90 to-transparent shadow-[0_0_16px_rgba(253,230,138,0.65)]" />
          </div>
        </div>
      )}

      {/* Cinematic letterbox bars */}
      {hud.letterbox && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[10vh] bg-[#120716] border-b border-pink-300/20 transition-transform duration-300" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[10vh] bg-[#120716] border-t border-pink-300/20 transition-transform duration-300" />
          {(hud.slowMoActive || hud.phaseLabel === 'Instant Replay' || hud.phaseLabel === 'Slow-Motion Impact') &&
            !hasBanner && (
              <div className="pointer-events-none absolute bottom-[3.2vh] left-1/2 -translate-x-1/2 font-mono-num text-xs font-bold tracking-[0.28em] text-pink-200 uppercase">
                {hud.phaseLabel === 'Instant Replay' ? 'INSTANT REPLAY' : 'SLOW MOTION'}
              </div>
            )}
        </>
      )}

      {/* Target screen-space indicator (Level 1) */}
      {hud.targetScreenPos && hud.targetScreenPos.visible && !hasBanner && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${hud.targetScreenPos.x * 100}%`,
            top: `${hud.targetScreenPos.y * 100}%`,
          }}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute -top-9 flex flex-col items-center gap-0.5">
              <div className="coquette-card whitespace-nowrap rounded-full border-pink-300/80 px-3 py-0.5 font-mono-num text-[11px] font-bold tracking-wider text-pink-100">
                TARGET: KYLEE{hud.distanceToTarget != null && hud.phase === 'drop' ? ` · ${hud.distanceToTarget.toFixed(1)}m` : ''}
              </div>
              <div className="h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-pink-300" />
            </div>
            <div className="h-14 w-14 rounded-full border-2 border-pink-300/95 shadow-[0_0_20px_rgba(244,114,182,0.55)]" />
            <div className="absolute h-2.5 w-2.5 rounded-full bg-amber-200" />
          </div>
        </div>
      )}

      {/* Checkpoint toast */}
      {hud.checkpointToast && !hasBanner && (
        <div className="animate-fade-in-up pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2">
          <div className="coquette-card flex items-center gap-2 rounded-full border-pink-300/60 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-pink-300" />
            <span>{hud.checkpointToast}</span>
          </div>
        </div>
      )}

      {/* Top HUD bar */}
      {(hud.fadeBlack ?? 0) < 0.96 && !hud.locationReveal && (
      <div className="relative z-10 flex items-start justify-between gap-4 px-5 pt-4">
        <div className="coquette-card max-w-sm rounded-2xl px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-pink-100/90">
            <span className="font-mono-num font-bold text-pink-300">Level {levelNumber}</span>
            <Heart className="h-2.5 w-2.5 fill-pink-300/80 text-pink-300/80" aria-hidden="true" />
            <span className="font-display italic text-sm font-semibold text-white">{levelTitle}</span>
            {hud.phaseLabel && (
              <>
                <span aria-hidden="true" className="text-pink-300/60">·</span>
                <span className="text-amber-200">{hud.phaseLabel}</span>
              </>
            )}
          </div>
          {hud.objective && !hasBanner && !showCenterInstructions && (
            <div className="mt-1 text-sm font-medium text-pink-50 leading-snug">{hud.objective}</div>
          )}
          {hud.objectives && hud.objectives.length > 0 && !hasBanner && !hud.letterbox && (
            <div className="mt-2 space-y-1 border-t border-pink-200/15 pt-2">
              {hud.objectives.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 text-xs ${
                    item.done ? 'text-emerald-300/95 line-through' : 'text-pink-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-pink-300/70" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.progress && (
                    <span className="font-mono-num text-[11px] text-amber-200 shrink-0">{item.progress}</span>
                  )}
                </div>
              ))}
            </div>
          )}
          {hud.meters && hud.meters.some((m) => !m.label.toLowerCase().includes('nitro')) && !hasBanner && !hud.letterbox && (
            <div className="mt-2 space-y-1.5 border-t border-pink-200/15 pt-2">
              {hud.meters
                .filter((m) => !m.label.toLowerCase().includes('nitro'))
                .map((m) => {
                  const pct = Math.max(0, Math.min(100, (m.value / Math.max(1, m.max)) * 100));
                  return (
                    <div key={m.label} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-pink-100/90">
                        <span>{m.label}</span>
                        <span className="font-mono-num">{Math.round(pct)}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full transition-all duration-100"
                          style={{ width: `${pct}%`, backgroundColor: m.color }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {/* Score & Collectibles mini dock */}
          {!hasBanner && !hud.letterbox && (hud.score != null || hud.collectibles) && (
            <div className="coquette-card hidden sm:flex items-center gap-3 rounded-full px-4 py-1.5 text-xs">
              {hud.collectibles && (
                <div className="flex items-center gap-1.5 text-pink-200 font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                  <span className="font-mono-num">
                    {hud.collectibles.found}/{hud.collectibles.total}
                  </span>
                  <span className="text-pink-200/75 hidden md:inline">{hud.collectibles.label}</span>
                </div>
              )}
              {hud.score != null && (
                <>
                  {hud.collectibles && <div className="h-4 w-px bg-pink-200/20" />}
                  <div className="font-mono-num font-bold text-white">{hud.score.toLocaleString()} pts</div>
                </>
              )}
              {hud.elapsedTime != null && (
                <>
                  <div className="h-4 w-px bg-pink-200/20" />
                  <div className="font-mono-num text-pink-200/85">{formatTime(hud.elapsedTime)}</div>
                </>
              )}
            </div>
          )}

          {hud.skipPrompt && !hasBanner && (
            <button
              onClick={() => onAction('skip')}
              className="coquette-card flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-pink-300/70 transition-colors"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">Next Scene</span>
            </button>
          )}
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="coquette-card flex h-9 w-9 items-center justify-center rounded-full text-pink-100 hover:border-pink-300/70 hover:text-white transition-colors"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-pink-200" />}
          </button>
          <button
            onClick={onRestart}
            aria-label="Restart level"
            className="coquette-card flex h-9 w-9 items-center justify-center rounded-full text-pink-100 hover:border-pink-300/70 hover:text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={onPause}
            aria-label="Pause game"
            className="coquette-card flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-pink-50 hover:border-pink-300/70 transition-colors"
          >
            <Pause className="h-3.5 w-3.5 text-pink-300" />
            <span>Pause</span>
          </button>
        </div>
      </div>
      )}

      {/* Numeric flight/target readout dock (top center when active) */}
      {(hud.distanceToTarget != null || hud.altitude != null || hud.speed != null) && !hasBanner && !hud.letterbox && (
        <div className="coquette-card absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full px-5 py-2 flex items-center gap-5">
          {hud.altitude != null && (
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Altitude</div>
              <div className="font-mono-num text-base font-bold text-white">{hud.altitude.toFixed(1)}m</div>
            </div>
          )}
          {hud.speed != null && (
            <>
              <div className="h-6 w-px bg-pink-200/20" />
              <div className="text-center">
                <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Speed</div>
                <div className="font-mono-num text-base font-bold text-pink-300">{hud.speed.toFixed(0)}</div>
              </div>
            </>
          )}
          {hud.distanceToTarget != null && (
            <>
              {(hud.altitude != null || hud.speed != null) && <div className="h-6 w-px bg-pink-200/20" />}
              <div className="flex items-center gap-2">
                {hud.targetBearingDeg != null && (
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-pink-300/50 bg-pink-400/15"
                    style={{ transform: `rotate(${hud.targetBearingDeg}deg)` }}
                  >
                    <Compass className="h-4 w-4 text-amber-200" />
                  </div>
                )}
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Target</div>
                  <div
                    className={`font-mono-num text-base font-bold ${
                      hud.distanceToTarget < 7 ? 'text-emerald-300' : 'text-amber-200'
                    }`}
                  >
                    {hud.distanceToTarget.toFixed(1)}m
                  </div>
                </div>
              </div>
            </>
          )}
          {hud.dropCountdown != null && hud.dropCountdown > 0 && (
            <>
              <div className="h-6 w-px bg-pink-200/20" />
              <div className="text-center">
                <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Release In</div>
                <div className="font-mono-num text-base font-bold text-rose-300">{Math.ceil(hud.dropCountdown)}s</div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Scene/role intro badge */}
      {hud.sceneIntro && !hasBanner && (
        <div className="animate-fade-in-up pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2">
          <div className="coquette-card flex items-center gap-2 rounded-full border-pink-300/55 px-5 py-2 text-xs font-bold uppercase tracking-[0.22em] text-pink-200">
            <Heart className="h-3 w-3 fill-pink-300 text-pink-300" />
            <span>{hud.sceneIntro}</span>
          </div>
        </div>
      )}

      {/* Interact prompt */}
      {hud.interactPrompt && !hasBanner && !hud.dialogue && (
        <div className="animate-fade-in-up pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center px-6">
          <div className="coquette-card flex items-center gap-2.5 rounded-full border-pink-300/60 px-4 py-2 text-sm font-semibold text-white">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-pink-300 to-amber-200 px-2 font-mono-num text-xs font-extrabold text-[#2b0f27]">
              E
            </span>
            <span>{hud.interactPrompt}</span>
          </div>
        </div>
      )}

      {/* Cute coquette dialogue box with ribbon speaker tag, bow accent & manual continue */}
      {hud.dialogue && !hasBanner && (
        <div className="animate-fade-in-up absolute inset-x-0 bottom-8 sm:bottom-12 z-30 flex justify-center px-6">
          <div className="coquette-card-solid pointer-events-auto relative max-w-3xl w-full overflow-hidden rounded-3xl px-7 py-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold uppercase tracking-[0.18em]"
                  style={{
                    color: hud.dialogue.accentColor || '#f9a8d4',
                    borderColor: `${hud.dialogue.accentColor || '#f9a8d4'}66`,
                    backgroundColor: `${hud.dialogue.accentColor || '#f9a8d4'}1a`,
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  {hud.dialogue.speaker}
                </span>
              </div>
              {hud.dialogue.canAdvance && (
                <button
                  onClick={() => onAction('advance-dialogue')}
                  className="rounded-full border border-pink-200/35 bg-pink-300/15 px-3.5 py-1 text-[11px] font-semibold text-pink-100 hover:bg-gradient-to-r hover:from-pink-300 hover:to-amber-200 hover:text-[#2b0f27] hover:border-transparent transition-colors"
                >
                  Continue · Enter
                </button>
              )}
            </div>
            <div className="font-display italic mt-2.5 text-2xl sm:text-[26px] font-semibold text-[#fff8fb] leading-relaxed tracking-tight">
              &ldquo;{hud.dialogue.text}&rdquo;
            </div>
            {hud.dialogue.progress != null && (
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-pink-100/12">
                <div
                  className="h-full rounded-full transition-[width] duration-100"
                  style={{
                    width: `${Math.min(100, Math.max(0, hud.dialogue.progress * 100))}%`,
                    background: `linear-gradient(90deg, #f472b6 0%, ${hud.dialogue.accentColor || '#fde68a'} 100%)`,
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated bottom-center Nitro level & cooldown bar during the car chase */}
      {!hasBanner &&
        !hud.dialogue &&
        hud.meters?.some((m) => m.label.toLowerCase().includes('nitro')) && (() => {
          const nitroMeter = hud.meters.find((m) => m.label.toLowerCase().includes('nitro'))!;
          const pct = Math.max(0, Math.min(100, (nitroMeter.value / Math.max(1, nitroMeter.max)) * 100));
          const isCooling = nitroMeter.label.toLowerCase().includes('cooldown');
          return (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 z-10 flex justify-center px-6">
              <div className="coquette-card w-64 sm:w-72 rounded-2xl px-4 py-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
                  <span className={isCooling ? 'text-amber-300' : 'text-cyan-300'}>{nitroMeter.label}</span>
                  <span className="font-mono-num text-white">{Math.round(pct)}%</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: nitroMeter.color,
                      boxShadow: isCooling ? '0 0 10px rgba(245,158,11,0.5)' : '0 0 12px rgba(34,211,238,0.65)',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })()}

      {/* Bottom controls hint & primary action CTA */}
      {!hasBanner && !hud.dialogue && (hud.controlsHint || hud.dropReady) && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-center gap-3 px-6">
          {hud.dropReady && (
            <button
              onClick={() => onAction('drop')}
              className="pointer-events-auto rounded-full border border-pink-100/80 bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200 px-5 py-2.5 text-sm font-bold text-[#2b0f27] shadow-lg hover:brightness-105 transition-all"
            >
              Begin Drop (E)
            </button>
          )}
          {hud.controlsHint && (
            <div className="coquette-card rounded-full px-4 py-2 text-xs text-pink-100 whitespace-nowrap">
              {hud.controlsHint}
            </div>
          )}
        </div>
      )}

      {/* Major event, completion stats & finale banners */}
      {hud.banner && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#140719]/68 px-6">
          <div className="coquette-card-solid animate-banner-pop max-w-xl w-full rounded-3xl p-8 text-center">
            <CoquetteBow className="mx-auto h-8 w-16 text-pink-300" />
            {hud.banner.eyebrow && (
              <div
                className={`mt-2 text-xs font-bold uppercase tracking-[0.24em] ${
                  hud.banner.tone === 'emerald'
                    ? 'text-emerald-300'
                    : hud.banner.tone === 'miss'
                    ? 'text-rose-300'
                    : 'text-pink-300'
                }`}
              >
                {hud.banner.eyebrow}
              </div>
            )}
            <h2
              className={`font-display mt-2 font-bold tracking-tight text-[#fff7fa] ${
                hud.banner.tone === 'finale' ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'
              }`}
            >
              {hud.banner.title}
            </h2>
            {hud.banner.subtitle && (
              <p className="mt-3 text-base text-pink-100/90">{hud.banner.subtitle}</p>
            )}

            <div className="coquette-lace-divider mx-auto mt-5 max-w-xs" />

            {hud.banner.stats && (
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-pink-200/20 bg-pink-200/[0.06] p-4">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Time</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
                    {formatTime(hud.banner.stats.completionTime)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Score</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-amber-200">
                    {hud.banner.stats.score.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Objectives</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300">
                    {hud.banner.stats.objectivesCompleted}/{hud.banner.stats.objectivesTotal}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-pink-200/75">Collectibles</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-pink-300">
                    {hud.banner.stats.collectiblesFound}/{hud.banner.stats.collectiblesTotal}
                  </div>
                </div>
                {hud.banner.stats.extraLabel && hud.banner.stats.extraValue && (
                  <div className="col-span-2 sm:col-span-4 border-t border-pink-200/15 pt-2.5 mt-1 flex items-center justify-center gap-2 text-xs">
                    <span className="uppercase tracking-[0.14em] text-pink-200/75">{hud.banner.stats.extraLabel}:</span>
                    <span className="font-mono-num font-bold text-amber-200">{hud.banner.stats.extraValue}</span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {hud.banner.primaryLabel && (
                <button
                  onClick={() => onAction('banner-primary')}
                  className="rounded-full border border-pink-100/80 bg-gradient-to-r from-pink-300 via-rose-300 to-amber-200 px-6 py-3 text-sm font-bold text-[#2b0f27] shadow-lg hover:brightness-105 transition-all"
                >
                  {hud.banner.primaryLabel}
                </button>
              )}
              {hud.banner.secondaryLabel && (
                <button
                  onClick={() => onAction('banner-secondary')}
                  className="rounded-full border border-pink-200/30 bg-pink-200/10 px-5 py-3 text-sm font-semibold text-pink-50 hover:bg-pink-200/20 transition-colors"
                >
                  {hud.banner.secondaryLabel}
                </button>
              )}
              {hud.banner.showMenuButton && (
                <button
                  onClick={onMenu}
                  className="rounded-full border border-pink-200/35 bg-pink-300/15 px-6 py-3 text-sm font-bold text-white hover:bg-pink-300/25 transition-colors"
                >
                  RETURN TO MAIN MENU
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
