// Copies the projects and drawings from the app. Run `npm run sync` after changing them there.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const app = resolve(process.argv[2] ?? '..');
const json = (name) => JSON.parse(readFileSync(`${app}/src/content/${name}.json`, 'utf8'));
const { OBJECT_ART, PROJECT_ART } = await import(pathToFileURL(`${app}/src/content/art.ts`).href);

const objects = json('objects');
const projects = json('projects').map(({ id, objects: from, minutes, title, summary }) => ({
  id,
  minutes,
  title,
  summary,
  from: from[0],
  fromName: objects.find((o) => o.id === from[0]).name,
}));
rmSync('public/art', { recursive: true, force: true });
mkdirSync('public/art', { recursive: true });
for (const p of projects) {
  writeFileSync(`public/art/${p.id}.svg`, PROJECT_ART[p.id]);
  writeFileSync(`public/art/from-${p.from}.svg`, OBJECT_ART[p.from]);
}
writeFileSync('src/data/projects.json', JSON.stringify(projects, null, 2) + '\n');
console.log(`${projects.length} projects copied`);
