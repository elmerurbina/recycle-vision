import type { Challenge, Guidance, Localized, Material } from '../domain/types';
import achievementsJson from './achievements.json';
import challengesJson from './challenges.json';
import detailsJson from './details.json';
import classMapJson from './classMap.json';
import educationJson from './education.json';
import guidanceJson from './guidance.json';
import objectsJson from './objects.json';
import projectsJson from './projects.json';
import specialItemsJson from './specialItems.json';

export interface WasteObject {
  id: string;
  material: Material;
  name: Localized;
}
/** Something the model recognizes that belongs in none of the five categories, such as a battery. */
export interface SpecialItem {
  id: string;
  name: Localized;
  advice: Localized<string[]>;
}
export interface Lesson {
  id: string;
  topic: 'importance' | 'separation' | 'mistakes' | 'reuse' | 'material';
  material: Material | null;
  title: Localized;
  summary: Localized;
  body: Localized<string[]>;
}
export type AchievementMetric = 'activities' | 'materials' | 'corrections' | 'challenges' | 'lessons' | 'points';
export interface AchievementDef {
  code: string;
  icon: string;
  metric: AchievementMetric;
  threshold: number;
  title: Localized;
  description: Localized;
}
/** Something to build from waste. Its drawings are in art.ts. */
export interface Project {
  id: string;
  /** Waste objects it can be made from. */
  objects: string[];
  minutes: number;
  level: 'easy' | 'medium';
  title: Localized;
  summary: Localized;
  need: Localized<string[]>;
  safety: Localized<string[]>;
  steps: Localized<string[]>;
}
interface ObjectDetails {
  about: Localized;
  /** New products that the recycling industry makes from it. */
  becomes: Localized<string[]>;
}
interface MaterialDetails {
  yes: Localized<string[]>;
  no: Localized<string[]>;
}
export interface Region {
  id: string;
  name: Localized;
  description: Localized;
}
export type ClassMap = Record<string, { objectClass: string; material: Material | null }>;

// JSON imports widen literals to string; __tests__/content.test.ts checks the real values.
export const OBJECTS = objectsJson as WasteObject[];
export const SPECIAL_ITEMS = specialItemsJson as SpecialItem[];
export const CLASS_MAP = classMapJson as ClassMap;
export const LESSONS = educationJson as Lesson[];
export const CHALLENGES = challengesJson as Challenge[];
export const ACHIEVEMENTS = achievementsJson as AchievementDef[];
export const GUIDANCE = guidanceJson.items as Guidance[];
export const REGIONS = guidanceJson.regions as Region[];
export const PROJECTS = projectsJson as Project[];
export const OBJECT_DETAILS = detailsJson.objects as Record<string, ObjectDetails>;
export const MATERIAL_DETAILS = detailsJson.materials as Record<Material, MaterialDetails>;
export const DEFAULT_REGION = 'general';

export const findObject = (id: string) => OBJECTS.find((o) => o.id === id);
export const findSpecialItem = (id: string) => SPECIAL_ITEMS.find((i) => i.id === id);
/** The catch-all object of a material, used when only the material is known. */
export const genericObject = (material: Material) => OBJECTS.find((o) => o.material === material)!.id;

export const projectsOfMaterial = (material: Material) =>
  PROJECTS.filter((p) => p.objects.some((id) => findObject(id)?.material === material));
/** Ideas for one object: those made for it first, then others of the same material. */
export function projectsFor(objectId: string): { exact: Project[]; related: Project[] } {
  const material = findObject(objectId)?.material;
  // A spray can may explode when cut, so nothing is offered next to it, not even ideas for other cans.
  if (!material || objectId === 'aerosol') return { exact: [], related: [] };
  const all = projectsOfMaterial(material);
  // "Plastic item" may be any of them, so everything fits until the user says what it is.
  if (objectId === genericObject(material)) return { exact: all, related: [] };
  return { exact: all.filter((p) => p.objects.includes(objectId)), related: all.filter((p) => !p.objects.includes(objectId)) };
}
