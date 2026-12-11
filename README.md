# Geolens

A free geography and Earth science website, in English and Spanish, written mainly for US students aged 11–18 and their teachers. Explore 62 interactive 3D labs alongside case studies, field trips, teacher notes, a glossary, an atlas and live weather and earthquake tools. Labs are aligned to US standards (NGSS, AP Environmental Science, AP Human Geography, C3, Texas TEKS) first and to England's curriculum (KS3, GCSE, A-level) second.

Readers can switch the whole site to Spanish. Teachers can embed a single lab in a course page (Canvas, Schoology, Google Sites) from the Embed button on its lab or teacher-notes page.

**Website:** [terralens-kohl.vercel.app](https://terralens-kohl.vercel.app/)

This repository contains the complete Geolens redesign, including the source code, photographs, textures, 3D models, map datasets, content, dependency lockfile and verification scripts. It continues the original TerraLens project; the existing website retains its original deployment address.

## Run locally

Use Node.js 22.12+ or Node.js 24 and npm.

```bash
git clone https://github.com/g17612121666-star/geolens.git
cd geolens
npm ci
npm run dev
```

The default development address is `http://localhost:8080`. To choose another port, run `npm run dev -- --port 8085`.

The site runs without a login, API key or database. Student work stays in the browser and is handed in with a code. Map tiles, forecasts, live earthquake, tide and river data and embedded videos need an internet connection; pages and labs a visitor has opened keep working offline (`public/sw.js`). `npm run dev` and `npm run build` first copy the MapLibre worker from `node_modules` into `public/maplibre/` (ignored by Git).

## Check and build

Run all four before pushing. GitHub Actions runs the same checks on every pull request and on `main` (`.github/workflows/checks.yml`).

```bash
npm run typecheck
npm run lint       # must report 0 errors; warnings are tolerated
npm test           # scientific-model, content, Spanish and page-size tests in scripts/**/*.test.mjs
npm run build
```

`npm run preview` serves the production build at `http://127.0.0.1:8081`. Nitro generates Vercel Build Output API files in `.vercel/output/`.

## Deploy to Vercel

With the Vercel CLI installed and an authorized account:

```bash
vercel link
npm run build
vercel deploy --prebuilt --prod
```

Choose the intended project when linking. Local Vercel account/project configuration, generated output, dependency folders, environment secrets and review-image caches are intentionally excluded from Git. They are not needed to reproduce the website from source.

## Project layout

| Directory | Contents |
| --- | --- |
| `src/routes/` | Website pages and shared document shell |
| `src/labs/` | Lab scenes, scientific geometry and shared 3D components |
| `src/lib/labs/content.json` | Lab metadata, steps, quiz questions, glossary terms and teacher notes |
| `src/lib/labs/es/` | Each lab's Spanish text |
| `src/lib/es/`, `src/lib/i18n-es.ts` | Spanish for field trips, case studies, the atlas, photos and the interface |
| `src/lib/labs/standards.ts`, `src/lib/labs/courses.ts` | Curriculum standards and the teacher Courses page |
| `src/lib/` | Scientific models, cases, glossary, atlas, weather and hand-in logic |
| `public/` | All runtime photographs, textures, models, map datasets, fonts and icons |
| `scripts/` | Tests, content dictionaries, media preparation and build tooling |
| `server/` | Security headers and search-indexing rules, and a cached proxy for NOAA's ENSO status |
| `reports/` | Dated implementation, validation and source-review records |

## Add or update a lab

[CLAUDE.md](CLAUDE.md) has the full conventions. In short:

1. Add the lab's metadata, steps, quiz questions, glossary terms and teacher notes to `src/lib/labs/content.json`. Glossary definitions live only in `scripts/glossary-definitions.json`. Quiz `answer` is a zero-based index into `choices`; spread correct answers across positions, and never reorder the choices of an existing question.
2. List the standards it really teaches in its `standards`, US frameworks first, then England's. Add a standard to `src/lib/labs/standards.ts` before using it. A lab with an NGSS high-school expectation also needs the "HS Earth Sci" stage.
3. Add `src/labs/<slug>/scene.tsx` with a default export, built procedurally inside `ScienceStudio`. Read lab state with `useLabState("params", …)` and move objects with lab time in `useLabFrame()` (`src/labs/tick.ts`). Report numbers through `ScienceReadout`, which gives the lab its Record and Table buttons.
4. Register its lazy scene import in `src/labs/registry.ts`, and append its slug to `HANDIN_LABS` in `src/lib/hand-in.ts` (append only: never reorder that list).
5. Add `src/lib/labs/es/<slug>.json` with its Spanish text: the same steps, questions and choices in the same order and every control key, but no answers. Every new literal `t("…")` needs an entry in `src/lib/i18n-es.ts`.
6. Take its card picture with `node scripts/capture-lab-thumbs.mjs <base-url> <slug>` from a running site, and take it again whenever the model changes.
7. The shared `/lab/<slug>` route supplies the player, and `/embed/<slug>` the embeddable copy. Label exaggerated scales and schematic geometry, then check the scientific behavior, loading state, small-screen layout and production build before releasing.

## Photographs

Every photograph the site shows lives in `public/photos/verified/` and has a record in `scripts/verified-photo-sources.json` (source page, license, credit, alt text and caption). `src/lib/photo-assign.ts` maps photos to labs, glossary terms, cases and realms; `scripts/atlas-photo-assignments.json` maps them to atlas places; `public/photos/manifest.json`, written by `scripts/audit-media.mjs`, feeds the image-credits page. When you add or remove a photo, update all of these together, add its Spanish alt text and caption to `src/lib/es/photos.json`, and run `python3 scripts/make-photo-variants.py` for its 640px and 960px WebP copies.

Source datasets that are only needed to regenerate site files are not committed. `scripts/fetch-reconstruction.py` re-downloads the GPlates coastline snapshots used by `scripts/bake-reconstructions.mjs`.

## Data and media credits

Sources include NASA, USGS, BGS, NOAA, the National Weather Service, the Met Office, Natural Earth, Open-Meteo and OpenStreetMap/OpenFreeMap. Individual assets have their own source and license information; free access to the website does not replace those terms.

- [Image credits on the website](https://terralens-kohl.vercel.app/image-credits)
- [Geographic dataset sources](public/geo/SOURCES.md)
- [Texture sources](public/textures/pbr/SOURCES.md)
- [Media review](reports/geolens-media-review.md)

## Delivery records

- [Geolens redesign](reports/GEOLENS-DELIVERY.md)
- [September 2026 production release](reports/GEOLENS-RELEASE-2026-09-21.md)

Historical reports describe the checks performed on their recorded dates; they are not continuous availability guarantees.

## Stack

React 19, TypeScript, TanStack Start/Router, Vite, Nitro, Tailwind CSS, React Three Fiber/Three.js, drei, Zustand and MapLibre GL.
