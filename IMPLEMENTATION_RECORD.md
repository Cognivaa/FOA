# Font Office Automation (FOA) – Implementation Record & Changelog

## Project Stack & Architecture
- **Backend:** Node.js, Express.js (CommonJS), PostgreSQL, Prisma ORM, JWT, Zod
- **Frontend:** React, Vite, TailwindCSS
- **Currency/Finance:** BigInt minor units (paise) for strict financial consistency
- **Multi-Tenancy:** Schema with `organizationId` and `companyId`, strict middleware isolation, RBAC per company scope

---

## Phase Breakdown & Status Summary

| Phase | Description | Status |
|---|---|---|
| **Phase 1** | Foundation, Multi-Tenant SaaS, Auth, SuperAdmin, Companies & Settings | Completed |
| **Phase 2** | RBAC, Multi-Company Employee Management & Departments | Completed |
| **Phase 3** | Quotations, Tenders, Document Metadata & Approval Workflow | Completed |
| **Phase 4** | Project Operations, Phases, Jobs, Internal Office & Unified Tasks | Completed |
| **Phase 5** | Billing Engine, Tax Config, Payments, Two Allocation Methods & Ledger | Completed |
| **Phase 6** | Dashboards, Financial & Progress Reports, Notifications & Audit Logs | Completed |
| **Frontend** | React + Vite UI (Auth, Context, Multi-Company Sidebar, Dashboard, Projects, Quotations, Invoices, Tasks) | Completed |

---

## Detailed Log of Changes

### Initial Setup & Migration to Prisma
- **Created:** `prisma/schema.prisma` with 30 production-ready models and enums.
- **Created:** `prisma/seed.js` with comprehensive permission catalog.
- **Created:** Base infrastructure: `src/config/prisma.js`, `src/config/index.js`, `src/utils/response.js`, `src/utils/money.js`, `src/utils/counter.js`, `src/utils/pagination.js`.
- **Created:** Middleware: `auth.middleware.js`, `tenant.middleware.js`, `company.middleware.js`, `permission.middleware.js`, `error.middleware.js`.
- **Created:** Auth module: `auth.service.js`, `auth.controller.js`, `auth.validator.js`, `auth.routes.js`.

### Phase 1 Implementation Complete:
- **Middleware:**
  - `auth.middleware.js`: Attaches validated user, token claims `organizationId` and `companyId`, plus `requirePlatformAdmin` guard.
  - `tenant.middleware.js`: Validates active organization and confirms active user membership.
  - `company.middleware.js`: Confirms company assignment and attaches authorized roles.
- **Super Admin Module (`/api/v1/superadmin`):**
  - `GET /dashboard`, `GET /organizations`, `GET /organizations/:id`, `PATCH /organizations/:id/status`, `POST /organizations/:id/subscription`
  - `GET /plans`, `POST /plans`, `PATCH /plans/:id`, `GET /audit-logs`
- **Organizations Module (`/api/v1/organizations`):**
  - `GET /current`, `PATCH /current`
- **Companies Module (`/api/v1/companies`):**
  - `GET /`, `POST /` (with subscription limit enforcement on max companies), `GET /:id`, `PATCH /:id`, `PATCH /:id/status`, `GET /:id/settings`, `PATCH /:id/settings`
- **Settings Module (`/api/v1/settings`):**
  - `GET /`, `PATCH /` for non-hardcoded organization settings

### Phase 2 Implementation Complete:
- **Employees Module (`/api/v1/employees`):**
  - `POST /` (creates employee with multi-company check against org settings + max subscription employees limit)
  - `GET /` (paginated, searchable, company-scoped filter)
  - `GET /:id`, `PATCH /:id`, `PATCH /:id/status`
  - `POST /:id/companies` (assign company), `DELETE /:id/companies/:companyId` (remove company)
  - `PUT /:id/roles` (assign roleIds for company)
- **Roles & Permissions Module (`/api/v1/roles`, `/api/v1/permissions`):**
  - `GET /permissions` (comprehensive catalog)
  - `GET /roles`, `POST /roles`, `GET /roles/:id`, `PATCH /roles/:id`, `DELETE /roles/:id` (custom roles only; system roles protected)
  - `PUT /roles/:id/permissions` (custom permission mapping)
- **Departments Module (`/api/v1/departments`):**
  - `GET /`, `POST /` (unique departmentCode per company/org), `PATCH /:id` (manager assignment)

### Phase 3 Implementation Complete:
- **Clients Module (`/api/v1/clients`):**
  - `GET /`, `POST /` (unique clientCode per company/org), `GET /:id`, `PATCH /:id`
- **Quotations Module (`/api/v1/quotations`):**
  - `POST /` (calculates all items and grand totals in BigInt paise on backend, generates sequential quotation number)
  - `GET /` (paginated, filtered by company, status, search), `GET /reports/summary`
  - `GET /:id`, `PATCH /:id` (drafts only), `DELETE /:id` (drafts only)
  - `POST /:id/submit` (routes to Approval workflow or auto-approves based on org settings)
  - `POST /:id/approve`, `POST /:id/reject`, `POST /:id/send`
  - `POST /:id/convert-to-project` (idempotent conversion preventing duplicates)
- **Tenders Module (`/api/v1/tenders`):**
  - `POST /` (tender fee, EMD, proposals in paise), `GET /`, `GET /reports/summary`
  - `GET /:id`, `PATCH /:id`, `POST /:id/submit`, `POST /:id/record-result` (WON/LOST)
  - `POST /:id/convert-to-project` (strictly enforces `result = WON` and prevents duplicate conversions)
- **Approvals Module (`/api/v1/approvals`):**
  - `GET /pending` (filtered pending queue), `GET /history`, `GET /:id`
  - `POST /:id/approve`, `POST /:id/reject` with cascading state updates to quotation, bill, tender, payment
- **Documents Module (`/api/v1/documents`):**
  - `POST /complete` (document registration and linking to tenders), `GET /:id`, `DELETE /:id`

### Phase 4 Implementation Complete:
- **Progress Service (`src/services/progress.service.js`):**
  - Implements `computeFinalProgress` (MANUAL, AUTOMATIC, HYBRID with configurable weights)
  - `recalculateTaskHierarchy` triggers automatic hierarchical progress rollup: Subtask -> Parent Task -> Job -> Phase -> Project
- **Project Operations (`/api/v1/projects`):**
  - `POST /` (manual project creation with generated PRJ-0001 number, contract & budget amounts in BigInt paise)
  - `GET /` (paginated, filtered by company, status, search), `GET /:id`, `PATCH /:id`, `PATCH /:id/status`
  - Phase sub-routes: `POST /:id/phases`, `GET /:id/phases`, `PATCH /:id/phases/:phaseId`
- **Jobs Module (`/api/v1/jobs`):**
  - `POST /` (with configurable `billingPolicy` mode MULTIPLE vs SINGLE_FINAL), `GET /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/status`
  - `GET /:id/billing-summary` (aggregates total billed, total received, outstanding against job estimated cost)
- **Work Categories (`/api/v1/work-categories`):**
  - `GET /`, `POST /`, `PATCH /:id` for Department internal work classification
- **Unified Tasks Module (`/api/v1/tasks` & `/api/v1/internal-tasks`):**
  - Unified table handling both `workType = 'PROJECT'` and `workType = 'INTERNAL'`
  - Hierarchical subtask nesting via self-referential `parentTaskId`
  - `PATCH /:id/progress` updates progress, writes progress log to `workUpdates`, and triggers upward hierarchy recalculation
  - `POST /:id/assign` creates records in `workAssignments`, `POST /:id/comments`

### Phase 5 Implementation Complete:
- **Billing Service (`src/services/billing.service.js`):**
  - Backend item calculation in BigInt paise, tax computation, discount deduction
  - `validateJobBillingLimit` enforces Single-Final-Bill rule vs Multiple billing modes
- **Tax Configurations Module (`/api/v1/tax-configurations`):**
  - Versioned tax classifications (GST, CGST/SGST, IGST), effective date periods, component splits
- **Bills Module (`/api/v1/bills`):**
  - `POST /` (creates JOB_WISE or DIRECT_CASH bills, validates project/job references, generates INV-0001)
  - `GET /` (paginated, filtered by company, client, job, billType, paymentStatus), `GET /:id`, `GET /:id/summary`
  - `POST /:id/submit`, `POST /:id/approve`, `POST /:id/cancel`
- **Payments Module (`/api/v1/payments`):**
  - `POST /` (receives payment, checks partial payment setting & outstanding balance, generates REC-0001)
  - Allocates payment according to Method A (`INVOICE_LEVEL`) or Method B (`COMPONENT_WISE` main vs tax split)
  - Creates balanced double-entry `financialLedgerEntries` with status `POSTED`
  - Routes to approval workflow if `paymentApprovalEnabled = true`
  - `POST /:id/reverse` (reverses payment atomically, adjusts bill balance, writes reversing ledger entry)
  - `GET /outstanding` (outstanding bills list)

### Phase 6 Implementation Complete:
- **Reports & Dashboard Service (`src/modules/reports/reports.service.js`):**
  - Aggregates KPIs across projects, quotations, tenders, open tasks, bills, and payments
- **Dashboard APIs (`/api/v1/dashboard`):**
  - `GET /overview` (active projects, pending quotations, won tenders, financial breakdown)
  - `GET /projects` (counts by project status)
  - `GET /finance` (total billed, main amount, tax amount, total received, total outstanding in BigInt paise)
  - `GET /employees` (real-time active tasks per employee)
- **Reports APIs (`/api/v1/reports`):**
  - `GET /billing` (with date range & paymentStatus filters)
  - `GET /payments` (with date range filter)
  - `GET /tax` (GST report with total taxable and tax components)
  - `GET /project-progress` (progress metrics across projects)
- **Notifications Module (`/api/v1/notifications`):**
  - `GET /` (with `unreadOnly` filter), `PATCH /:id/read`
- **Audit Logs Module (`/api/v1/audit-logs`):**
  - `GET /` (tenant & company isolated activity log)

### Frontend Implementation Complete (React + Vite + TailwindCSS):
- **Core Config & Tooling:**
  - `package.json`, `vite.config.js` (with `/api` proxy to backend on port 5000)
  - `tailwind.config.js` & `src/index.css`
  - `index.html`, `src/main.jsx`, `src/App.jsx`
- **API Client & Auth Layer (`src/api/client.js`, `src/context/AuthContext.jsx`):**
  - Auto-attaches JWT `Authorization: Bearer <token>`, `x-company-id`, and `x-organization-id`
  - Transparent 401 token refresh rotation
  - Global `AuthContext`: session restore, login, registration, logout, and multi-company active context switching
- **Layout & Navigation:**
  - `src/components/Sidebar.jsx`: Dynamic company switcher dropdown, structured navigation (Operations, Sales, Finance, Org, SuperAdmin), user badge
  - `src/components/Navbar.jsx`: Active company pill, real-time unread notification popup with mark-as-read, logout
  - `src/components/ProtectedRoute.jsx`: Authentication gatekeeper with loading spinner
- **Functional Pages:**
  - `src/pages/Login.jsx`: Secure SaaS sign-in
  - `src/pages/Register.jsx`: Multi-tenant organization onboarding
  - `src/pages/Dashboard.jsx`: Real-time KPI metrics (Active projects, Quotations, Tenders, Tasks, Invoiced/Received/Outstanding balances in ₹, Recent projects table)
  - `src/pages/Projects.jsx`: Project cards, search filter, contract amounts, progress percentage bars, create project modal
  - `src/pages/Quotations.jsx`: Quotation list, dynamic line-item builder with tax & totals, approval & convert-to-project actions
  - `src/pages/Bills.jsx`: Billing status, receivables, payment recording modal directly from invoice row
  - `src/pages/Tasks.jsx`: Task tracking with interactive progress slider updating parent rollups in real-time
  - `src/pages/Employees.jsx`: Employee management with designations, multi-company assignments, role mapping, and status activation
  - `src/pages/Clients.jsx`: Customer directory with contact information, email, phone, and GSTIN
  - `src/pages/Tenders.jsx`: Bid tracking with EMD, tender fee, deadline, Mark Won/Lost actions, and convert-to-project workflow
  - `src/pages/Approvals.jsx`: Centralized approval queue with pending tab, decision remarks modal, and historical record
  - `src/pages/Settings.jsx`: Configurable approval toggles, billing policies, payment allocation method, and progress calculation weights
  - `src/pages/Companies.jsx`: Multi-company creation and instant active company switcher context
  - `src/pages/Roles.jsx`: Granular role creation, company vs org scope, and permission checkbox matrix
  - `src/pages/Departments.jsx`: Internal department directory, manager assignment, and work categories management
  - `src/pages/Reports.jsx`: Executive analytics with Billing, Payments, GST Compliance, and Project Progress tabs
  - `src/pages/SuperAdmin.jsx`: Platform dashboard, tenant organization suspension, subscription plans, and quota assignments

### Architectural Refactor & Zero-Dependency Validation:
- Satisfied constraint `"Dont need zod"`: Created native lightweight validator engine (`src/utils/validator.js`) with zero external runtime dependencies.
- Created `GET /api/v1/health/database` endpoint for live PostgreSQL database health verification.
- Added `src/utils/database.js` connection checking and PostgreSQL transaction utilities.
- Clean production frontend build verified via Vite (`npm run build` completed in 1.68s).

### End-to-End System Smoke Test (`Backend/test-e2e.js`):
- [x] Database Health Check: `GET /api/v1/health/database` (connected, PostgreSQL)
- [x] Organization & Default Company Onboarding: `POST /api/v1/auth/register`
- [x] Internal Department Creation: `POST /api/v1/departments`
- [x] Customer Creation: `POST /api/v1/clients`
- [x] Itemized Quotation Creation in paise: `POST /api/v1/quotations` (`QUO-0001`)
- [x] Quotation Submission & Board Approval: `POST /api/v1/quotations/:id/approve`
- [x] Idempotent Conversion to Project: `POST /api/v1/quotations/:id/convert-to-project` (`PRJ-0001`)
- [x] Job Creation with Configurable Billing Policy: `POST /api/v1/jobs` (`JOB-0001`)
- [x] Hierarchical Project Task & Progress Rollup: `PATCH /api/v1/tasks/:id/progress`
- [x] Job-Wise Invoice Issuance: `POST /api/v1/bills` (`INV-0001`)
- [x] Component-Wise Partial Payment & Balanced Ledger: `POST /api/v1/payments` (`REC-0001`)
- [x] Dashboard Overview Real-time Aggregation: `GET /api/v1/dashboard/overview`
- [x] Financial & Tax Reporting: `GET /api/v1/reports/billing`
- [x] Interactive Swagger / OpenAPI Documentation: Served at `GET /api/docs`
- [x] Commercial PDF Generation Engine:
  - Invoices: `GET /api/v1/bills/:id/pdf`
  - Quotations: `GET /api/v1/quotations/:id/pdf`
  - Payment Receipts: `GET /api/v1/payments/:id/pdf`
- [x] Frontend PDF Download Buttons: Integrated directly into `Bills.jsx` and `Quotations.jsx`
- [x] Object Storage Service (Cloudflare R2 / AWS S3):
  - Presigned upload URL generation: `POST /api/v1/documents/presign-upload`
  - Document metadata persistence & tender attachment: `POST /api/v1/documents/complete`
  - Presigned download URL generation: `GET /api/v1/documents/:id/download-url`
- [x] Asynchronous Background Worker Queue: Non-blocking worker dispatching for `NOTIFY_USER` and `AUDIT_EVENT`

### Phase 7 Implementation Complete (Automated Test Suite & Concurrency Hardening):
- [x] Jest & Supertest automated test suite (`Backend/tests/`):
  - `tenant-isolation.test.js`: Verified zero cross-tenant leakage, 404/403 access controls, and anti-spoofing guards.
  - `concurrency.test.js`: Verified atomic counter increments under 10 simultaneous concurrent requests with zero duplicate collisions.
  - `rbac.test.js`: Verified 401 unauthenticated blocks, role permission scopes, and public endpoint passes.
  - Test run status: **3 test suites passed, 8 tests passed, 0 failures**.
- [x] Continuous Integration Pipeline (`.github/workflows/ci.yml`):
  - Automated PostgreSQL 16 service, Prisma DB push, seed validation, Jest test execution, and Vite frontend asset compilation.

### Phase 8 Implementation Complete (Dockerization & Cloud Infrastructure):
- [x] Production Backend Dockerfile (`Backend/Dockerfile`, `Backend/.dockerignore`):
  - Node.js 20 Alpine with OpenSSL and native Prisma binary engines.
  - Startup entrypoint (`docker-entrypoint.sh`) ensuring automated DB connectivity wait, Prisma DB push, and permission seeding.
- [x] Production Frontend Dockerfile (`Frontend/Dockerfile`, `Frontend/.dockerignore`):
  - Multi-stage build producing static assets served by Nginx 1.27 Alpine.
  - Custom `Frontend/nginx.conf` with gzip compression, SPA client fallback, and `/api/` reverse proxy.
- [x] Multi-Container Compose Orchestration (`docker-compose.yml`):
  - Coordinates `postgres:16-alpine`, `redis:7-alpine`, `backend`, and `frontend` with healthchecks and persistent volumes.
- [x] Deployment Environment Template (`.env.docker.example`):
  - Centralized reference for database credentials, JWT secrets, port mappings, and domain hostnames.

### Phase 9 Implementation Complete (Company-Branded Word `.docx` Quotation Templating Engine):
- [x] Integrated `docxtemplater`, `pizzip`, `docx`, and `multer`:
  - Built [docx.service.js](file:///Users/cognivaa/Desktop/FOA/Backend/src/services/docx.service.js) for programmatic Word template generation, variable substitution, and item row duplication.
  - Dynamic template placeholders: `{companyName}`, `{clientName}`, `{quotationNumber}`, `{#items}...{/items}`, `{subtotal}`, `{taxTotal}`, `{grandTotal}`.
- [x] Multi-Tenant Company Template Management API:
  - `GET /api/v1/companies/quotation-template/sample`: Downloads the starter Word template with formatted tags.
  - `POST /api/v1/companies/:id/quotation-template`: Uploads & validates custom `.docx` template per company.
  - `GET /api/v1/companies/:id/quotation-template`: Streams active company template.
  - `DELETE /api/v1/companies/:id/quotation-template`: Resets template to system default.
- [x] Dynamic Quotation Word Export:
  - `GET /api/v1/quotations/:id/docx`: Merges quotation data into the company's active Word template and downloads `.docx`.
- [x] Frontend UI in [Quotations.jsx](file:///Users/cognivaa/Desktop/FOA/Frontend/src/pages/Quotations.jsx):
  - "Word (.docx) Template" modal for downloading starter template, uploading company template, viewing cheat sheet, and resetting.
  - "Word" and "PDF" download buttons on each quotation row.
- [x] Automated Test Suite (`Backend/tests/docx-template.test.js`):
  - 6 tests passing (sample download, default docx generation, invalid file rejection, custom template upload, custom template docx generation, reset to default).
  - All 4 test suites (14 tests) passing.

---
*(Phase 9 complete: Full-Stack Word .docx Quotation Templating Engine verified and production-ready)*
