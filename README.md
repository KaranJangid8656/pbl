# Mantra4Change Program Intelligence

**School implementation insights and evidence-backed grant reporting in one workspace.**

Built for the Mantra4Change Lead Full-Stack Product Developer Assessment. The application turns six synthetic CSV datasets into a working program monitoring and grant reporting experience, from source validation to a downloadable PDF report.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791) ![Prisma](https://img.shields.io/badge/Prisma-6-2D3748)

## At a glance

| Dataset | Scope |
| --- | --- |
| PBL school responses | 6,900 school-month records across July–September 2025 |
| Geography | 2,300 schools, 38 districts and 395 blocks |
| Grant reporting | 3 grants, 9 grant-month performance records and 45 finance lines |
| Evidence | 9 indexed synthetic media assets |

The supplied data is synthetic. Original CSV files remain unchanged during inspection and import.

## Product workflow

```mermaid
flowchart LR
    A[Original CSVs] --> B[Inspect and validate]
    B --> C[Transactional import]
    C --> D[(PostgreSQL)]
    D --> E[Program intelligence]
    D --> F[Grant reporting]
    E --> G[Review gaps and priorities]
    F --> H[Preview evidence-backed report]
    H --> I[Copy or download PDF]
    G --> J[Monthly leadership review]
```

### 1. Monitor program implementation

Open **Overview** to review participating schools, evidence submission, enrollment and session attendance. Select a reporting month, district, block, grade or subject to refine the view. Trend charts and previous-month comparisons use the selected scope.

### 2. Investigate gaps

Use **District Performance** to compare districts and drill into blocks. Sort by attendance to identify areas for follow-up. **Risk & Gap Analysis** applies the documented thresholds to actual indicator values.

### 3. Prepare a leadership review

In **AI Insights**, select the reporting scope and generate a monthly review. The output includes verified metrics, changes, priority areas, discussion points and proposed follow-up actions. Copy the summary for a meeting brief.

### 4. Produce a grant report

1. Open **Grant Reporting** and select a grant and reporting month.
2. Review approved and utilized units, outcomes, milestones and linked evidence.
3. Select **Generate report** to refresh the structured report preview.
4. Select **Copy** or **Download PDF** to export the report.

The PDF contains the displayed report text, with section headings and page numbers. Indexed media is available in the workspace for review.

### 5. Maintain source data

**Data Management** displays imported record counts and source fingerprints. Reimporting validates the configured files and replaces their records in a transaction. Repeated imports do not create duplicate school-month records.

## Architecture

```mermaid
flowchart TB
    UI[React workspace] --> API[Next.js route handlers]
    API --> S[Program and grant services]
    S --> M[Deterministic metrics and risk rules]
    S --> P[Prisma ORM]
    P --> DB[(PostgreSQL)]
    API --> AI[Optional Gemini service]
    M --> AI
    AI --> V[Validate fact IDs or use fallback]
    V --> UI
    UI --> PDF[Client-side PDF export]
    CSV[CSV sources] --> IMP[Import script: PapaParse and Zod]
    IMP --> P
```

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Interface | Next.js App Router, React, Tailwind CSS, Lucide | Navigation, filters, tables and reporting views |
| Visualization | Recharts | Monthly trends and geography comparisons |
| API | Next.js Route Handlers, TypeScript, Zod | Validated requests and structured responses |
| Storage | PostgreSQL, Prisma | Relational records, provenance and migrations |
| Ingestion | PapaParse, Zod | CSV parsing, validation and repeatable imports |
| AI | Optional Gemini API | Ordering verified facts with deterministic fallback |
| Export | jsPDF | Downloadable, paginated grant reports |

### Data model

```mermaid
erDiagram
    District ||--o{ Block : contains
    District ||--o{ School : locates
    Block ||--o{ School : contains
    School ||--o{ MonthlyResponse : reports
    MonthlyResponse ||--o{ GradeResponse : includes
    ImportBatch ||--o{ MonthlyResponse : sources
    Grant ||--o{ GrantCoverage : defines
    District ||--o{ GrantCoverage : covered_by
    Grant ||--o{ GrantMonth : reports
    GrantMonth ||--o{ FinanceLine : contains
    GrantMonth ||--o| GrantPerformance : measures
    GrantMonth ||--o{ EvidenceAsset : references
```

School code and month identify a response. Grant ID and month identify a grant reporting period. Grant coverage is recorded by district. The source does not contain a direct school-to-grant key.

## Getting started

### Hosted demo without PostgreSQL

The repository includes the supplied synthetic CSVs, indexed images and a generated read-only snapshot. On a hosting platform such as Vercel, set the project root to this directory, use `npm run build` as the build command, and set `DATA_MODE=seed` in the production environment. Redeploy after changing environment variables. No database is required in seed mode. Data reimport is disabled in this mode.

To use PostgreSQL instead, set `DATA_MODE=postgres` and a reachable hosted `DATABASE_URL` in the deployment environment. Apply migrations with `npm run db:deploy` and populate the database with `npm run data:import` from an environment that can reach it. A localhost database URL only works on the machine hosting that database. Keep credentials in the hosting platform's secret settings.

The snapshot is generated from the bundled source files using `npm run seed:build`. After changing source CSVs, validate and regenerate the snapshot before deploying. A production smoke test can be run after building with `node scripts/smoke-seed.mjs`.

### Prerequisites

- Node.js 22.16 or newer and npm
- Docker Desktop with Docker Compose, or PostgreSQL 16
- The original dataset folders alongside `mantra4change/`

### Local setup

Run these commands from the assignment folder containing `mantra4change/`.

```powershell
Set-Location mantra4change
npm ci --legacy-peer-deps
Copy-Item .env.example .env
docker compose up -d --wait
npm run db:generate
npm run db:deploy
npm run data:validate
npm run data:import
npm run dev
```

Visit **http://localhost:3000**. The local PostgreSQL container uses port **5433**. If you already have PostgreSQL, update `DATABASE_URL` in `.env` and skip the Docker command.

### Production build

```powershell
npm run build
npm start
```

Development and builds use webpack to accommodate restricted Windows environments where Turbopack junction creation can fail.

### Environment variables

| Variable | Purpose | Local default |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection | See `.env.example` |
| `DATA_MODE` | `seed` for read-only bundled data or `postgres` for PostgreSQL | PostgreSQL when a URL is set, otherwise seed |
| `AI_ENABLED` | Enable optional Gemini integration | `false` |
| `GEMINI_API_KEY` | Server-side API credential | Empty |

Keep `.env` private. To enable Gemini, set `AI_ENABLED=true` and supply a valid key, then restart the application.

## Data pipeline

The application expects this directory layout.

```text
M4C/
├── 02_Primary_PBL_Data/
│   └── csv_exports/
├── 03_Grant_Reporting_Evidence/
│   ├── csv/
│   └── images/
└── mantra4change/
    ├── app/
    ├── components/
    ├── lib/
    ├── prisma/
    ├── scripts/
    ├── tests/
    └── docs/
```

| Command | Purpose |
| --- | --- |
| `npm run data:inspect` | Regenerate the source profile and relationship checks |
| `npm run data:validate` | Validate configured CSVs and indexed image paths |
| `npm run data:import` | Import validated records into PostgreSQL |
| `npm run db:deploy` | Apply committed database migrations |
| `npm run db:generate` | Generate the Prisma client |

The importer records source filenames, row numbers and file fingerprints. It rejects duplicate keys and invalid required values. See the [Phase 1 inspection report](docs/phase-1-inspection.md) and [full data profile](docs/data-profile.json) for exact source headers and examples.

## Calculation reference

| Indicator | Formula |
| --- | --- |
| Participation | Schools conducting PBL ÷ sampled schools × 100 |
| Evidence submission | Schools with evidence ÷ sampled schools × 100 |
| Enrollment | Sum of class enrollment once per school-month |
| Attendance | Sum of Math and Science session attendance |
| Attendance rate | Session attendance ÷ twice enrollment × 100 |
| Single-subject attendance rate | Selected subject attendance ÷ enrollment × 100 |
| Grant utilization | Cumulative utilized units ÷ approved units × 100 |
| Month change | Current rate − previous calendar month rate, in percentage points |

Grade filters restrict class counts. Schools with no conducted grade cannot be attributed to a specific grade. Attendance represents session attendance and may count a student twice. Grant finance units have no specified currency. Approved budgets repeat across months, so utilization is calculated within the selected grant-month.

### Risk thresholds

| Category | Rate |
| --- | --- |
| On Track | ≥ 75% |
| Behind | ≥ 60% and < 75% |
| At Risk | ≥ 35% and < 60% |
| Critical | < 35% |
| Unavailable | Missing or invalid value |

Geographic risk uses attendance rate. Risk classification runs independently of AI.

## Responsible AI

The AI service receives verified statements derived from server-side calculations. Gemini can reorder their IDs for a leadership review. The service validates the returned IDs and renders the original statements. A timeout, invalid response or disabled provider triggers deterministic output.

```mermaid
flowchart LR
    A[Source records] --> B[Deterministic calculations]
    B --> C[Verified facts]
    C --> D[Optional model ordering]
    D --> E{Valid IDs?}
    E -->|Yes| F[Verified output]
    E -->|No| G[Deterministic fallback]
    C --> G
```

Raw CSV files and API credentials are never included in the model prompt. Live provider behavior requires a configured API key.

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/program?month=2025-09` | Filtered metrics, trends and geography |
| POST | `/api/review?month=2025-09` | Monthly review and proposed actions |
| GET | `/api/grants` | Grant list and reporting periods |
| GET | `/api/grants/:id?month=2025-09` | Grant detail and report preview |
| POST | `/api/grants/:id/report?month=2025-09` | Generate a report |
| GET | `/api/evidence/:id` | Serve a validated evidence image |
| GET | `/api/data` | Import history and record counts |
| POST | `/api/data/import` | Reimport configured source files |
| GET | `/api/settings` | Runtime AI configuration status |

## Quality checks

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Tests cover risk boundaries, source reconciliation, filters, aggregation, finance utilization, evidence path safety, AI fallback and PDF generation. PostgreSQL migrations and repeat imports were verified locally. Program, grant, review and evidence APIs were smoke tested.

## Security and deployment

- Database credentials and AI keys are server-side environment variables.
- Evidence paths are resolved against the images directory and checked after resolving filesystem links.
- Imports use fixed source locations and transactional writes.
- The assessment workspace has no authentication or role-based access control. Add both before exposing it to external users.
- Review dependency security findings, configure backups and monitoring, and use a managed secret store before production deployment.
- Multiple application replicas would require distributed import coordination. The current import guard is process-local.

## Technical review notes

The central design decision is to preserve the **school-month** grain and calculate metrics on the server. This avoids counting a school or its enrollment once per subject. Grade-level records preserve session detail for filtered calculations.

Grant performance is sourced from its own CSV and joined to finance and evidence by grant ID and reporting month. The source coverage districts reconcile to the reported school counts and enrollment across all nine grant-months.

AI is deliberately constrained to verified facts. This keeps risk classification, financial calculations and report generation usable when the provider is unavailable. Proposed actions remain unassigned until a team reviews them.
