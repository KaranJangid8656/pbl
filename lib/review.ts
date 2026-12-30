import { programData } from "./program";
import { narrative, type Fact } from "./ai";
import { classifyRisk, type Filters } from "./analytics";
const fmt = (n:number|null) => n === null ? "unavailable" : n.toFixed(1)+"%";
export function suggestedActions(p: Awaited<ReturnType<typeof programData>>) {
  const due = new Date(Date.UTC(Number(p.filters.month.slice(0,4)),Number(p.filters.month.slice(5,7)),15)).toISOString().slice(0,10);
  const indicators = [
    {title:"Review PBL participation",metric:"Participation",value:p.metrics.participationRate,owner:"Program coordinator",area:p.filters.district ?? "Selected scope"},
    {title:"Follow up on evidence",metric:"Evidence submission",value:p.metrics.evidenceRate,owner:"M&E lead",area:p.filters.district ?? "Selected scope"},
    {title:"Review session attendance",metric:"Attendance",value:p.metrics.attendanceRate,owner:"Academic lead",area:p.filters.district ?? "Selected scope"}
  ];
  const areas = [...p.blockPerformance].filter(b => b.attendanceRate !== null).sort((a,b) => (a.attendanceRate ?? 101)-(b.attendanceRate ?? 101)).slice(0,2);
  return [...indicators,...areas.map(b => ({title:"Review block attendance",metric:"Attendance",value:b.attendanceRate,owner:"Block coordinator",area:b.name}))]
    .map(a => ({...a,description:`Review ${a.metric.toLowerCase()} of ${fmt(a.value)} with the responsible team.`,
      priority:classifyRisk(a.value),due,status:"Proposed"}));
}
export async function programReview(filters: Filters) {
  const p = await programData(filters), m = p.metrics;
  const priority = [...p.districtPerformance].sort((a,b) => (a.attendanceRate ?? Infinity)-(b.attendanceRate ?? Infinity)).slice(0,3);
  const blocks = [...p.blockPerformance].sort((a,b) => (a.attendanceRate ?? Infinity)-(b.attendanceRate ?? Infinity)).slice(0,3);
  const facts: Fact[] = [
    {id:"progress",text:`${filters.month}: ${m.participating} of ${m.schools} schools conducted PBL (${fmt(m.participationRate)}).`},
    {id:"evidence",text:`Evidence was submitted by ${m.evidence} schools (${fmt(m.evidenceRate)} of sampled schools).`},
    {id:"attendance",text:`Session attendance was ${m.attendance} against ${m.enrollment} enrolled students, with a two-session rate of ${fmt(m.attendanceRate)}.`},
    {id:"change",text:p.comparison.participation.change === null ? "Previous-month participation is unavailable." : `Participation changed by ${p.comparison.participation.change.toFixed(1)} percentage points from the previous month.`},
    ...priority.map((g,i) => ({id:"district"+i,text:`${g.name}: attendance ${fmt(g.attendanceRate)} (${classifyRisk(g.attendanceRate)}). Discuss follow-up on session attendance.`})),
    ...blocks.map((g,i) => ({id:"block"+i,text:`${g.name}: attendance ${fmt(g.attendanceRate)} (${classifyRisk(g.attendanceRate)}).`}))
  ];
  return {...await narrative(facts),facts,priority,blocks,metrics:m,actions:suggestedActions(p),
    discussion:["Which schools need support to conduct PBL?","What evidence remains to be submitted?","Which low-attendance areas should receive follow-up?"]};
}
