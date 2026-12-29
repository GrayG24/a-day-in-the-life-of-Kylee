export type ScreenId = 'menu' | 'level1' | 'level2' | 'level3';

export type ModalId = 'none' | 'levels' | 'settings' | 'credits' | 'pause';

export interface GameSettings {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  mouseSensitivity: number;
  invertY: boolean;
  muted: boolean;
  quality: 'standard' | 'high';
}

export interface LevelStatsRecord {
  bestScore: number | null;
  bestTime: number | null;
  bestCollectibles: number | null;
  totalCollectibles: number | null;
}

export interface ChapterProgress {
  level1Complete: boolean;
  level2Complete: boolean;
  level3Complete: boolean;
  chapterComplete: boolean;
  bestDropDistance: number | null;
  levelStats: {
    level1: LevelStatsRecord;
    level2: LevelStatsRecord;
    level3: LevelStatsRecord;
  };
}

export interface DialogueLine {
  speaker: string;
  text: string;
  accentColor?: string;
  progress?: number;
  canAdvance?: boolean;
}

export interface HudObjectiveItem {
  id: string;
  label: string;
  done: boolean;
  progress?: string;
}

export interface HudBannerStats {
  completionTime: number;
  score: number;
  objectivesCompleted: number;
  objectivesTotal: number;
  collectiblesFound: number;
  collectiblesTotal: number;
  extraLabel?: string;
  extraValue?: string;
}

export interface LevelCompletionData {
  distance?: number;
  score?: number;
  completionTime?: number;
  collectiblesFound?: number;
  collectiblesTotal?: number;
}

export interface HudSnapshot {
  objective?: string;
  objectives?: HudObjectiveItem[];
  controlsHint?: string;
  phaseLabel?: string;
  phase?: string;
  score?: number;
  elapsedTime?: number;
  collectibles?: {
    label: string;
    found: number;
    total: number;
  } | null;
  meters?: {
    label: string;
    value: number;
    max: number;
    color: string;
  }[];
  interactPrompt?: string | null;
  checkpointToast?: string | null;
  sceneIntro?: string | null;
  distanceToTarget?: number | null;
  targetBearingDeg?: number | null;
  altitude?: number | null;
  speed?: number | null;
  dropReady?: boolean;
  dropCountdown?: number | null;
  targetScreenPos?: { x: number; y: number; visible: boolean } | null;
  dialogue?: DialogueLine | null;
  letterbox?: boolean;
  blurAmount?: number;
  fadeBlack?: number;
  flashWhite?: number;
  flashbackActive?: boolean;
  flashbackText?: string | null;
  slowMoActive?: boolean;
  vignetteStrength?: number;
  locationReveal?: {
    text: string;
    opacity: number;
  } | null;
  banner?: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    tone: 'gold' | 'emerald' | 'finale' | 'miss';
    primaryLabel?: string;
    secondaryLabel?: string;
    showMenuButton?: boolean;
    autoActionId?: string;
    stats?: HudBannerStats;
  } | null;
  skipPrompt?: boolean;
}

export interface LevelMeta {
  id: Exclude<ScreenId, 'menu'>;
  number: string;
  title: string;
  location: string;
  summary: string;
  accent: string;
}

export const LEVELS: LevelMeta[] = [
  {
    id: 'level1',
    number: '01',
    title: 'The Bird Incident',
    location: 'Times Square, NYC',
    summary: 'Free-fly across an expanded Times Square, clear aerial sky rings, plummet past skyscrapers, and bless Kylee.',
    accent: '#fbbf24',
  },
  {
    id: 'level2',
    number: '02',
    title: 'Family Friendly',
    location: 'Neighborhood Plaza & Park',
    summary: 'Explore as Crispy Concords, pilot Bazerk’s drone with live wind physics, then witness Joe’s unforgettable entrance.',
    accent: '#38bdf8',
  },
  {
    id: 'level3',
    number: '03',
    title: 'Vice Escape',
    location: 'Vice Boulevard → Sky → The Bahamas',
    summary: 'Escape Vice City cops with Jadih, take off on a private jet, dodge fighter jet bullets and missiles, crash-land in the ocean, and wake up in the Bahamas.',
    accent: '#22d3ee',
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.78,
  sfxVolume: 0.9,
  musicVolume: 0.55,
  mouseSensitivity: 1.0,
  invertY: false,
  muted: false,
  quality: 'high',
};

const EMPTY_STAT: LevelStatsRecord = {
  bestScore: null,
  bestTime: null,
  bestCollectibles: null,
  totalCollectibles: null,
};

export const DEFAULT_PROGRESS: ChapterProgress = {
  level1Complete: false,
  level2Complete: false,
  level3Complete: false,
  chapterComplete: false,
  bestDropDistance: null,
  levelStats: {
    level1: { ...EMPTY_STAT },
    level2: { ...EMPTY_STAT },
    level3: { ...EMPTY_STAT },
  },
};

export interface SceneController {
  update: (dt: number, elapsed: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
  onAction?: (action: string) => void;
  setPaused?: (paused: boolean) => void;
  setSettings?: (settings: GameSettings) => void;
  restart?: () => void;
  pointerLock?: () => void;
}
