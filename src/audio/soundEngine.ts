import { Howl, Howler } from 'howler';
import { GameSettings } from '../types/game';

/**
 * Generates an in-memory PCM WAV Blob URL so Howler.js plays rich procedural
 * audio & comedy SFX with zero external files and zero 404 errors.
 */
function encodeWav(samples: Float32Array, sampleRate = 22050): string {
  const numChannels = 1;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function synth(duration: number, fn: (t: number, i: number, sr: number) => number, sr = 22050): string {
  const len = Math.floor(duration * sr);
  const data = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    data[i] = fn(t, i, sr);
  }
  return encodeWav(data, sr);
}

export type SfxName =
  | 'uiClick'
  | 'wingFlap'
  | 'dropLaunch'
  | 'splat'
  | 'blessedChime'
  | 'windGust'
  | 'droneBreak'
  | 'dramaticBoom'
  | 'fart'
  | 'talkBlip'
  | 'flashbackSting'
  | 'spoonChime'
  | 'collapseRumble'
  | 'bahamasVictory'
  | 'impressChime'
  | 'tensionPulse'
  | 'footstep'
  | 'jump'
  | 'collect'
  | 'ringPass'
  | 'checkpoint'
  | 'interact'
  | 'whoosh'
  | 'droneHum'
  | 'siren'
  | 'boost'
  | 'crash'
  | 'tireScreech'
  | 'engineRev'
  | 'jetEngine'
  | 'bulletFire'
  | 'missileLock'
  | 'waterSplash';

export type AmbienceName = 'menu' | 'city' | 'park' | 'picnic' | 'ominous' | 'ocean' | 'chase' | 'none';

class GameSoundEngine {
  private sfx = new Map<SfxName, Howl>();
  private ambience = new Map<AmbienceName, Howl>();
  private urls: string[] = [];
  private activeAmbience: AmbienceName = 'none';
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSfxAt = new Map<SfxName, number>();
  private initialized = false;
  private muffleFilter: BiquadFilterNode | null = null;
  private settings: GameSettings = {
    masterVolume: 0.78,
    sfxVolume: 0.9,
    musicVolume: 0.55,
    mouseSensitivity: 1,
    invertY: false,
    muted: false,
    quality: 'high',
  };

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const reg = (url: string, opts: { volume?: number; loop?: boolean }) => {
      this.urls.push(url);
      return new Howl({ src: [url], format: ['wav'], volume: opts.volume ?? 0.6, loop: opts.loop ?? false });
    };

    // SFX Library
    this.sfx.set(
      'uiClick',
      reg(
        synth(0.11, (t) => {
          const env = Math.exp(-t * 36);
          return (Math.sin(t * 2 * Math.PI * 620) * 0.5 + Math.sin(t * 2 * Math.PI * 930) * 0.25) * env;
        }),
        { volume: 0.45 }
      )
    );

    this.sfx.set(
      'wingFlap',
      reg(
        synth(0.18, (t) => {
          const env = Math.sin(Math.min(1, t / 0.18) * Math.PI) * 0.5;
          const noise = Math.random() * 2 - 1;
          return (noise * 0.35 + Math.sin(t * 2 * Math.PI * (95 + t * 180)) * 0.2) * env;
        }),
        { volume: 0.3 }
      )
    );

    this.sfx.set(
      'dropLaunch',
      reg(
        synth(0.65, (t) => {
          const env = Math.exp(-t * 2.2);
          const f = 920 - t * 620;
          return Math.sin(2 * Math.PI * f * t) * 0.45 * env;
        }),
        { volume: 0.55 }
      )
    );

    this.sfx.set(
      'splat',
      reg(
        synth(0.42, (t) => {
          const env = Math.exp(-t * 9);
          const wobble = Math.sin(2 * Math.PI * (140 - t * 220 + Math.sin(t * 80) * 30) * t);
          const noise = (Math.random() * 2 - 1) * Math.exp(-t * 14);
          return (wobble * 0.55 + noise * 0.65) * env;
        }),
        { volume: 0.8 }
      )
    );

    this.sfx.set(
      'blessedChime',
      reg(
        synth(1.4, (t) => {
          const n1 = Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 2.5);
          const n2 = t > 0.12 ? Math.sin(2 * Math.PI * 659.25 * (t - 0.12)) * Math.exp(-(t - 0.12) * 2.2) : 0;
          const n3 = t > 0.24 ? Math.sin(2 * Math.PI * 783.99 * (t - 0.24)) * Math.exp(-(t - 0.24) * 2.0) : 0;
          const n4 = t > 0.38 ? Math.sin(2 * Math.PI * 1046.5 * (t - 0.38)) * Math.exp(-(t - 0.38) * 1.6) : 0;
          return (n1 + n2 + n3 + n4) * 0.26;
        }),
        { volume: 0.7 }
      )
    );

    this.sfx.set(
      'windGust',
      reg(
        synth(1.3, (t) => {
          const env = Math.sin(Math.min(1, t / 1.3) * Math.PI);
          const noise = Math.random() * 2 - 1;
          const buzz = Math.sin(2 * Math.PI * (110 + Math.sin(t * 16) * 24) * t) * 0.22;
          return (noise * 0.45 + buzz) * env;
        }),
        { volume: 0.65 }
      )
    );

    this.sfx.set(
      'droneBreak',
      reg(
        synth(0.6, (t) => {
          const env = Math.exp(-t * 5.2);
          const noise = (Math.random() * 2 - 1) * 0.7;
          const metal = Math.sin(2 * Math.PI * (420 - t * 340) * t) * 0.45;
          const spark = Math.sin(2 * Math.PI * 1400 * t) * Math.exp(-t * 20) * 0.35;
          return (noise + metal + spark) * env * 0.65;
        }),
        { volume: 0.8 }
      )
    );

    this.sfx.set(
      'dramaticBoom',
      reg(
        synth(1.2, (t) => {
          const env = Math.exp(-t * 2.6);
          const f = 92 - t * 44;
          return (Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(2 * Math.PI * f * 1.5 * t) * 0.25) * env;
        }),
        { volume: 0.85 }
      )
    );

    this.sfx.set(
      'fart',
      reg(
        synth(0.95, (t) => {
          const env = Math.sin(Math.min(1, t / 0.12) * Math.PI * 0.5) * Math.exp(-t * 2.1);
          const flutter = 1 + 0.35 * Math.sin(2 * Math.PI * (26 - t * 12) * t);
          const baseF = (78 - t * 28) * flutter;
          const saw = ((((t * baseF) % 1) + 1) % 1) * 2 - 1;
          const buzz = Math.sin(2 * Math.PI * baseF * t);
          return (saw * 0.52 + buzz * 0.38) * env * 0.85;
        }),
        { volume: 0.9 }
      )
    );

    this.sfx.set(
      'talkBlip',
      reg(
        synth(0.08, (t) => {
          const env = Math.exp(-t * 32);
          return Math.sin(2 * Math.PI * (320 + Math.random() * 140) * t) * 0.32 * env;
        }),
        { volume: 0.32 }
      )
    );

    this.sfx.set(
      'flashbackSting',
      reg(
        synth(1.3, (t) => {
          const env = Math.exp(-t * 1.8);
          const a = Math.sin(2 * Math.PI * 220 * t);
          const b = Math.sin(2 * Math.PI * 233 * t);
          const screech = Math.sin(2 * Math.PI * (640 + Math.sin(t * 28) * 180) * t) * 0.3;
          return (Math.tanh((a + b + screech) * 2.2)) * 0.45 * env;
        }),
        { volume: 0.72 }
      )
    );

    this.sfx.set(
      'spoonChime',
      reg(
        synth(1.0, (t) => {
          const env = Math.exp(-t * 3.0);
          return (Math.sin(2 * Math.PI * 288 * t) * 0.4 + Math.sin(2 * Math.PI * 432 * t) * 0.28 + Math.sin(2 * Math.PI * 860 * t) * 0.14) * env;
        }),
        { volume: 0.55 }
      )
    );

    this.sfx.set(
      'collapseRumble',
      reg(
        synth(2.2, (t) => {
          const env = Math.sin(Math.min(1, t / 2.2) * Math.PI);
          const sub = Math.sin(2 * Math.PI * (52 + Math.sin(t * 12) * 10) * t);
          const crackle = (Math.random() * 2 - 1) * 0.35;
          return (sub * 0.55 + crackle) * env * 0.6;
        }),
        { volume: 0.75 }
      )
    );

    this.sfx.set(
      'bahamasVictory',
      reg(
        synth(2.4, (t) => {
          const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
          let sum = 0;
          notes.forEach((f, idx) => {
            const dt = t - idx * 0.18;
            if (dt > 0) sum += Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 1.4) * 0.24;
          });
          return sum;
        }),
        { volume: 0.7 }
      )
    );

    this.sfx.set(
      'impressChime',
      reg(
        synth(0.45, (t) => {
          const a = Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 8);
          const b = t > 0.08 ? Math.sin(2 * Math.PI * 880 * (t - 0.08)) * Math.exp(-(t - 0.08) * 6.5) : 0;
          return (a + b) * 0.35;
        }),
        { volume: 0.55 }
      )
    );

    this.sfx.set(
      'tensionPulse',
      reg(
        synth(0.32, (t) => {
          const env = Math.sin(Math.min(1, t / 0.06) * Math.PI * 0.5) * Math.exp(-t * 9);
          return Math.sin(2 * Math.PI * (64 - t * 22) * t) * env * 0.65;
        }),
        { volume: 0.6 }
      )
    );

    this.sfx.set(
      'footstep',
      reg(
        synth(0.08, (t) => {
          const env = Math.exp(-t * 42);
          const thud = Math.sin(2 * Math.PI * (110 - t * 500) * t) * 0.55;
          const grit = (Math.random() * 2 - 1) * 0.35;
          return (thud + grit) * env;
        }),
        { volume: 0.28 }
      )
    );

    this.sfx.set(
      'jump',
      reg(
        synth(0.2, (t) => {
          const env = Math.exp(-t * 14);
          const freq = 200 + t * 720;
          return Math.sin(2 * Math.PI * freq * t) * 0.42 * env;
        }),
        { volume: 0.45 }
      )
    );

    this.sfx.set(
      'collect',
      reg(
        synth(0.36, (t) => {
          const a = Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 11);
          const b = t > 0.06 ? Math.sin(2 * Math.PI * 1046.5 * (t - 0.06)) * Math.exp(-(t - 0.06) * 9) : 0;
          const c = t > 0.12 ? Math.sin(2 * Math.PI * 1318.5 * (t - 0.12)) * Math.exp(-(t - 0.12) * 7) : 0;
          return (a + b + c) * 0.32;
        }),
        { volume: 0.55 }
      )
    );

    this.sfx.set(
      'ringPass',
      reg(
        synth(0.55, (t) => {
          const env = Math.exp(-t * 5.2);
          const f1 = Math.sin(2 * Math.PI * (523.25 + t * 380) * t) * 0.35;
          const f2 = Math.sin(2 * Math.PI * 1046.5 * t) * Math.exp(-t * 7) * 0.25;
          return (f1 + f2) * env;
        }),
        { volume: 0.65 }
      )
    );

    this.sfx.set(
      'checkpoint',
      reg(
        synth(0.75, (t) => {
          const notes = [440, 554.37, 659.25, 880];
          let sum = 0;
          notes.forEach((f, idx) => {
            const dt = t - idx * 0.07;
            if (dt > 0) sum += Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 4.5) * 0.22;
          });
          return sum;
        }),
        { volume: 0.62 }
      )
    );

    this.sfx.set(
      'interact',
      reg(
        synth(0.18, (t) => {
          const env = Math.exp(-t * 22);
          return (Math.sin(2 * Math.PI * 480 * t) * 0.4 + Math.sin(2 * Math.PI * 720 * t) * 0.3) * env;
        }),
        { volume: 0.5 }
      )
    );

    this.sfx.set(
      'whoosh',
      reg(
        synth(0.38, (t) => {
          const env = Math.sin(Math.min(1, t / 0.38) * Math.PI);
          const noise = Math.random() * 2 - 1;
          const sweep = Math.sin(2 * Math.PI * (340 - t * 480) * t) * 0.25;
          return (noise * 0.48 + sweep) * env;
        }),
        { volume: 0.52 }
      )
    );

    this.sfx.set(
      'droneHum',
      reg(
        synth(0.28, (t) => {
          const env = Math.sin(Math.min(1, t / 0.28) * Math.PI);
          return (
            Math.sin(2 * Math.PI * 165 * t) * 0.28 +
            Math.sin(2 * Math.PI * 330 * t) * 0.14 +
            (Math.random() * 2 - 1) * 0.12
          ) * env;
        }),
        { volume: 0.3 }
      )
    );

    this.sfx.set(
      'siren',
      (() => {
        let phase = 0;
        return reg(
          synth(1.0, (t, _i, sr) => {
            const norm = t / 1.0;
            const env = Math.min(1, t / 0.04) * Math.min(1, (1.0 - t) / 0.06);
            // Classic police cruiser yelp (smooth 2-cycle 680–1040 Hz sweep)
            const freq = 860 - 180 * Math.cos(2 * Math.PI * 2 * norm);
            phase += (2 * Math.PI * freq) / sr;
            const raw = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.14 + Math.sin(phase * 3) * 0.1;
            return Math.tanh(raw * 1.15) * 0.42 * env;
          }),
          { volume: 0.34 }
        );
      })()
    );

    this.sfx.set(
      'boost',
      (() => {
        let phase = 0;
        let subPhase = 0;
        let lpNoise = 0;
        return reg(
          synth(0.55, (t, _i, sr) => {
            const norm = t / 0.55;
            const env = Math.sin(norm * Math.PI);
            lpNoise = lpNoise * 0.88 + (Math.random() * 2 - 1) * 0.12;
            const freq = 140 + norm * 320;
            phase += (2 * Math.PI * freq) / sr;
            subPhase += (2 * Math.PI * (68 + norm * 55)) / sr;
            return (lpNoise * 0.38 + Math.sin(phase) * 0.18 + Math.sin(subPhase) * 0.28) * env;
          }),
          { volume: 0.48 }
        );
      })()
    );

    this.sfx.set(
      'crash',
      (() => {
        let phase = 0;
        let lpNoise = 0;
        return reg(
          synth(0.48, (t, _i, sr) => {
            const env = Math.exp(-t * 7.2);
            lpNoise = lpNoise * 0.78 + (Math.random() * 2 - 1) * 0.22;
            const freq = Math.max(42, 128 * Math.exp(-t * 6.5));
            phase += (2 * Math.PI * freq) / sr;
            const thud = Math.sin(phase) * 0.62;
            const crunch = lpNoise * 0.65 * Math.exp(-t * 4.5);
            return (thud + crunch) * env;
          }),
          { volume: 0.66 }
        );
      })()
    );

    this.sfx.set(
      'tireScreech',
      (() => {
        let lpNoise = 0;
        let prevNoise = 0;
        return reg(
          synth(0.28, (t) => {
            const env = Math.sin(Math.min(1, t / 0.28) * Math.PI);
            const raw = Math.random() * 2 - 1;
            // Gentle band-limited scrub instead of harsh dual-FM whistle
            lpNoise = lpNoise * 0.82 + raw * 0.18;
            const bp = lpNoise - prevNoise * 0.85;
            prevNoise = lpNoise;
            return bp * 0.55 * env;
          }),
          { volume: 0.26 }
        );
      })()
    );

    this.sfx.set(
      'engineRev',
      (() => {
        let phase = 0;
        return reg(
          synth(0.48, (t, _i, sr) => {
            const norm = t / 0.48;
            const env = Math.sin(norm * Math.PI);
            const base = 64 + Math.sin(norm * Math.PI) * 58;
            phase += (2 * Math.PI * base) / sr;
            const warmth = Math.sin(phase) * 0.42 + Math.sin(phase * 2) * 0.2 + Math.sin(phase * 3) * 0.08;
            return warmth * env * 0.85;
          }),
          { volume: 0.4 }
        );
      })()
    );

    this.sfx.set(
      'jetEngine',
      (() => {
        let phase = 0;
        let lpNoise = 0;
        return reg(
          synth(1.2, (t, _i, sr) => {
            const norm = t / 1.2;
            const env = Math.sin(norm * Math.PI);
            lpNoise = lpNoise * 0.9 + (Math.random() * 2 - 1) * 0.1;
            const freq = 92 + norm * 48;
            phase += (2 * Math.PI * freq) / sr;
            return (lpNoise * 0.55 + Math.sin(phase) * 0.24) * env * 0.72;
          }),
          { volume: 0.4 }
        );
      })()
    );

    this.sfx.set(
      'bulletFire',
      (() => {
        let phase = 0;
        let lpNoise = 0;
        return reg(
          synth(0.09, (t, _i, sr) => {
            const env = Math.exp(-t * 42);
            lpNoise = lpNoise * 0.72 + (Math.random() * 2 - 1) * 0.28;
            const freq = Math.max(65, 290 * Math.exp(-t * 18));
            phase += (2 * Math.PI * freq) / sr;
            return (Math.sin(phase) * 0.48 + lpNoise * 0.45) * env;
          }),
          { volume: 0.24 }
        );
      })()
    );

    this.sfx.set(
      'missileLock',
      reg(
        synth(0.36, (t) => {
          const beep = (t % 0.18) < 0.09 ? 1 : 0;
          return Math.sin(2 * Math.PI * 1680 * t) * 0.38 * beep;
        }),
        { volume: 0.45 }
      )
    );

    this.sfx.set(
      'waterSplash',
      reg(
        synth(1.5, (t) => {
          const env = Math.exp(-t * 2.1);
          const impact = Math.sin(2 * Math.PI * (96 * Math.exp(-t * 4.5)) * t) * 0.72;
          const spray = (Math.random() * 2 - 1) * 0.72 * Math.pow(Math.exp(-t * 1.4), 1.2);
          return (impact + spray) * env;
        }),
        { volume: 0.92 }
      )
    );

    // Looping Ambient Beds
    this.ambience.set(
      'menu',
      reg(
        synth(6.0, (t) => {
          const pad =
            Math.sin(2 * Math.PI * 130.81 * t) * 0.18 +
            Math.sin(2 * Math.PI * 164.81 * t) * 0.14 +
            Math.sin(2 * Math.PI * 196.0 * t) * 0.14 +
            Math.sin(2 * Math.PI * 246.94 * t) * 0.08 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 6)));
          const shimmer = Math.sin(2 * Math.PI * 523.25 * t) * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 3)), 4) * 0.04;
          return (pad + shimmer) * 0.7;
        }),
        { volume: 0.34, loop: true }
      )
    );

    this.ambience.set(
      'city',
      reg(
        synth(4.0, (t) => {
          const rumble = Math.sin(2 * Math.PI * 62 * t) * 0.14 + Math.sin(2 * Math.PI * 93 * t) * 0.09;
          const air = (Math.random() * 2 - 1) * 0.09;
          const horn = t > 2.4 && t < 2.8 ? Math.sin(2 * Math.PI * 340 * t) * 0.06 * Math.sin(((t - 2.4) / 0.4) * Math.PI) : 0;
          return rumble + air + horn;
        }),
        { volume: 0.32, loop: true }
      )
    );

    this.ambience.set(
      'park',
      reg(
        synth(4.0, (t) => {
          const breeze = (Math.random() * 2 - 1) * 0.06 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.25 * t));
          const chirp1 = t > 0.7 && t < 0.9 ? Math.sin(2 * Math.PI * (2200 + (t - 0.7) * 1400) * t) * 0.05 * Math.sin(((t - 0.7) / 0.2) * Math.PI) : 0;
          const chirp2 = t > 2.6 && t < 2.82 ? Math.sin(2 * Math.PI * (2600 - (t - 2.6) * 900) * t) * 0.045 * Math.sin(((t - 2.6) / 0.22) * Math.PI) : 0;
          return breeze + chirp1 + chirp2;
        }),
        { volume: 0.32, loop: true }
      )
    );

    this.ambience.set(
      'picnic',
      reg(
        synth(6.0, (t) => {
          const chord =
            Math.sin(2 * Math.PI * 261.63 * t) * 0.12 +
            Math.sin(2 * Math.PI * 329.63 * t) * 0.1 +
            Math.sin(2 * Math.PI * 392.0 * t) * 0.1 +
            Math.sin(2 * Math.PI * 493.88 * t) * 0.07 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 6)));
          return chord;
        }),
        { volume: 0.28, loop: true }
      )
    );

    this.ambience.set(
      'ominous',
      reg(
        synth(5.0, (t) => {
          const d1 = Math.sin(2 * Math.PI * 55 * t) * 0.34;
          const d2 = Math.sin(2 * Math.PI * 58.2 * t) * 0.28;
          const d3 = Math.sin(2 * Math.PI * 116.5 * t) * 0.12 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.4 * t));
          return (d1 + d2 + d3) * 0.65;
        }),
        { volume: 0.42, loop: true }
      )
    );

    this.ambience.set(
      'ocean',
      reg(
        synth(5.0, (t) => {
          const swell = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 5)), 1.6);
          const surf = (Math.random() * 2 - 1) * 0.16 * swell;
          const warmth = Math.sin(2 * Math.PI * 196 * t) * 0.07 + Math.sin(2 * Math.PI * 246.94 * t) * 0.05;
          return surf + warmth;
        }),
        { volume: 0.36, loop: true }
      )
    );

    this.ambience.set(
      'chase',
      (() => {
        let phase = 0;
        // Normal classic police cruiser siren wail (smooth 4s cycle, 670–1040 Hz)
        return reg(
          synth(4.0, (t, _i, sr) => {
            const norm = t / 4.0;
            const freq = 855 - 185 * Math.cos(2 * Math.PI * norm);
            phase += (2 * Math.PI * freq) / sr;
            const raw = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.14 + Math.sin(phase * 3) * 0.1;
            const seam = Math.min(1, t / 0.025) * Math.min(1, (4.0 - t) / 0.025);
            return Math.tanh(raw * 1.12) * 0.34 * seam;
          }),
          { volume: 0.24, loop: true }
        );
      })()
    );

    this.applySettings(this.settings);
  }

  applySettings(settings: GameSettings): void {
    this.settings = { ...settings };
    Howler.mute(settings.muted);
    Howler.volume(settings.masterVolume);
    this.ambience.forEach((h, name) => {
      if (name === this.activeAmbience) {
        h.volume(this.getAmbienceVolume(name));
      }
    });
  }

  private getAmbienceVolume(name: AmbienceName): number {
    const base = name === 'ominous' ? 0.5 : name === 'chase' ? 0.34 : name === 'menu' ? 0.4 : 0.36;
    return base * this.settings.musicVolume;
  }

  playSfx(name: SfxName, rate = 1.0, volumeScale = 1.0): void {
    if (!this.initialized) this.init();
    const h = this.sfx.get(name);
    if (!h) return;
    const now = performance.now();
    const minGap =
      name === 'siren'
        ? 1100
        : name === 'jetEngine'
        ? 900
        : name === 'tireScreech'
        ? 450
        : name === 'bulletFire'
        ? 140
        : name === 'crash'
        ? 140
        : 0;
    if (minGap > 0 && now - (this.lastSfxAt.get(name) ?? 0) < minGap) return;
    this.lastSfxAt.set(name, now);
    if (name === 'siren' || name === 'jetEngine') h.stop();
    const id = h.play();
    h.rate(rate, id);
    h.volume(Math.min(1, this.settings.sfxVolume * volumeScale), id);
  }

  setAmbience(name: AmbienceName): void {
    if (!this.initialized) this.init();
    if (this.activeAmbience === name) return;
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    const prevName = this.activeAmbience;
    const prev = this.ambience.get(prevName);
    if (prev) {
      prev.fade(prev.volume(), 0, 420);
      this.fadeTimer = setTimeout(() => {
        if (this.activeAmbience !== prevName) {
          prev.stop();
        }
        this.fadeTimer = null;
      }, 450);
    }
    this.activeAmbience = name;
    if (name === 'none') return;
    const next = this.ambience.get(name);
    if (next) {
      next.stop();
      next.volume(0);
      next.play();
      next.fade(0, this.getAmbienceVolume(name), 650);
    }
  }

  setMuffled(amount: number): void {
    // Apply genuine Web Audio low-pass filter on Howler's masterGain when available
    try {
      const ctx = Howler.ctx as AudioContext | null;
      const master = (Howler as unknown as { masterGain?: GainNode }).masterGain;
      if (!ctx || !master) return;
      if (amount <= 0.02) {
        if (this.muffleFilter && this.muffleFilter.context === ctx) {
          this.muffleFilter.frequency.setTargetAtTime(18000, ctx.currentTime, 0.08);
        }
        return;
      }
      if (!this.muffleFilter || this.muffleFilter.context !== ctx) {
        this.muffleFilter = ctx.createBiquadFilter();
        this.muffleFilter.type = 'lowpass';
        this.muffleFilter.frequency.value = 18000;
        this.muffleFilter.Q.value = 1.2;
        master.disconnect();
        master.connect(this.muffleFilter);
        this.muffleFilter.connect(ctx.destination);
      }
      const freq = 18000 * Math.pow(0.018, Math.min(1, amount));
      this.muffleFilter.frequency.setTargetAtTime(Math.max(240, freq), ctx.currentTime, 0.08);
    } catch {
      // Ignore if audio context not unlocked yet
    }
  }

  dispose(): void {
    this.sfx.forEach((h) => h.unload());
    this.ambience.forEach((h) => h.unload());
    this.urls.forEach((u) => URL.revokeObjectURL(u));
    this.sfx.clear();
    this.ambience.clear();
    this.urls = [];
    this.initialized = false;
  }
}

export const soundEngine = new GameSoundEngine();
