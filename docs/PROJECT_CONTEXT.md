# Font Office Automation (FOA) - Project Context & Architectural Blueprint

**Last Updated:** 2026-11-09  
**Platform Type:** Multi-Tenant SaaS ERP  
**Technology Stack:**  
- **Backend:** Node.js, Express.js (CommonJS), PostgreSQL, Prisma ORM (v6.8.2), JWT, Refresh Tokens  
- **Frontend:** React 18, Vite, TailwindCSS, React Router v6, Axios, Lucide Icons  
- **Database:** PostgreSQL (Local Port 5433 / `foa_db`), Single Shared Database with strict `organizationId` & `companyId` row-level isolation  
- **Financial Standard:** Currency stored in integer minor units (paise) / Decimal(18,2) to eliminate floating point imprecision  

---

## 1. Database Architecture & Models Overview (30 Models)

### Platform & Tenant Management
- `PlatformUser`: SaaS platform super-admins
- `Organization`: Root tenant holding subscription, billing policies, and default settings
- `SubscriptionPlan`: Pricing tiers (max companies, max employees, storage limits, feature flags)
- `Subscription`: Active tenant subscription and validity
- `PlatformAuditLog`: SaaS-level operations audit trail

### Organization & Multi-Company Structure
- `Company`: Operating entity within an organization (GSTIN, PAN, prefixes)
- `User`: Global user identity (email, password hash, status)
- `Membership`: User affiliation to an Organization (employee code, designation)
- `UserCompanyAssignment`: Many-to-many relationship allowing employees to work across multiple companies with specific roles
- `OrganizationSetting`: Dynamic settings (approvals, billing mode, progress weights, numbering formats)
- `CompanySetting`: Company-level overrides

### Dynamic RBAC
- `Role`: Organization or Company scoped roles (`ADMIN`, `PROJECT_MANAGER`, `ACCOUNTANT`, custom roles)
- `Permission`: 58 granular system permissions across all modules
- `RolePermission`: Mapping between roles and permissions
- `UserRole`: Assignment of roles to user memberships

### Sales & Pre-Execution
- `Client`: Customer records scoped to organization and company
- `Quotation`: Cost estimates, milestones, itemized pricing in paise, approval state, conversion flag
- `QuotationItem`: Line items with unit cost, quantity, tax rate, and total
- `Tender`: Government / Enterprise bids with EMD, tender fee, submissions, win/loss status
- `TenderDocument`: Bid documentation metadata

### Project & Internal Operations (Unified Task Engine)
- `Project`: External client projects linked to Quotation/Tender or created directly
- `ProjectPhase`: Sequential or milestone phases
- `Job`: Billable operational unit within a phase (supports `MULTIPLE` bills or `SINGLE_FINAL` bill)
- `Department`: Internal office departments (HR, Accounts, IT, Maintenance)
- `WorkCategory`: Department-specific work classifications
- `Task`: Unified task engine supporting both `workType = 'PROJECT'` and `workType = 'INTERNAL'`, self-referential `parentTaskId` for subtasks
- `WorkAssignment`: Multi-employee assignment with roles (`OWNER`, `ASSIGNEE`, `REVIEWER`)
- `WorkUpdate`: Progress logs, status changes, and time-tracking comments

### Finance & Billing
- `TaxConfiguration`: Versioned GST/tax rates and component splits (CGST, SGST, IGST)
- `Bill`: JOB_WISE or DIRECT_CASH invoices, item totals, tax breakdown, received vs outstanding
- `BillItem`: Billed deliverables or work items
- `Payment`: Received funds with support for partial payments
- `PaymentAllocation`: Supports Method A (`INVOICE_LEVEL`) and Method B (`COMPONENT_WISE` main vs tax split)
- `CreditNote`: Invoicing adjustments
- `FinancialAccount`: Chart of accounts
- `FinancialLedgerEntry`: Balanced double-entry accounting records (`POSTED`, `REVERSED`)

### Workflow & System Support
- `ApprovalWorkflow`: Configurable multi-step approval rules
- `ApprovalRequest`: Actionable approval tickets for quotations, bills, tenders, payments
- `ApprovalStep`: Individual stage reviews and decisions
- `Document`: File metadata linked to projects, jobs, tasks, tenders
- `Notification`: In-app user notifications
- `AuditLog`: Tenant-isolated audit trail
- `NumberCounter`: Atomic sequential document numbering (e.g., `INV-0001`, `PRJ-0001`, `QTN-0001`)

---

## 2. Business Workflows & Rules
1. **Multi-Tenant Isolation:** `organizationId` is derived exclusively from verified JWT authentication and cannot be injected from the client.
2. **Multi-Company Operations:** An employee can be assigned to multiple companies with distinct role permissions per company.
3. **Approval Engine:** Configurable on/off toggles at organization level for Quotations, Tenders, Bills, and Payments.
4. **Hierarchical Progress Rollup:** Automatic rollup ($P_f = P_m \times r_m + P_a \times r_a$) from Subtask $\rightarrow$ Task $\rightarrow$ Job $\rightarrow$ Phase $\rightarrow$ Project.
5. **Billing Rules:**
   - Single Final Bill: Restricts job billing to exactly one invoice when job reaches 100% completion.
   - Multiple Bills: Allows milestone-based intermediate billing up to estimated cost.
6. **Payment Allocation:**
   - Method A (Invoice-level): Direct deduction from outstanding total.
   - Method B (Component-wise): Pro-rata split between taxable amount and GST components.


## 3. Implemented Modules & Verification Status

| Module | Endpoints & Scope | Status |
|---|---|---|
| **Super Admin** | Platform dashboard, organization status suspension, subscription plans, quota enforcement | Completed & Verified |
| **Organization & Companies** | Multi-tenant organization setup, dynamic settings, multi-company prefix numbering | Completed & Verified |
| **Employees & RBAC** | Global user identity, multi-company employee assignments, 58 granular permissions, custom roles | Completed & Verified |
| **Internal Office** | Department creation, manager assignments, work categories, non-project work tracking | Completed & Verified |
| **Clients & Quotations** | Customer management, itemized paise calculations, approval workflows, idempotent project conversion | Completed & Verified |
| **Tenders** | Bid tracking, EMD, tender fees, Won/Lost state recording, project conversion | Completed & Verified |
| **Projects, Jobs & Tasks** | Hierarchical operational hierarchy, Single-Final vs Multiple billing policies, unified task engine with automatic progress rollups | Completed & Verified |
| **Billing & Payments** | Job-wise and direct cash invoicing, GST tax management, partial payments, Method A & B allocation, balanced financial ledger entries | Completed & Verified |
| **Reports & Dashboards** | KPI overviews, Billing report, Payments report, GST Tax compliance report, Project progress report | Completed & Verified |
| **Frontend UI (React + Vite)** | 17 production pages covering all workflows, multi-company switcher, responsive layout, clean production build | Completed & Verified |

---

## 4. Swagger Documentation & PDF Engine

- **Interactive API Documentation:** Available at `/api/docs` powered by Swagger UI and OpenAPI 3.0 specification (`Backend/src/docs/openapi.json`).
- **Commercial PDF Generation:** [`src/services/pdf.service.js`](file:///Users/cognivaa/Desktop/FOA/Backend/src/services/pdf.service.js) renders high-fidelity A4 documents:
  - `GET /api/v1/bills/:id/pdf`: Formatted Tax Invoice with GST breakdown, main taxable total, total received, and outstanding balance.
  - `GET /api/v1/quotations/:id/pdf`: Commercial proposals with itemized rates, quantities, and validity dates.
  - `GET /api/v1/payments/:id/pdf`: Official payment receipts reflecting payment mode, transaction reference, and allocation method.

---

## 5. Object Storage & Background Job Queue

- **Object Storage Service:** [`src/services/storage.service.js`](file:///Users/cognivaa/Desktop/FOA/Backend/src/services/storage.service.js) uses `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` supporting Cloudflare R2 and AWS S3 with secure pre-signed upload/download URLs and automated local storage fallback for offline development.
  - `POST /api/v1/documents/presign-upload`: Generates secure direct upload pre-signed URL.
  - `POST /api/v1/documents/complete`: Registers document metadata and links to projects or tenders.
  - `GET /api/v1/documents/:id/download-url`: Generates secure temporary download URL.
- **Asynchronous Background Worker Queue:** [`src/jobs/queue.js`](file:///Users/cognivaa/Desktop/FOA/Backend/src/jobs/queue.js) provides non-blocking job execution for `NOTIFY_USER`, `AUDIT_EVENT`, and background progress rollups.

---

## 6. Phase 7: Automated Test Suite & CI/CD Pipeline

- **Jest & Supertest Test Suite (`npm test`):**
  - **Multi-Tenant Boundary Security ([`Backend/tests/tenant-isolation.test.js`](file:///Users/cognivaa/Desktop/FOA/Backend/tests/tenant-isolation.test.js)):** Validates that Tenant B receives `404 Not Found` or `403 Forbidden` when attempting to access or mutate Tenant A's private assets, and prevents organizationId spoofing.
  - **Concurrency & Counter Locking ([`Backend/tests/concurrency.test.js`](file:///Users/cognivaa/Desktop/FOA/Backend/tests/concurrency.test.js)):** Validates atomic sequential number generation (`INV-0001` ... `INV-0010`) under 10 simultaneous concurrent requests with zero duplicate collisions.
  - **Dynamic RBAC ([`Backend/tests/rbac.test.js`](file:///Users/cognivaa/Desktop/FOA/Backend/tests/rbac.test.js)):** Validates unauthenticated 401 rejections, public health route exemptions, and role permissions.
- **GitHub Actions CI/CD Pipeline ([`.github/workflows/ci.yml`](file:///Users/cognivaa/Desktop/FOA/.github/workflows/ci.yml)):** Automated workflow running Prisma migrations, seeding, Jest tests, and Vite production builds on every push and PR.

---

## 7. Phase 8: Dockerization & Cloud Infrastructure

- **Backend Docker Container ([`Backend/Dockerfile`](file:///Users/cognivaa/Desktop/FOA/Backend/Dockerfile)):**
  - Node.js 20 Alpine with OpenSSL and libc6-compat for Prisma engine runtime.
  - Automatic migration push and seeding on container boot via [`docker-entrypoint.sh`](file:///Users/cognivaa/Desktop/FOA/Backend/docker-entrypoint.sh).
- **Frontend Docker Container ([`Frontend/Dockerfile`](file:///Users/cognivaa/Desktop/FOA/Frontend/Dockerfile)):**
  - Multi-stage build producing static assets served through an optimized [`nginx.conf`](file:///Users/cognivaa/Desktop/FOA/Frontend/nginx.conf).
  - Handles client-side SPA routing (`try_files $uri $uri/ /index.html`) and reverse proxies `/api/` traffic directly to the backend container.
- **Docker Compose Orchestration ([`docker-compose.yml`](file:///Users/cognivaa/Desktop/FOA/docker-compose.yml)):**
  - Multi-container architecture orchestrating `postgres` (PostgreSQL 16), `redis` (Redis 7), `backend`, and `frontend` with named persistent volumes and healthchecks.
  - Configuration template available at [`.env.docker.example`](file:///Users/cognivaa/Desktop/FOA/.env.docker.example).
