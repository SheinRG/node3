# Architecture

## Overview

```mermaid
flowchart TB
  subgraph Browser["Browser (frontend/, Next.js 16)"]
    Pages["Pages: landing, methodology, auth, dashboard, editor"]
    Store["Zustand editor store + zundo history"]
    Canvas["Konva stage: photo · materials · regions · tools · scale"]
    SAMW[["sam.worker.ts<br/>SlimSAM encode/decode"]]
    IMGW[["imaging.worker.ts<br/>quality · texture layers · area integration"]]
    Est["lib/estimation (pure TS)"]
    PDF["@react-pdf report"]
    Data["lib/projects data API"]
  end
  IDB[("IndexedDB<br/>projects + photos")]
  BE["backend/ Express<br/>/api/render · /api/detect"]
  AI[("Gemini / Replicate")]

  Pages --> Store --> Canvas
  Canvas <--> SAMW
  Canvas <--> IMGW
  Store --> Est --> PDF
  Store <--> Data
  Data <--> IDB
  Store --> BE --> AI
```

## Folders

```
frontend/
  src/app/           routes: (marketing), dashboard, project/[id], try-sample
  src/components/    ui (shadcn), marketing, motion, dashboard, editor, report
  src/lib/           estimation, imaging, sam, editor, projects, ai, report
  src/stores/        editor store (document + ui slices, history)
  src/workers/       sam.worker.ts, imaging.worker.ts
  src/data/          materials.ts, region-types.ts
  src/types/         shared zod schemas (project, material, geometry)
backend/
  src/routes/        capabilities, render, detect
  src/providers/     render provider interface + gemini + replicate, detect
  src/middleware/    client id for rate limits, errors
  src/lib/           rate limiter, prompt builder, detection parsing
```

## Data model

`projects` object store in IndexedDB (one record per project; photos in a second `images` store):

| Column | Content |
|---|---|
| `original_image_path`, `thumbnail_path` | Keys in the images store, `{owner}/{project_id}/original.jpg` |
| `image_width`, `image_height` | Processed photo size (≤ 1600 px long side) |
| `regions` jsonb | `{schemaVersion, items: Region[]}`, each with type, label, RLE mask, optional polygon |
| `perspective` jsonb | four corners or `skipped` |
| `scale` jsonb | reference line `p1, p2, lengthFt, preset` + optional cross-check width |
| `designs` jsonb + `active_design_id` | named designs: `regionId → {materialId, variantId, strength}` |
| `rate_overrides`, `settings` jsonb | per-project rates, coats, contingency, GST, multipliers |
| `last_total`, `status` | for the dashboard cards |

Every jsonb blob has a `schemaVersion` and is validated with zod (`src/types/project.ts`) on read and write. Masks are run-length encoded to keep rows small.


## State management

- **Document state** (regions, perspective, scale, designs, rates, settings) is undoable through zundo. Gestures such as a brush stroke or a vertex drag pause history and commit one step.
- **UI state** (step, tool, selection, zoom/pan, save status) is not undoable.
- Masks are stored as immutable RLE objects; decoded masks and outlines are cached in `WeakMap`s keyed by those objects.
- **Autosave** debounces 1.5 s after changes and saves on step change. On failure it keeps a localStorage draft, shows "Offline, will retry" and retries with backoff; a newer draft is restored on reload.

## Workers

- `sam.worker.ts` loads SlimSAM with Transformers.js (WebGPU first, WASM fallback), reports download progress, encodes the photo once and decodes masks for include/exclude points and boxes.
- `imaging.worker.ts` runs the quality checks, renders per-region material layers (texture sampled through `H`, luminance-preserving blend, openings excluded) and integrates region areas. Messages are a typed request/response map with ids.

## Security

- **Server-only keys**: AI keys live only in `backend/.env`; the browser never sees them.
- **Rate limiting**: per-client sliding window (render 5/hour, detect 20/hour) and a 60 s provider timeout.
- **Private by default**: projects and photos never leave the browser except the photo sent for an optional AI render.
- **Validation**: zod on env, request bodies, provider responses and every stored record.

## Graceful degradation

| Missing / failing | Behaviour |
|---|---|
| No AI keys / backend | Render and auto-detect open an info dialog |
| SAM can't load | Toast + switch to the polygon tool |
| No WebGPU | WASM backend, "compatibility mode" chip |
| AI error / timeout | Error card with retry; preview unaffected |
| Save fails (storage full / blocked) | Local draft, "will retry", backoff |
| Huge photo | Downscaled to 1600 px, user informed |
