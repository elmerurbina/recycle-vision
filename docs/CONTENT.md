# Content: guidance, projects and drawings

Everything the app explains is in `src/content`, in English and Spanish, and ships inside the app. Changing it needs no code and no new model. Run `npm test` afterwards: it checks ids, translations and drawings. Users get the change with the next build.

| File | Contents |
|---|---|
| `objects.json` | The waste objects and the material of each |
| `guidance.json` | How to prepare and dispose of them, by region |
| `details.json` | What each object is, what factories make from it, and what is usually accepted |
| `projects.json` | Things to build, with their steps |
| `art.ts` | The drawings |
| `education.json` | Lessons |
| `challenges.json`, `achievements.json` | Challenges, points and badges |
| `specialItems.json` | Things that do not go in the home recycling bin (batteries, pill packs, clothes) and where to take them |
| `classMap.json` | Which object and material each model label means |

## How ideas are chosen

- If the exact object is known, from the model or from the user, such as "Glass jar", its own projects come first, with the user's photo. Projects for other objects of that material follow, without the photo.
- Aerosol cans have no projects on purpose: cutting or heating one is dangerous.
- If only the material is known, such as "Glass item", all its projects are shown with the photo.

The picture on the left is the user's photo, cut to the recognized item. The one on the right is a fixed drawing of the product, not an edited photo. This keeps the app offline, private and free to run.

## Projects

| Id | Project | Made from | Level | Minutes | Steps |
|---|---|---|---|---|---|
| `bottle_planter` | Self-watering planter | Plastic bottle | easy | 25 | 6 |
| `bag_dispenser` | Bag dispenser | Plastic bottle, Plastic bag or film | easy | 15 | 4 |
| `drawer_organizer` | Drawer organizer | Plastic container | easy | 20 | 4 |
| `bag_rope` | Braided rope | Plastic bag or film | medium | 45 | 5 |
| `newspaper_pots` | Seedling pots | Newspaper or magazine, Paper item | easy | 15 | 5 |
| `handmade_paper` | Handmade paper | Paper item, Newspaper or magazine | medium | 60 | 6 |
| `phone_stand` | Phone stand | Cardboard | easy | 10 | 4 |
| `desk_organizer` | Desk organizer | Cardboard | easy | 40 | 5 |
| `carton_feeder` | Bird feeder | Drink carton | easy | 30 | 5 |
| `jar_lantern` | Colored lantern | Glass jar | easy | 30 | 5 |
| `rope_vase` | Rope vase | Glass bottle, Glass jar | easy | 35 | 5 |
| `bottle_waterer` | Plant waterer | Glass bottle | easy | 10 | 5 |
| `can_pencil_holder` | Pencil holder | Metal container | easy | 25 | 5 |
| `can_planter` | Can planter | Metal container | medium | 30 | 5 |
| `can_bowling` | Bowling game | Aluminum can | easy | 30 | 5 |
| `compost_bin` | Home compost | Organic waste, Fruit or vegetable peel | medium | 40 | 5 |
| `citrus_cleaner` | Citrus cleaner | Fruit or vegetable peel | easy | 10 | 5 |
| `regrow_onion` | Regrow green onions | Organic waste, Fruit or vegetable peel | easy | 5 | 4 |
| `bokashi` | Bokashi bucket | Cooked food scraps, Organic waste | medium | 30 | 5 |

Nobody has built these from the instructions yet. Try them, and have the safety notes reviewed, before publishing the app.

## Add a project

1. Add an entry to `projects.json`:

   ```json
   {
     "id": "jar_bank",
     "objects": ["glass_jar"],
     "minutes": 15,
     "level": "easy",
     "title": { "en": "Coin bank", "es": "Alcancía" },
     "summary": { "en": "…", "es": "…" },
     "need": { "en": ["1 glass jar"], "es": ["1 frasco de vidrio"] },
     "safety": { "en": ["…"], "es": ["…"] },
     "steps": { "en": ["Step 1", "Step 2"], "es": ["Paso 1", "Paso 2"] }
   }
   ```

   `level` is `easy` or `medium`. Both languages need the same number of entries in every list. Put each danger in `safety` and also in the step where it happens.

2. In `art.ts`, add the finished product to `PROJECT_ART` and one drawing per step, in order, to `STEP_ART`, under the same id.
3. Run `npm test`.

## Drawings

Each drawing is SVG text, 320 × 200. `scene()` adds the background and table; `outdoors()` and `night()` are variants. `at(x, y, shape, scale, turn)` places a shape; most have their origin at the middle of the base, so `y` around 175 stands on the table.

```ts
jar_bank: [
  scene(at(160, 176, jar, 1.2)),
  scene(at(140, 176, jarBody, 1.2) + at(236, 150, lid) + arrow(230, 60, 160, 60)),
],
```

- Reuse the shapes at the top of the file: `bottle`, `jar`, `carton`, `scissors`, `glue`, `tape`, `plant`…
- Write no words, because both languages share the drawings. Numbers and units are fine: `note(80, 64, '5 cm')`.
- `CUT` is the dashed red line for cuts; `arrow()` shows movement.
- Look at every new drawing on a phone. The tests only check that it exists.
