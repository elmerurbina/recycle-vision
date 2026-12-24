# RecycleVision website

Landing page and privacy policy of the RecycleVision app, in English and Spanish. Made with Astro; the result is plain files, without cookies or analytics.

| Page | Address |
|---|---|
| Home | `/` and `/es/` |
| Privacy policy | `/privacy/` and `/es/privacidad/` |

## Commands

Node 24. Run them in this folder, `website/`.

| Command | What it does |
|---|---|
| `npm install` | Install the packages, once |
| `npm run dev` | Work on the site, with live changes |
| `npm run build` | Check it and create it in `dist/` |
| `npm run preview` | See the result of the build |
| `npm run sync` | Copy projects and drawings again from the app |

## Publish on Vercel

1. In Vercel, **Add New > Project** and import this repository.
2. In **Root Directory**, choose `website`. This is the important step: the main folder is the mobile app.
3. Leave the rest as it is (Astro is detected) and press **Deploy**.

Vercel then publishes every push to the main branch, and makes a preview for the others.

- **Your own domain:** add it in Settings > Domains and deploy again. The site takes its address from Vercel, so there is nothing to change in the code.
- **Google Play:** use the address ending in `/privacy/`.

Before the first time, read the privacy policy and confirm the contact email in `src/config.ts`.

## Later

- When the app is on Google Play, put its address in `PLAY_URL`, in `src/config.ts`. "Coming soon" becomes a button.
- The demo video of each language is in `VIDEO`, in `src/config.ts`: put only the id from the YouTube link. Its thumbnail is `src/assets/demo-en.png` or `demo-es.png`.
- If the app changes what it does with data, update both policies (`src/pages/privacy.astro` and `src/pages/es/privacidad.astro`) and `POLICY_DATE`.
- The texts are in `src/i18n.ts` (interface and first sections) and `src/content.ts` (impact, uses, materials, questions). Figures need a source: check their links about once a year. The screenshots are in `src/assets/screens`.
