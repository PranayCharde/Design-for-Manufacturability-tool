# MachineX CAD — Implementation Plan

## Architecture Overview
A two-sided B2B CAD Manufacturing Cost Estimation & Design for Manufacturability (DFM) Platform built in pure JavaScript (MERN + Three.js + WebAssembly CAD processing).

### Monorepo Structure
```
machinex-cad/
  client/          # React 19 + Vite + Tailwind CSS + R3F + Three.js + Zustand + Web Workers
  server/          # Node.js + Express.js + Mongoose + JWT + Zod + PDFKit
  shared/          # Shared constants, unit conversion, DFM threshold defaults, pricing formulas
  docs/            # Implementation plan, API documentation, architecture & DFM limitations
  README.md
```

### Technical Decisions & Honesty Boundaries
1. **CAD Processing in Browser (Web Worker)**:
   - **STEP / STP & IGES / IGS**: Parsed in a dedicated Web Worker using `occt-import-js` (OpenCascade Technology compiled to WebAssembly). Extracts triangulated meshes per B-rep face/solid, face-to-solid topology, bounding boxes, and calculates exact signed volume & surface area from closed triangulated meshes plus preserves face/solid counts and B-rep metadata when present.
   - **STL, OBJ, PLY, GLTF, GLB**: Parsed in Web Worker / Three.js loaders (`STLLoader`, `OBJLoader`, `PLYLoader`, `GLTFLoader`). Clearly tagged as `mesh-only` (no native B-rep solids/faces/edges metadata unless reconstructed as mesh connected components).
   - **DXF**: Parsed using a lightweight JavaScript DXF parser (`dxf-parser` or built-in entity parser) for 2D/3D profiles (LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE, 3DFACE) supporting sheet metal / laser cutting / 2D extrusion profile inspection.
   - **Limitation transparency**: Triangulated formats (STL/OBJ/PLY/GLTF/GLB) do not contain native B-rep CAD features; the geometry engine explicitly marks `hasBrep: false` and marks B-rep-only checks accordingly instead of inventing fake solid/edge counts.
2. **Rule-Based DFM Engine (`shared/` + `server/services/dfm-engine/`)**:
   - Evaluates real mesh/geometry metrics (bounding box, aspect ratio, wall-thickness raycast/proximity estimation in worker, surface normals for overhang & undercut orientation checks relative to build/tool axis, sharp dihedral angle detection between adjacent faces, and hole/pocket feature heuristics where detectable).
   - Returns deterministic statuses: `Pass`, `Warning`, `Failure`, `Not supported`, `Unknown` — never random or AI-guessed.
3. **Pricing Engine (`shared/` + `server/services/pricing-engine/`)**:
   - Deterministic calculation using configurable raw stock allowance, wastage %, density (part weight = volume × density), indicative heuristic machining time (explicitly labeled as indicative), machine hourly rate, setup, tooling, labour, finishing, inspection, packaging, overhead, and profit margin.
   - Backend independently recalculates and stores an immutable pricing snapshot on every quotation.
4. **Database & Auth**:
   - MongoDB (`mongodb://localhost:27017/machinex_cad`) with Mongoose schemas: `User`, `Company`, `CADModel`, `Analysis`, `Material`, `ManufacturingProcess`, `Machine`, `PricingConfiguration`, `Quotation`, `Enquiry`, `ActivityLog`.
   - HTTP-only JWT cookie authentication, bcrypt password hashing, Zod validation, rate limiting, NoSQL injection sanitization, role-based access (`customer`, `manufacturer`, `admin`).

## Execution Phases
- **Phase 1**: Project initialization, monorepo scaffolding, design system (Tailwind CSS, Inter/Manrope/JetBrains Mono, Deep Navy `#111827`, Slate `#1E293B`, Blue `#2563EB`, Emerald `#10B981`, Amber `#F59E0B`, Background `#F8FAFC`), shared core constants, health check API & client shell.
- **Phase 2**: Landing page (hero + interactive 3D mechanical component + how it works + formats + processes + DFM + materials + pricing workflow + FAQ + footer) and Authentication (Register, Login, Logout, `/auth/me`, HTTP-only cookies, role-based routing).
- **Phase 3**: Customer, Manufacturer, and Admin dashboard shells with sidebar navigation, theme toggle, skeleton loaders, empty states, and profile management.
- **Phase 4**: CAD file upload dropzone (format validation, file size/complexity limits, magic-byte/header validation) and Browser 3D CAD Viewer (OrbitControls, standard orthogonal/isometric views, wireframe/solid, grid/axes, bounding box, fullscreen, measurement tool, model info panel) with Web Worker processing.
- **Phase 5**: Geometry extraction & normalization engine (volume, surface area, bounding box, triangle count, B-rep solid/face/edge counts where supported, units conversion, validity checks, `/cad/validate`, `/cad/save-analysis`, `/cad/:id`).
- **Phase 6**: Rule-based DFM engine (wall thickness raycast/proximity, deep-hole/cavity L:D heuristics, undercut & overhang normal checks, sharp internal corner dihedral checks, machining accessibility, complexity score; process-specific rules for CNC Milling, CNC Turning, FDM, SLA, Sheet Metal).
- **Phase 7**: Material & Manufacturing Process & Machine database (seeded Indian Rupee ₹ demonstration rates clearly labeled as demo rates; full CRUD for manufacturers/admin).
- **Phase 8**: Modular Pricing Engine (raw stock allowance, wastage, volume×density weight, heuristic machining time, setup, tooling, labour, finishing, inspection, packaging, overhead, profit; single-part & batch quantity tiers; independent backend recalculation).
- **Phase 9**: Material & Process Comparison page (side-by-side comparison cards & tables across materials, processes, quantities, finishing options).
- **Phase 10**: Quotation system & PDFKit quotation generator (auto quote number, status lifecycle, immutable pricing snapshot, downloadable PDF quotation, quotation history & detail pages).
- **Phase 11**: Manufacturer & Admin portals (incoming requests, inspect CAD & DFM, respond/quote, manage rates/processes/machines/DFM thresholds/users/analytics/activity logs).
- **Phase 12**: Security hardening, comprehensive Vitest + React Testing Library + Playwright end-to-end verification, optimization, and complete README/deployment docs.

