# Facade backend

A small Express + TypeScript API for Facade's **optional** AI features, plus the Supabase database migration.

- **AI render**: turns the user's photo + chosen materials into a photorealistic render (Gemini image editing or a Replicate inpainting model).
- **Auto-detect**: asks a Gemini vision model where the walls, windows, doors... are, and returns pixel boxes the editor refines with SAM.

Everything else (segmentation, preview, estimation, saving projects) runs in the frontend and talks to Supabase directly. With no AI keys at all, the app still works; the frontend calls `GET /api/capabilities` and shows an info dialog instead of a button that would fail.

## Setup (Windows PowerShell)

```powershell
cd backend
npm install
Copy-Item .env.example .env   # then fill in the keys you have
npm run dev                   # http://localhost:4000
```

Database: open Supabase -> SQL Editor, paste `supabase/migrations/0001_init.sql`, run it, then enable **Allow anonymous sign-ins** under Authentication -> Sign In / Providers.

Node 20 works. Node 22+ is recommended (Node 20 reached end of life in April 2026).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with auto-reload (tsx watch) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled server |
| `npm run lint` / `npm run typecheck` / `npm test` | ESLint, TypeScript, Vitest |

## Endpoints

| Method | Path | Auth | Body | Success response |
| --- | --- | --- | --- | --- |
| GET | `/health` | no | | `{ ok: true }` |
| GET | `/api/capabilities` | no | | `{ render: { enabled, provider, usesMask, limitPerHour }, detect: { enabled, limitPerHour } }` |
| POST | `/api/render` | yes | `{ image, mask?, width, height, assignments: [{ regionType, regionLabel, materialName, variantName, category }] }` | `{ image, mimeType, provider, model }` |
| POST | `/api/detect` | yes | `{ image, width, height }` | `{ detections: [{ type, box: [x1, y1, x2, y2], point: [x, y] }] }` |

- **Auth**: `Authorization: Bearer <Supabase access token>` (guests from anonymous sign-in work too).
- **Images** are base64, with or without a `data:image/...;base64,` prefix. `image`: JPEG, PNG or WebP. `mask`: PNG, same size as the image, white = area to change. `mask` is required when `usesMask` is true (Replicate) and ignored by Gemini.
- **Render output** `image` is bare base64 (no prefix). Detections are in image pixels.
- **Errors** always look like `{ error: { code, message } }`:

| Status | code | When |
| --- | --- | --- |
| 400 | `invalid_request` / `invalid_json` | Bad body (the message names the field) |
| 401 | `unauthorized` | Missing, invalid or expired token |
| 413 | `payload_too_large` | Body over 15 MB |
| 429 | `rate_limited` | Hourly limit hit; also has `retryAfterSeconds` and a `Retry-After` header |
| 502 | `provider_error` | The AI provider failed or refused |
| 503 | `not_configured` / `auth_unavailable` | Feature switched off, or Supabase unreachable |
| 504 | `ai_timeout` | The AI took longer than `AI_TIMEOUT_MS` |

## How it works

```
src/
  index.ts             reads .env, builds providers, starts the server
  app.ts               Express app: CORS, routes, error handler (createApp is used by tests)
  config.ts            env parsing with zod (missing key = feature off, never a crash)
  routes/              health/capabilities, render, detect
  middleware/          auth (Supabase token), error handler
  providers/           render-provider.ts (interface), gemini.ts, replicate.ts, detect.ts
  lib/                 rate limiter, prompt builder, detection parsing, schemas, helpers
supabase/migrations/   0001_init.sql
```

- **Auth** uses Supabase `auth.getClaims(token)`: with asymmetric signing keys it checks the JWT signature locally against the project's cached public keys, and falls back to the Auth server for legacy keys.
- **Rate limiting** is an in-memory sliding window per user id (resets on restart; fine for one server). Every call that reaches the AI provider counts, including failed ones.
- **Timeouts**: every provider call gets an AbortSignal that fires after `AI_TIMEOUT_MS` or when the browser disconnects.
- Model names live in `.env` (`GEMINI_IMAGE_MODEL`, `GEMINI_VISION_MODEL`, `REPLICATE_INPAINT_MODEL`).
