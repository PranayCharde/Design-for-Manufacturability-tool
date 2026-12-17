# MachineX CAD — 3D CAD Manufacturing Cost Estimation & DFM Platform

A production-oriented two-sided manufacturing SaaS MVP built in **pure JavaScript** (MERN + React Three Fiber + Three.js + OpenCascade WASM + Web Workers + PDFKit).

## Key Capabilities
- **Browser-Side CAD Processing (Web Workers)**:
  - **STEP / STP & IGES / IGS**: Parsed locally in a Web Worker using `occt-import-js` (OpenCascade Technology WebAssembly) preserving B-Rep solid/face counts.
  - **STL, OBJ, PLY, GLTF, GLB**: Parsed via Three.js loaders in the Web Worker.
  - **DXF**: Parsed via `dxf-parser` for 2D sheet-metal/laser profiles.
- **Interactive 3D CAD Viewer**:
  - Orbit, zoom, pan, standard orthogonal/isometric views (ISO, Front, Back, Top, Bottom, Left, Right), Reset camera, Solid/Wireframe toggle, Grid & Axes, Bounding Box overlay, Fullscreen mode, and Point-to-Point 3D Caliper Measurement tool.
- **Deterministic Rule-Based DFM Engine**:
  - Evaluates minimum wall thickness (inward normal raycasting), Z-axis undercut occlusion, >45° overhang area ratio, sharp internal concave corners, machine envelope limits, rotational symmetry (turning), and geometric complexity.
  - Transparently marks unmeasurable checks on mesh-only files as `Not supported` or `Unknown` rather than faking passes.
- **INR Manufacturing Cost & Pricing Engine**:
  - Models `Part weight = Volume × Density`, raw stock bounding allowance, material wastage, indicative heuristic machining hours, setup, tooling, labour, surface finishing, inspection, packaging, overhead, and profit margin.
  - Backend independently validates and locks an immutable pricing snapshot on every quotation.
- **Multi-Role Portals**:
  - **Customer**: Upload CAD, inspect 3D + DFM, compare materials/processes/batch quantities, submit RFQs, download PDFKit quotations, message manufacturers.
  - **Manufacturer**: Review RFQs, inspect CAD/DFM, customize INR material/process/machine rates, adjust quote prices & lead times, manage statuses.
  - **Admin**: Manage users/roles, configure global DFM thresholds and margins, view analytics and audit logs.

## Project Structure
```
machinex-cad/
  client/          # React 19 + Vite + Tailwind CSS + R3F + Three.js + Zustand + Web Workers
  server/          # Node.js + Express + Mongoose + JWT + Zod + PDFKit
  shared/          # Shared CAD format rules, DFM engine, and pricing engine
  docs/            # Implementation plan & API reference
  tests/           # Playwright E2E tests
```

## Prerequisites
- Node.js 20+ (tested on Node v24.12.0)
- MongoDB Server running locally (`mongodb://127.0.0.1:27017/machinex_cad`)

## Quick Start
```bash
# 1. Install dependencies
npm install
npm --prefix shared install
npm --prefix server install
npm --prefix client install

# 2. Configure environment (server/.env already created for local dev)
cp server/.env.example server/.env

# 3. Seed MongoDB catalog (12 materials, 6 processes, 7 machines, demo users)
npm run seed

# 4. Run API + Client concurrently
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1/health`

## Demo Credentials (Seeded)
Password for all demo accounts: `Demo@1234`
- **Customer**: `customer@machinex.in`
- **Manufacturer**: `manufacturer@machinex.in`
- **Admin**: `admin@machinex.in`

> **Rate Transparency Note**: Seeded material and process prices in Indian Rupees (INR ₹) are flagged `isDemoRate: true` as demonstration rates until updated by a manufacturer. Machining cycle times are indicative heuristic estimates.

## Testing
```bash
# Run shared unit tests, backend API integration tests, and React component tests
npm test
```

## Production Deployment (Railway)
1. Push the `machinex-cad/` directory (or set **Root Directory** to `machinex-cad` in Railway Service Settings).
2. Railway automatically uses [railway.json](railway.json) (or [Dockerfile](Dockerfile)) to build `shared`, `server`, and `client/dist`, and start Express serving both `/api/v1/*` and the Vite React SPA on a single URL.
3. Attach a **MongoDB** service in Railway (auto-sets `MONGO_URL`) or set `MONGODB_URI` to MongoDB Atlas.
4. Set required Railway environment variables:
   - `NODE_ENV=production`
   - `JWT_SECRET=<random-32+-char-secret>`
   - `CLIENT_ORIGIN=https://<your-railway-domain>.up.railway.app`
   - `SERVE_CLIENT=true`
   - `SEED_DEMO_USERS=false` (set `true` only if you want demo accounts seeded)
5. Railway healthcheck runs against `GET /api/v1/health`.

