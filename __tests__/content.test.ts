import modelInfo from '../assets/model/model.json';
import {
  ACHIEVEMENTS,
  CHALLENGES,
  CLASS_MAP,
  findObject,
  GUIDANCE,
  LESSONS,
  MATERIAL_DETAILS,
  OBJECT_DETAILS,
  OBJECTS,
  PROJECTS,
  projectsFor,
  REGIONS,
} from '../src/content';
import { OBJECT_ART, PROJECT_ART, STEP_ART } from '../src/content/art';
import { MATERIALS } from '../src/domain/types';
import { searchable, STRINGS, translate } from '../src/i18n/strings';

const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);

describe('bundled content', () => {
  it('maps every model label to a known object of the same material', () => {
    for (const label of modelInfo.labels) {
      const entry = CLASS_MAP[label];
      expect(entry).toBeDefined();
      expect(findObject(entry.objectClass)?.material).toBe(entry.material);
    }
  });
  it('lets the model reach all five categories', () => {
    expect(new Set(modelInfo.labels.map((l) => CLASS_MAP[l].material))).toEqual(new Set(MATERIALS));
  });
  it('has unique ids', () => {
    for (const list of [OBJECTS, GUIDANCE, LESSONS, CHALLENGES, PROJECTS]) unique(list.map((x) => x.id));
    unique(ACHIEVEMENTS.map((a) => a.code));
  });
  it('has valid guidance in both languages', () => {
    const regions = REGIONS.map((r) => r.id);
    for (const g of GUIDANCE) {
      expect(MATERIALS).toContain(g.material);
      expect(['recyclable', 'conditional', 'not_accepted', 'unknown']).toContain(g.recyclability);
      expect(regions).toContain(g.region);
      if (g.objectClass !== '*') expect(findObject(g.objectClass)?.material).toBe(g.material);
      expect(g.instructions.en.length).toBeGreaterThan(0);
      expect(g.warnings.en.length).toBeGreaterThan(0);
      for (const part of [g.instructions, g.preparation, g.warnings]) expect(part.es).toHaveLength(part.en.length);
    }
  });
  it('covers each material with a general rule and a lesson', () => {
    for (const m of MATERIALS) {
      expect(GUIDANCE.some((g) => g.material === m && g.objectClass === '*' && g.region === 'general')).toBe(true);
      expect(LESSONS.some((l) => l.topic === 'material' && l.material === m)).toBe(true);
    }
  });
  it('never calls plastic in general recyclable', () => {
    expect(GUIDANCE.find((g) => g.id === 'general:plastic:*')?.recyclability).toBe('conditional');
  });
  it('only offers lesson challenges that can be finished', () => {
    for (const { rule, target } of CHALLENGES) {
      if (rule.type !== 'read_lessons') continue;
      const available = LESSONS.filter((l) => !rule.material || l.material === rule.material).length;
      expect(target).toBeLessThanOrEqual(available);
    }
  });
});

describe('projects and details', () => {
  it('offers something to make with every object', () => {
    for (const o of OBJECTS) expect(projectsFor(o.id).exact.length).toBeGreaterThan(0);
  });
  it('has complete projects in both languages, for known objects', () => {
    for (const p of PROJECTS) {
      for (const id of p.objects) expect(findObject(id)).toBeDefined();
      for (const part of [p.need, p.safety, p.steps]) {
        expect(part.en.length).toBeGreaterThan(0);
        expect(part.es).toHaveLength(part.en.length);
      }
    }
  });
  it('has a drawing for every object, project and step', () => {
    for (const o of OBJECTS) expect(OBJECT_ART[o.id]).toContain('<svg');
    for (const p of PROJECTS) {
      expect(PROJECT_ART[p.id]).toContain('<svg');
      expect(STEP_ART[p.id]).toHaveLength(p.steps.en.length);
    }
    const all = [OBJECT_ART, PROJECT_ART, STEP_ART].map((x) => JSON.stringify(x)).join('');
    expect(all).not.toMatch(/NaN|undefined/);
  });
  it('explains every object and material in both languages', () => {
    for (const o of OBJECTS) {
      const { about, becomes } = OBJECT_DETAILS[o.id];
      expect(about.en && about.es).toBeTruthy();
      expect(becomes.es).toHaveLength(becomes.en.length);
    }
    for (const m of MATERIALS) {
      const { yes, no } = MATERIAL_DETAILS[m];
      expect(yes.es).toHaveLength(yes.en.length);
      expect(no.es).toHaveLength(no.en.length);
    }
  });
});

describe('translations', () => {
  it('uses the same placeholders in both languages', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
      expect(placeholders(STRINGS.es[key])).toEqual(placeholders(STRINGS.en[key]));
    }
  });
  it('fills placeholders', () => {
    expect(translate('es', 'progressOf', { a: 2, b: 5 })).toBe('2 de 5');
  });
  it('searches without accents', () => {
    expect(searchable('Plástico')).toContain(searchable('plastico'));
  });
});
