# Mantra4Change Program Intelligence

A school implementation and grant reporting workspace built for the Mantra4Change assessment. All schools, grants, financial units and media in the supplied dataset are synthetic.

## Features

- Monthly program metrics, five filters, trends and previous-month comparisons
- District and block comparisons, drill-down and deterministic risk categories
- Grant finance, performance, milestones, linked evidence and copyable report previews
- Filter-aware leadership reviews and proposed follow-up actions
- Optional Gemini fact ordering with validated deterministic fallback
- Source validation, repeatable transactional imports and import history

## Architecture

Next.js App Router serves the React interface and typed route handlers. PostgreSQL stores normalized records through Prisma. Server services calculate metrics from school-month and grade records. The browser consumes aggregate API responses. CSV import uses PapaParse and Zod. Recharts renders the charts and Lucide supplies icons.

| Location | Purpose |
| --- | --- |
| `app/` | Pages, layout and API routes |
| `components/` | Workspace navigation, filters, charts and reporting views |
| `lib/` | Database access, analytics, grant reports and AI service |
| `prisma/` | Schema and SQL migrations |
| `scripts/` | Source inspection and transactional import |
| `tests/` | Business logic tests using actual source data |
| `docs/` | Data dictionary, profiling output and assumptions |

The original datasets live alongside the application in `02_Primary_PBL_Data/` and `03_Grant_Reporting_Evidence/`. Keep this directory structure when running locally. Original CSVs are read without modification.

## Local setup

Requirements are Node.js 22.16 or newer, npm and Docker Desktop or a compatible PostgreSQL 16 instance.

~~~powershell
Set-Location mantra4change
npm ci --legacy-peer-deps
Copy-Item .env.example .env
docker compose up -d --wait
npm run db:generate
npm run db:deploy
npm run data:validate
npm run data:import
npm run dev
~~~

Open http://localhost:3000. The compose database binds to localhost port 5433. Update `DATABASE_URL` if using another instance. The included credentials are for local development only. Use `npm run build` followed by `npm start` for the production build.

## Data model and import

Districts contain blocks and schools. A school has one monthly response per reporting month in the supplied data. Grade responses store enrollment and Math and Science session attendance separately. Grants have coverage districts and monthly records with finance lines, one performance record and indexed evidence assets. Source filenames and row numbers are retained. Import batches record file hashes and validated row counts.

`npm run data:inspect` regenerates the profile in `docs/data-profile.json`. The inspection report in `docs/phase-1-inspection.md` explains the source fields and relationship checks. `npm run data:validate` validates all six files and evidence paths without a database. `npm run data:import` validates first and replaces the configured source records inside a transaction. Repeating the import does not duplicate records. Batch history identifies distinct source revisions.

## Metrics and assumptions

- Schools are distinct school codes within a month. Participation is conducted Yes divided by sampled schools.
- Evidence submission is evidence Yes divided by sampled schools, matching grant performance. A conditional rate among participating schools would use a different denominator.
- Enrollment sums Classes 6–8 once per school. Grade selection restricts the included class counts. Subject selection matches combined Math and Science responses to either subject.
- Session attendance sums the relevant subject and grade values. The overall rate divides attendance by twice enrollment, matching the source convention. A single-subject selection uses one potential session per enrolled student. Attendance counts session attendance and can include the same student twice.
- Grade and subject filters select responses using reported categories. Schools marked Not conducted have no reported grade, so they cannot be attributed to a particular grade. This can affect participation denominators under a grade filter.
- Month changes subtract the previous calendar month rate in percentage points. Missing denominators and unavailable prior periods remain unavailable.
- Risk uses On Track at 75% or higher, Behind at 60% to below 75%, At Risk at 35% to below 60%, and Critical below 35%. Invalid values are unavailable. Geographic risk uses attendance, and other indicators can be classified separately.
- Grant utilization is cumulative utilized units divided by approved units, summed across budget lines for the selected grant-month. Budgets repeat across months. The source does not specify a currency.

Grant coverage can be reconciled to PBL records by district and month. There is no explicit school-to-grant key. Grant reports use the grant performance source and indexed evidence for the selected period.

## AI and configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AI_ENABLED` | Set to `true` to enable Gemini |
| `GEMINI_API_KEY` | Server-side Gemini credential |

The application computes facts deterministically. The optional model receives structured, verified statements and returns an ordering of their IDs. The service validates that every ID appears exactly once and renders only the verified statements. Invalid output, timeouts and provider failures return the deterministic report. This conservative design limits free-form narrative generation. No raw CSV or credentials are sent to the model.

## Verification

~~~powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
~~~

The tests cover risk boundaries, source-based metric reconciliation, filtering, geographic aggregation, comparisons and finance utilization. The migration and repeat import were verified against PostgreSQL 16. The program, grant, review and evidence endpoints were smoke tested locally.

## Production considerations

This assessment workspace has no authentication or role-based authorization. Before deployment, add identity management, authorization for imports and reporting, rate limits, audit logging, secret management, backups and monitoring. The import endpoint accepts only the configured local sources. Evidence serving resolves real paths inside the images directory and only serves PNG files. Deploy the source evidence directory alongside the application or configure an equivalent protected asset store.

The app uses webpack for development and builds to avoid a Windows junction permission error encountered with Turbopack. Dependency auditing reported four high-severity findings after installation. Review and update dependencies before production deployment. Import execution is single-process guarded and would need a distributed job queue for multiple replicas. Future improvements include export formats, approval workflows, more detailed quality reporting and incremental aggregation for larger datasets.
