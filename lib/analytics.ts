export type RiskStatus = "On Track" | "Behind" | "At Risk" | "Critical" | "Unavailable";
export function classifyRisk(value: number | null): RiskStatus {
  if (value === null || !Number.isFinite(value) || value < 0 || value > 100) return "Unavailable";
  if (value >= 75) return "On Track";
  if (value >= 60) return "Behind";
  if (value >= 35) return "At Risk";
  return "Critical";
}
export function percent(n: number, d: number): number | null {
  return Number.isFinite(n) && Number.isFinite(d) && d > 0 ? 100 * n / d : null;
}
export type ResponseRow = {
  schoolId: string; month: string; conducted: boolean; evidence: boolean; subject: string; classes: string;
  school: { districtId: string; blockId: string; name: string };
  grades: { grade: number; enrollment: number; science: number; math: number }[];
};
export type Filters = { month: string; district?: string; block?: string; grade?: number; subject?: string };
export function filterRows(rows: ResponseRow[], f: Filters): ResponseRow[] {
  return rows.filter(r => r.month === f.month &&
    (!f.district || r.school.districtId === f.district) && (!f.block || r.school.blockId === f.block) &&
    (!f.grade || (r.classes !== "Not conducted" && new RegExp(`\\b${f.grade}\\b`).test(r.classes))) &&
    (!f.subject || r.subject === f.subject || (r.subject === "Math and Science" && (f.subject === "Math" || f.subject === "Science"))));
}
export function metrics(rows: ResponseRow[], f?: Pick<Filters,"grade"|"subject">) {
  // A school-month is the unit of analysis. Ignore repeated records for the same key.
  const unique = [...new Map(rows.map(r => [JSON.stringify([r.schoolId,r.month]),r])).values()];
  const participating = unique.filter(r => r.conducted).length;
  const evidence = unique.filter(r => r.evidence).length;
  let enrollment = 0, attendance = 0, capacity = 0;
  for (const r of unique) {
    for (const g of r.grades) {
      if (f?.grade && f.grade !== g.grade) continue;
      enrollment += g.enrollment;
      attendance += f?.subject === "Math" ? g.math : f?.subject === "Science" ? g.science : g.math + g.science;
      capacity += g.enrollment * (f?.subject === "Math" || f?.subject === "Science" ? 1 : 2);
    }
  }
  return { schools:unique.length, participating, evidence, enrollment, attendance,
    participationRate:percent(participating,unique.length), evidenceRate:percent(evidence,unique.length),
    attendanceRate:percent(attendance,capacity) };
}
export function compare(current: number | null, previous: number | null) {
  const change = current === null || previous === null ? null : current - previous;
  return { current, previous, change, direction:change === null ? "Unavailable" : change > 0 ? "Up" : change < 0 ? "Down" : "Unchanged" };
}
export function previousMonth(month: string) {
  const [y,m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y,m-2,1));
  return d.toISOString().slice(0,7);
}
export function groupPerformance(rows: ResponseRow[], level: "district"|"block", f?: Filters) {
  const groups = new Map<string,ResponseRow[]>();
  for (const row of rows) {
    const key = level === "district" ? row.school.districtId : row.school.blockId;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key,[row]);
  }
  return [...groups].map(([name,items]) => {
    const values = metrics(items,f);
    return { name, district:items[0].school.districtId, ...values, risk:classifyRisk(values.attendanceRate) };
  });
}
export function utilization(lines: { approved: number; cumulative: number; monthly: number }[]) {
  const totals = lines.reduce((a,l) => ({ approved:a.approved+l.approved, cumulative:a.cumulative+l.cumulative, monthly:a.monthly+l.monthly }),
    { approved:0, cumulative:0, monthly:0 });
  return { ...totals, rate:percent(totals.cumulative,totals.approved) };
}
