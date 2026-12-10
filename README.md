# FindBack AI 2.0 — The Autonomous Lost & Found Detective

Phase 1 + Phase 2 Rapid MVP combining a Three.js / GSAP / Framer Motion frontend with an Express + TypeScript + SQLite backend (`node:sqlite`) and local image upload storage.

## Features Implemented

- **Persistent Storage (Zero External Accounts):** Local ACID SQLite database at `server/data/findback.db` via Node 24's built-in `node:sqlite`, pre-seeded with 3 initial sample counterparts for instant hackathon testing.
- **Image Uploading & Fingerprinting:** Multipart uploads (`POST /api/uploads/image`) validated by magic-byte inspection (`JPEG`, `PNG`, `WebP`, max 5 MB) and saved to `server/uploads/`.
- **Deterministic Multi-Agent Heuristic Matching:** Scores opposite-type Lost & Found reports across visual descriptors/image histograms, synonym-expanded text semantics, and location/time deltas (clearly labeled in the UI as heuristic/simulated AI scoring).
- **Zero-Leak Ownership Verification:** Private verification answers are HMAC-hashed server-side (`server/data/.local-secret`) and reporter contact info stays hidden until a claimant passes verification (`max 3 attempts`).

## Quick Start (Local Full-Stack Development)

```powershell
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173` (proxies `/api/*` to `http://127.0.0.1:4000`)
- Backend (Express + SQLite): `http://127.0.0.1:4000`

## Production Build & Single-Service Deployment

Express automatically serves the built `dist/` frontend bundle and SPA fallback alongside `/api/*`, binds `0.0.0.0:$PORT`, trusts reverse-proxy headers, and pins Node.js 24 (`engines.node >= 24.0.0` + `.node-version`):

```powershell
npm run build
npm start
```

### Deployment Files Included
- **`render.yaml` + `.node-version`**: Zero-card Render Free Web Service deploy (`npm ci --include=dev && npm run build`, `npm start`, `/api/health`). *(Note: Render's free web tier uses an ephemeral filesystem — data persists while running and re-seeds baseline items after spin-down.)*
- **`Dockerfile` + `fly.toml`**: Node 24 container with persistent `/data` volume mount (`FINDBACK_DATA_DIR=/data`) for Fly.io (`fly volumes create findback_data --size 1 && fly deploy`) or any Docker host (Railway, Koyeb).
