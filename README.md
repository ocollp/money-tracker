# Money Tracker

Personal finance dashboard: net worth over time, monthly changes, burn rate, runway, and heatmap. Data from Google Sheets; login with Google.

**Monorepo:** `apps/web` (Vite + React) · `apps/api` (Fastify + MongoDB + JWT for profile/settings sync).

## Setup

1. Clone the repo and install dependencies (workspaces install web + api):

   ```bash
   npm install
   ```

2. Copy env template for the **web** app and fill in your values:

   ```bash
   cp apps/web/.env.example apps/web/.env
   ```

   You can also keep a single `.env` at the **repository root** (same folder as `package.json`); Vite merges `VITE_*` from root **and** `apps/web/.env`, with the web app file winning on conflicts.

   Edit your `.env` (root or `apps/web/`) with:
   - `VITE_GOOGLE_CLIENT_ID` — Google OAuth client ID (Web application)
   - Nothing personal: every `VITE_*` value ends up in the public JavaScript. Sheet IDs, names, mortgage and goals go in `PRIVATE_CONFIG` on the API (see `apps/api/.env.example`), which sends them only after login to people listed in `SHEETS_ACCESS`.
   - Optional: `VITE_API_URL` — base URL of the API (e.g. `http://localhost:3001`). When set, after Google login the app exchanges the Google token for an app JWT and can load/save profile settings from MongoDB.

3. **API + MongoDB**, needed for real data (the demo works without it):

   ```bash
   cp apps/api/.env.example apps/api/.env
   ```

   Set `MONGODB_URI`, `JWT_SECRET`, and `CORS_ORIGIN` (your Vite origin). See `apps/api/README.md`.

4. Run locally:

   ```bash
   npm run dev       # web (Vite) + API (port 3001) together — recommended
   npm run dev:web   # only Vite
   npm run dev:api   # only API
   ```

   If MongoDB is not running locally, the API still listens (dev only); login needs a working DB. See `apps/api/README.md`.

## Tests

```bash
npm test           # run once (also runs on git commit via Husky)
npm run test:watch # watch mode while developing
```

Vitest covers `apps/web/src/utils/*.test.js` and the API under `apps/api/test/*.test.js` (no Mongo needed for API tests).

## Before you push

**Pre-commit (Husky):** each `git commit` runs `npm test` first. If tests fail, the commit is aborted.

To avoid committing secrets or personal data, run:

```bash
npm run check-safe
```

This checks that `.env` / `apps/web/.env` and `public/data.csv` are not staged. Never commit `.env` — use GitHub Actions secrets for deployment.

## Deploy (e.g. GitHub Pages)

- Add `VITE_GOOGLE_CLIENT_ID` and `VITE_API_URL` as **Repository secrets** (Settings → Secrets and variables → Actions). A secret passed to the build stops being secret.
- Push to `main`; the workflow builds `apps/web` and deploys. The site will be at `https://<user>.github.io/<repo>/`.

The API (`apps/api`) is not deployed by this workflow; host it separately (Railway, Fly.io, etc.) and set `PRIVATE_CONFIG` and `SHEETS_ACCESS` there.

## Stack

**Web:** React, Vite, Tailwind CSS, Recharts. Google Identity Services + Google Sheets API for auth and data.

**API:** Fastify, MongoDB, JWT — see `apps/api/README.md`.
