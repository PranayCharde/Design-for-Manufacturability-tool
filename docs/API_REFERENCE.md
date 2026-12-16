# MachineX CAD — REST API Reference (`/api/v1`)

Base URL: `/api/v1` (proxied in dev from `http://localhost:5173` to `http://localhost:5000`).
Authentication uses HTTP-only cookies (`machinex_token`) with JWT signing (`Bearer` fallback also supported).

## Health
- `GET /health` — Service status check.

## Authentication (`/auth`)
- `POST /auth/register` — Register `customer` or `manufacturer` (with optional `companyName`, `city`).
- `POST /auth/login` — Authenticate and set HTTP-only JWT cookie.
- `POST /auth/logout` — Clear authentication cookie.
- `GET /auth/me` — Get current authenticated user & company.
- `PATCH /auth/profile` — Update user and company profile details.

## CAD Validation & Analysis (`/cad`)
- `POST /cad/validate` — Validate file extension, size limits (≤50 MB), and magic-byte/header signature without uploading full CAD binaries.
- `POST /cad/save-analysis` — Save normalized geometry metadata (`dimensionsMm`, `volumeCm3`, `surfaceAreaCm2`, `triangleCount`, B-Rep counts, `dfmMetrics`) and execute rule-based DFM evaluation.
- `GET /cad` — List CAD models owned by current user (or all for admin).
- `GET /cad/:id` — Fetch CAD model details and all DFM analyses.
- `POST /cad/:id/reanalyze` — Re-evaluate DFM rules for a different manufacturing process or material.

## Materials (`/materials`)
- `GET /materials` — List materials (`?available=true`, `?category=...`).
- `POST /materials` *(manufacturer/admin)* — Add a new engineering material.
- `PATCH /materials/:id` *(manufacturer/admin)* — Update INR/kg rate, density, availability, or demo flag.

## Manufacturing Processes & Machines (`/processes`, `/machines`)
- `GET /processes` — List active manufacturing processes with hourly/setup/tooling/labour rates and finishing options.
- `PATCH /processes/:id` *(manufacturer/admin)* — Update process pricing & lead time configuration.
- `GET /machines` — List shop floor machines.
- `POST /machines` *(manufacturer/admin)* — Register a new machine.
- `PATCH /machines/:id` *(manufacturer/admin)* — Update machine parameters.

## Pricing (`/pricing`)
- `POST /pricing/calculate` — Calculate deterministic INR cost breakdown for a CAD model + material + process + quantity + finishing.
- `POST /pricing/compare` — Generate multi-process × multi-material × multi-quantity comparison matrix with DFM scores.
- `GET /pricing/config` — Retrieve global stock allowance, wastage, overhead, margin, and DFM threshold config.
- `PATCH /pricing/config` *(manufacturer/admin)* — Update global pricing & wastage parameters.

## Quotations (`/quotes`)
- `POST /quotes` — Create quotation with server-recalculated immutable pricing snapshot and auto quote number (`MXQ-YYMMDD-XXXX`).
- `GET /quotes` — List quotations (scoped to owner for customers, all for manufacturers/admins).
- `GET /quotes/:id` — Full quotation details including DFM analysis and pricing snapshot.
- `PATCH /quotes/:id/status` — Update quotation status (`Draft`, `Submitted`, `Under review`, `Quoted`, `Accepted`, `Rejected`, `Completed`), price override, or manufacturer notes.
- `GET /quotes/:id/pdf` — Stream generated PDFKit engineering quotation PDF.
- `POST /quotes/:id/enquiries` — Post an engineering message on a quotation thread.
- `GET /quotes/:id/enquiries` — Retrieve quotation enquiry messages.

## Manufacturer Portal (`/manufacturer`)
- `GET /manufacturer/dashboard` — KPIs, recent RFQs, and shop activity logs.
- `GET /manufacturer/requests` — Full customer quotation requests with CAD/DFM data.
- `GET /manufacturer/customers` — Registered customer directory.

## Admin Portal (`/admin`)
- `GET /admin/dashboard` — Platform metrics and security audit logs.
- `GET /admin/users` — List all users.
- `PATCH /admin/users/:id` — Update user role or activation status.
- `GET /admin/analytics` — Aggregations by status, process, and CAD format.
- `GET /admin/activity-logs` — Detailed activity audit log.
- `PATCH /admin/settings` — Update global DFM thresholds and margin settings.

