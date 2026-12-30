import { db } from "./db";
import { utilization } from "./analytics";
import { evidenceItem } from "./evidence";
import { useSeed, seedGrants, seedGrantDetail, seedMonths } from "./seed";
export async function listGrants() {
  if (useSeed) return seedGrants.map(g => ({id:g.id,name:g.name,donor:g.donor,
    months:seedMonths(g.id)}));
  return db.grant.findMany({select:{id:true,name:true,donor:true,months:{select:{month:true},orderBy:{month:"asc"}}},orderBy:{name:"asc"}});
}
export async function grantDetail(id: string, month: string) {
  if (useSeed) {
    const record = seedGrantDetail(id,month);
    return record ? {...record,finance:utilization(record.finances)} : null;
  }
  const record = await db.grantMonth.findUnique({where:{grantId_month:{grantId:id,month}},
    include:{grant:{include:{coverage:true}},finances:true,performance:true,evidence:true}});
  if (!record) return null;
  return {...record,finance:utilization(record.finances)};
}
export type GrantDetail = NonNullable<Awaited<ReturnType<typeof grantDetail>>>;
export function grantReport(g: GrantDetail, selectedIds?: string[]) {
  const p = (g.performance?.data ?? {}) as Record<string,unknown>;
  const value = (key: string) => String(p[key] ?? "Unavailable");
  const evidence = g.evidence.filter(e => !selectedIds || selectedIds.includes(e.id))
    .map(e => evidenceItem({...e,grantMonth:{month:g.month,grant:g.grant}}));
  return [
    `Grant overview\n${g.grant.name} · ${g.grant.donor}`,
    `Reporting period\n${g.month}`,
    `Financial utilization · computed\n${g.finance.cumulative} of ${g.finance.approved} approved units utilized (${g.finance.rate?.toFixed(1) ?? "Unavailable"}%).`,
    `Program outcomes · source\n${value("schools_completed_pbl")} schools completed PBL; ${value("schools_with_evidence")} submitted evidence. Attendance: ${value("total_attendance")} session attendances.`,
    `Milestone progress · source\n${value("milestone_summary")}`,
    `Key risks · source\n${value("risk_status")}`,
    `Supporting evidence · synthetic assessment assets\n${evidence.length ? evidence.map(e => `[${e.id}] ${e.title} — ${e.description} (Source: ${e.sourceFile}, row ${e.sourceRow}; ${e.month})`).join("\n") : "No indexed evidence for this period."}`,
    `Areas requiring attention\nReview the source risk status and outstanding milestones with the program team.`,
    `Conclusion\nReporting status: ${value("report_status")}. Verify source evidence before external submission.`
  ].join("\n\n");
}
