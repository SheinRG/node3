# Facade

**See your home renovated before you spend a rupee.** Upload a photo of your house, mark walls, windows and pillars, try paints, stone cladding, tiles and panels on the real facade, and get a transparent material and cost estimate you can take to a contractor.

> Hero GIF: _add `docs/screenshots/demo.gif`_ · Live demo: _add link_
>
> **No account, no database:** projects and photos are saved privately in your browser (IndexedDB), so the whole flow works with zero setup.

---

## What it does (assignment requirements → implementation)

| Requirement | How it's implemented | Where |
|---|---|---|
| Image upload + quality check | Drag & drop, EXIF fix, downscale to 1600 px, worker checks resolution, sharpness (variance of Laplacian), exposure, framing | `frontend/src/components/editor/upload`, `frontend/src/lib/imaging/quality.ts` |
| Region identification | In-browser SlimSAM click-to-segment (Web Worker, WebGPU → WASM), polygon tool, brush/eraser, optional AI auto-detect | `frontend/src/workers/sam.worker.ts`, `frontend/src/components/editor/canvas` |
| Material application | Catalog of paints, textures, stone, tiles, ACP/HPL panels, railings with rates, durability and suitability notes | `frontend/src/data/materials.ts`, `frontend/src/components/editor/design` |
| Redesigned output | Procedural textures warped by the facade homography and blended to keep original lighting; design variants; before/after; optional AI render | `frontend/src/lib/imaging/compositor.ts`, `backend/src/providers` |
| Area estimation | Homography from 4 facade corners + reference measurement, area by Jacobian integration, openings subtracted by overlap | `frontend/src/lib/estimation/area.ts`, `homography.ts` |
| Cost estimation | Quantities with wastage and pack rounding, material + labour, contingency, GST, editable rates, "show the math" | `frontend/src/lib/estimation/quantities.ts`, `cost.ts` |
| Report | Multi-page vector PDF (react-pdf) with images, region map, tables, formulas and limitations | `frontend/src/components/report` |
| Documentation | Estimation method, limitations, architecture | [`docs/`](docs) and the `/methodology` page |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js UI<br/>React + Zustand + Konva]
    SAM[[SAM worker<br/>Transformers.js SlimSAM]]
    IMG[[Imaging worker<br/>quality, textures, areas]]
    EST[Estimation engine<br/>pure TypeScript]
    IDB[(IndexedDB<br/>projects + photos)]
    UI <--> SAM
    UI <--> IMG
    UI --> EST
    UI <--> IDB
  end
  subgraph Backend[backend/ Express]
    API[/api/render, /api/detect<br/>rate limit per client/]
  end
  AI[(Gemini / Replicate<br/>optional)]
  UI --> API
  API --> AI
```

Key decisions:

- **Segmentation runs in the browser.** SlimSAM in a Web Worker means no GPU server and no API key for the core flow; it falls back to WASM, and to the polygon tool if the model can't load.
- **Two small deployables.** `frontend/` (Next.js) does everything users see; `backend/` (Express) only holds AI keys and proxies the optional render / auto-detect calls with rate limits.
- **Local-first storage.** Projects, masks and photos live in the browser's IndexedDB behind a small data API (`lib/projects`), so there are no accounts, no database server and no hosting cost; the API is shaped so a cloud database could be added later without touching the editor.
- **Procedural preview first, AI render second.** The instant preview is deterministic and always works; the photorealistic render is an optional extra that may hallucinate details and is labelled as such.
- **Pure estimation module.** All maths lives in `lib/estimation` with no React/DOM imports, so it is unit tested and the UI, PDF and docs use the same numbers.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## User workflow

```mermaid
flowchart TD
  A[Upload photo] --> Q{Quality check}
  Q -- reject: too small / too blurry --> A
  Q -- pass or warn --> R[2. Mark regions<br/>smart select, polygon, brush]
  R --> S[3. Scale<br/>4 facade corners + reference line]
  S --> D[4. Design<br/>materials per region, variants, before/after]
  D --> E[5. Estimate<br/>areas, quantities, costs, editable rates]
  E --> P[Export PDF report]
  D -. optional .-> AI[AI photorealistic render]
```

## Tech stack

| | Why |
|---|---|
| Next.js 16 (App Router) + React 19 + TypeScript strict | One framework for marketing pages, auth and the editor |
| Tailwind CSS v4 + shadcn/ui (Radix) | Accessible primitives with a custom "architect's studio" theme |
| Motion | Springy, reduced-motion-aware animation |
| Zustand + zundo | Small editor store with undo/redo |
| Konva / react-konva | Fast canvas layers for the photo, materials and tools |
| Transformers.js (SlimSAM) | Click-to-segment fully in the browser |
| IndexedDB | Local-first project and photo storage, no backend database needed |
| zod, react-hook-form | Validation of every external input |
| Recharts, @react-pdf/renderer | Cost charts and a vector PDF report |
| Vitest | Unit tests for the estimation engine and imaging |
| Express (backend) | Tiny, readable proxy that keeps AI keys secret |

## Running it locally (Windows PowerShell works)

Prerequisites: Node.js 20+ (22 recommended).

```powershell
# frontend
cd frontend
npm install
Copy-Item .env.example .env.local   # optional
npm run dev                          # http://localhost:3000

# backend (optional, only for AI render / auto-detect)
cd ..\backend
npm install
Copy-Item .env.example .env
npm run dev                          # http://localhost:4000
```

Scripts (both folders): `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run test`.

## Deploying

- **Frontend → Vercel:** import the repo and set *Root Directory* to `frontend`. No env vars are required.
- **Backend → Render / Railway / Fly (optional):** root `backend`, build `npm install && npm run build`, start `npm start`, set the env vars from `backend/.env.example` and `FRONTEND_ORIGIN=https://<your-domain>`, then set `NEXT_PUBLIC_API_URL` on Vercel.

## Documentation

- [How the estimation works](docs/ESTIMATION.md)
- [Limitations](docs/LIMITATIONS.md)
- [Architecture](docs/ARCHITECTURE.md)

## What I would build next

- Multi-photo facade stitching to cover side and rear walls.
- Monocular depth so balconies and pillars that stick out are measured correctly.
- Supplier price APIs and city-specific labour rates.
- A contractor marketplace that quotes directly from the PDF.
- A mobile capture guide with an AR level to get straight-on photos.

---

Estimates are advisory and not legally binding. Verify measurements on site.
