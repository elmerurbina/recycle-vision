export const MATERIALS = ['PLASTIC', 'PAPER', 'GLASS', 'METAL', 'ORGANIC'] as const;
export type Material = (typeof MATERIALS)[number];

export type Recyclability = 'recyclable' | 'conditional' | 'not_accepted' | 'unknown';
export type Language = 'en' | 'es';
export type ThemePreference = 'system' | 'light' | 'dark';
export type Frequency = 'daily' | 'weekly' | 'permanent';
export type ConfidenceLevel = 'high' | 'uncertain' | 'low';
export type Localized<T = string> = Record<Language, T>;

/** Rectangle in pixels of the original image. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RawDetection {
  classIndex: number;
  confidence: number;
  box: Box;
  /** Score of every class, in the model's order. */
  scores?: number[];
}

/**
 * identified  – class maps to a supported material
 * unsupported – the model knows the object, but it is outside the five categories
 * unknown     – the label is missing from the mapping
 */
export type MappingStatus = 'identified' | 'unsupported' | 'unknown';

export interface Detection {
  id: string;
  objectClass: string;
  material: Material | null;
  mapping: MappingStatus;
  confidence: number;
  level: ConfidenceLevel;
  box: Box;
}

export interface WasteActivity {
  id: string;
  objectClass: string;
  /** null when the model had no supported category for the object. */
  materialCategory: Material | null;
  /** null when the user chose the category by hand, without a model result. */
  confidence: number | null;
  correctedCategory: Material | null;
  activityDate: string;
  guidanceId: string | null;
  challengeId: string | null;
}

/** The category that counts: the user's correction always wins over the model. */
export function effectiveMaterial(a: Pick<WasteActivity, 'materialCategory' | 'correctedCategory'>): Material | null {
  return a.correctedCategory ?? a.materialCategory;
}

export interface Guidance {
  id: string;
  /** '*' applies to every object of the material. */
  objectClass: string;
  material: Material;
  recyclability: Recyclability;
  instructions: Localized<string[]>;
  preparation: Localized<string[]>;
  warnings: Localized<string[]>;
  region: string;
  version: string;
}

export type ChallengeRule =
  | { type: 'count_activities'; material?: Material }
  | { type: 'distinct_materials' }
  | { type: 'read_lessons'; material?: Material }
  | { type: 'self_report' };

export interface Challenge {
  id: string;
  title: Localized;
  description: Localized;
  category: string;
  target: number;
  points: number;
  frequency: Frequency;
  active: boolean;
  rule: ChallengeRule;
}

export interface ChallengeProgress {
  id: string;
  challengeId: string;
  periodKey: string;
  progress: number;
  completed: boolean;
  completedAt: string | null;
}

export interface ChallengeView extends Challenge {
  progress: number;
  completed: boolean;
  completedAt: string | null;
  /** Daily challenges rotate, so only some are on offer on a given day. */
  periodKey: string;
}

export interface EarnedAchievement {
  id: string;
  code: string;
  earnedAt: string;
}

export interface Preferences {
  language: Language;
  theme: ThemePreference;
  region: string;
  notificationsEnabled: boolean;
  reminderTime: string;
  notifyDaily: boolean;
  notifyChallenges: boolean;
  notifyIncomplete: boolean;
  onboardingCompleted: boolean;
}
