# Phase 1 · Repository and data inspection

## Repository

The application lives in `mantra4change/`. It is a Next.js 16.5.3 App Router starter using React 19.3.1, TypeScript and Tailwind CSS 4.3.3. The application contains the starter page, root layout and global styles. Dependencies and a lockfile exist. Prisma, CSV parsing, validation and charting are not yet configured.

Git resolves to a repository above the workspace. Avoid staging unrelated files. Confirm the intended Git root before committing.

## Reproducible inspection

Run `node scripts/inspect-data.mjs` from the application directory. The script writes `docs/data-profile.json` with actual headers, inferred types, missing counts, distinct counts, examples, numeric ranges, sample records and relationship checks. It reads the original CSVs without modifying them.

| Source | Rows | Exact duplicates |
| --- | ---: | ---: |
| July PBL | 2,300 | 0 |
| August PBL | 2,300 | 0 |
| September PBL | 2,300 | 0 |
| Grant profile and finance | 45 | 0 |
| Grant performance | 9 | 0 |
| Evidence index | 9 | 0 |

No blank cells were found in the inspected columns. All three PBL files have the same headers. There are 2,300 distinct school codes, 38 district labels and 395 block labels in the July file. School code plus month is unique in the combined data.

## Data dictionary

The complete exact header dictionary and examples are in `data-profile.json`. The following groups describe their meaning.

| Source fields | Type and interpretation |
| --- | --- |
| Reporting Month, Timestamp | YYYY-MM period and local timestamp text |
| School name and synthetic school code question fields | Text, code identifies school |
| District question field, Block Details | Text geography labels |
| PBL conducted and evidence submitted question fields | Yes/No flags at school-month grain |
| Class/classes and subject question fields | Text categories, including Not conducted and Not applicable |
| Class 6, 7, 8 enrollment question fields | Integer counts across all sections |
| Class 6, 7, 8 Science and Math attendance question fields | Integer session averages, zero for subjects not taught |
| Derived totals, rate and risk status | Source-derived integers, fractional rate and category |
| grant_id, donor, grant_name, period_start, period_end, covered_districts | Grant metadata, ISO dates and semicolon-separated district labels |
| reporting_month, budget_line, approved_budget_units, monthly_utilized_units, cumulative_utilized_units, cumulative_utilization_rate, finance_note | Grant-month-budget-line finance records; units are unspecified |
| period_end_date, report_due_date, report_status | Grant reporting metadata |
| sampled_school_records, schools_completed_pbl, pbl_completion_rate, schools_with_evidence, evidence_submission_rate, total_enrollment, total_attendance, attendance_rate, risk_status | Grant-month performance measures and source classifications |
| milestone_summary, draft_report_text | Source text, including milestone status and role |
| record_id, record_type, grant_id, donor, reporting_month, district, title, summary_or_caption, file_name, relative_path, usage_note | Evidence metadata and relative asset path |

## Relationships and checks

PBL has one response per school per month in this dataset. Grant finance has five lines per grant-month across three grants. Grant performance has one row per grant-month. Evidence has nine unique IDs and all reference an existing grant-month. All finance rows also match a performance row. All nine indexed PNG paths exist under the grant evidence directory. The first activity image was visually inspected and depicts a synthetic classroom activity. All assets must retain their synthetic labels.

Matching the grant covered districts to PBL school records for the same month reproduces reported school counts and enrollment for all nine grant-months. This is a reconciliation check, not an explicit school-to-grant foreign key. Evidence joins by grant ID and month. Some district values are group labels and should be displayed as supplied.

## Calculation decisions

- Participation = distinct schools with conducted Yes / distinct schools in the filtered month. July, August and September counts are 1,687, 1,899 and 2,119.
- Evidence submission has two plausible denominators. Use all sampled schools for the primary rate to match grant reporting, and label it explicitly. A separate conditional rate can use conducted schools. No evidence Yes occurs without conducted Yes.
- Enrollment = sum of class enrollment once per school-month. Class and subject filters select matching school responses for school KPIs. Grade-specific enrollment and attendance should use only the selected class fields when displaying grade measures. Combined Math and Science responses match either subject.
- Attendance = sum of session attendance. The source attendance rate uses total attendance / (2 × total enrollment), matching the supplied derived rates to four decimal places. This measures attendance against two potential subject sessions, including sessions not conducted. Use the same convention in aggregate and disclose it. Attendance is not a count of unique students.
- The inspection recomputed the PBL derived totals and rates with no mismatches at source precision. Do not average individual school percentages.
- Finance utilization = sum of cumulative utilized units / sum of approved budget units for one grant and month. Do not sum repeated budgets across months or assume currency. Monthly utilization uses monthly utilized units separately.
- Grant evidence submission rate uses schools with evidence / sampled schools. Grant attendance rate follows the two-session denominator. Source report text and statuses remain attributed to the source.
- Risk thresholds apply to percentages. Missing or invalid denominators yield unavailable metrics. Month comparisons use percentage points for rate differences.

## Proposed schema

District has many Blocks and Schools. School has many MonthlySchoolResponses, unique by school and month, with class-level enrollment and subject-session attendance stored in child records. Preserve source filename, row number and import batch. Keep raw categorical values alongside normalized values where needed.

Grant has many GrantMonths, unique by grant and month. Each GrantMonth has one performance record and many finance lines and evidence assets. Finance lines are unique by grant-month and budget line. Evidence IDs are unique. Store source milestone text and optionally parse milestone records with provenance. ImportBatch records file hashes, counts, errors and timestamps.

Use transactions and indexes on month, school geography and grant-month keys. Grant coverage is a district association. The source contains no direct school-grant identifier, so any inferred coverage must be labeled.
