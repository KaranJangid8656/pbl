"use client";
import { Fragment, useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid, ChartNoAxesCombined, Map, ShieldAlert, FileText, Sparkles, Database, Settings, ChevronRight, ChevronDown, School, Users, ClipboardCheck, GraduationCap, Activity, TrendingUp, CalendarDays, Copy, RefreshCw, Menu, Check, BarChart3, Download, SlidersHorizontal } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { sections, type Section } from "@/lib/sections";
import { classifyRisk } from "@/lib/analytics";
import type { programData } from "@/lib/program";
import type { listGrants, grantDetail } from "@/lib/grants";
import { evidenceItem } from "@/lib/evidence";
import { EvidenceCards, EvidenceGallery } from "@/components/evidence-gallery";

type Program = Awaited<ReturnType<typeof programData>>;
type Grants = Awaited<ReturnType<typeof listGrants>>;
type Grant = NonNullable<Awaited<ReturnType<typeof grantDetail>>>;
const icons = [LayoutGrid,ChartNoAxesCombined,Map,ShieldAlert,FileText,Sparkles,Database,Settings];
const fmt = (v:number|null|undefined) => v == null ? "—" : v.toFixed(1)+"%";
const num = (v:number) => v.toLocaleString("en-IN");
const monthLabel = (m:string) => new Date(m+"-01T12:00:00Z").toLocaleDateString("en",{month:"short",year:"numeric",timeZone:"UTC"});
function useResource<T>(url:string|null) {
  const [data,setData] = useState<T|null>(null), [error,setError] = useState(""), [loading,setLoading] = useState(false);
  const [version,setVersion] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) { setLoading(true); setError(""); } });
    fetch(url,{signal:controller.signal}).then(async r => {
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? "Request failed");
      setData(body as T);
    }).catch(e => { if (e.name !== "AbortError") setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  },[url,version]);
  return {data,error,loading,refresh:() => setVersion(v => v+1)};
}
function CopyButton({text}:{text:string}) {
  const [copied,setCopied] = useState(false);
  return <button className="button" disabled={!text} onClick={async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false),2000); }
    catch { setCopied(false); }
  }}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? "Copied" : "Copy"}</button>;
}
function Select({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:{value:string;label:string}[]}) {
  return <label className="select-field"><span>{label}</span><div className="select-wrap">
    <select value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={14}/>
  </div></label>;
}
function Panel({title,subtitle,children,action}:{title:string;subtitle?:string;children:ReactNode;action?:ReactNode}) {
  return <section className="panel"><div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function Badge({value}:{value:string}) {
  return <span className={"badge "+value.toLowerCase().replaceAll(" ","-")}>{value}</span>;
}
function LoadingLine({label}:{label:string}) {
  return <div className="page-loading-line" role="status" aria-live="polite">
    <span className="sr-only">{label}</span>
  </div>;
}
const tips = ["Review attendance in the lowest-performing districts.","Follow up on missing school evidence.","Check implementation progress with block teams."];
function PerformanceTable({data,blocks=false,onDistrict}:{data:Program;blocks?:boolean;onDistrict?:(d:string)=>void}) {
  const [sort,setSort] = useState("asc");
  const rows = [...(blocks ? data.blockPerformance : data.districtPerformance)].sort((a,b) =>
    (sort === "asc" ? 1 : -1)*((a.attendanceRate ?? 101)-(b.attendanceRate ?? 101)));
  return <Panel title={blocks ? "Block performance" : "District performance"} subtitle="Sorted by two-session attendance rate"
    action={<button className="button" onClick={() => setSort(sort === "asc" ? "desc" : "asc")}>Sort {sort === "asc" ? "↑" : "↓"}</button>}>
    <div className="table-wrap"><table><thead><tr><th>Area</th><th>Schools</th><th>Participation</th><th>Evidence</th><th>Attendance</th><th>Risk</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.name}><td>{onDistrict && !blocks ? <button className="text-link" onClick={() => onDistrict(r.name)}>{r.name} <ChevronRight size={13}/></button> : r.name}</td>
      <td>{num(r.schools)}</td><td>{fmt(r.participationRate)}</td><td>{fmt(r.evidenceRate)}</td><td>{fmt(r.attendanceRate)}</td><td><Badge value={r.risk}/></td></tr>)}</tbody></table>
      {!rows.length && <p className="empty">No matching areas.</p>}</div>
  </Panel>;
}
function Trend({data}:{data:Program}) {
  const chart = data.trends.map(t => ({...t,month:monthLabel(t.month)}));
  return <Panel title="Implementation trends" subtitle="Monthly rates across the selected scope">
    <div className="legend"><span><i style={{background:"var(--chart-one)"}}/>Participation</span><span><i style={{background:"var(--chart-two)"}}/>Evidence</span><span><i style={{background:"var(--chart-three)"}}/>Attendance</span></div>
    <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{top:12,right:12,left:-22,bottom:4}}>
      <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--line)"/><XAxis dataKey="month" tick={{fontSize:12,fill:"var(--muted)"}} axisLine={false} tickLine={false}/>
      <YAxis domain={[0,100]} tickFormatter={v => v+"%"} tick={{fontSize:11,fill:"var(--muted)"}} axisLine={false} tickLine={false}/>
      <Tooltip formatter={v => fmt(Number(v))} contentStyle={{background:"var(--surface)",border:"1px solid var(--line)",color:"var(--ink)",borderRadius:10}}/>
      <Area dataKey="participationRate" name="Participation" stroke="var(--chart-one)" fill="var(--chart-fill)" strokeWidth={2.5} type="monotone"/>
      <Area dataKey="evidenceRate" name="Evidence" stroke="var(--chart-two)" fill="var(--chart-two)" fillOpacity={0.12} strokeWidth={2} type="monotone"/>
      <Area dataKey="attendanceRate" name="Attendance" stroke="var(--chart-three)" fill="var(--chart-three)" fillOpacity={0.08} strokeWidth={2} type="monotone"/>
    </AreaChart></ResponsiveContainer></div>
  </Panel>;
}
function AreaComparison({data,blocks}:{data:Program;blocks:boolean}) {
  const rows = [...(blocks ? data.blockPerformance : data.districtPerformance)].sort((a,b) => (a.attendanceRate ?? 101)-(b.attendanceRate ?? 101)).slice(0,6);
  return <Panel title={blocks ? "Block comparison" : "District comparison"} subtitle="Lowest attendance rates in the current scope">
    <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} layout="vertical" margin={{left:10,right:20,top:8}}>
      <CartesianGrid horizontal={false} stroke="var(--line)"/><XAxis type="number" domain={[0,100]} tickFormatter={v => v+"%"} tick={{fontSize:11,fill:"var(--muted)"}}/>
      <YAxis type="category" dataKey="name" width={blocks ? 135 : 90} tick={{fontSize:11,fill:"var(--muted)"}}/><Tooltip formatter={v => fmt(Number(v))} contentStyle={{background:"var(--surface)",border:"1px solid var(--line)",color:"var(--ink)",borderRadius:10}}/>
      <Bar dataKey="attendanceRate" name="Attendance" fill="var(--chart-one)" radius={[0,4,4,0]}/>
    </BarChart></ResponsiveContainer></div>
  </Panel>;
}
function AreaParticipation({data,blocks=false,onSelect}:{data:Program;blocks?:boolean;onSelect:(name:string,district:string)=>void}) {
  const [page,setPage] = useState(0);
  const rows = [...(blocks ? data.blockPerformance : data.districtPerformance)]
    .sort((a,b) => a.name.localeCompare(b.name,undefined,{numeric:true}));
  const pageSize = 6, pages = Math.max(1,Math.ceil(rows.length/pageSize));
  const current = Math.min(page,pages-1);
  return <Panel title={blocks ? "Block participation" : "District participation"}
    subtitle="Schools conducting PBL as a share of sampled schools">
    {!rows.length ? <p className="empty">No matching areas.</p> : <>
      <div className="area-pie-grid">{rows.slice(current*pageSize,(current+1)*pageSize).map(r => {
        const rate = r.participationRate;
        return <article className="area-pie-card" key={r.name}>
          <div className="area-pie-head"><div><h3>{r.name}</h3>{blocks && <small>{r.district}</small>}</div>
            <div className="area-risk"><small>Attendance risk</small><Badge value={r.risk}/></div></div>
          <div className="area-pie-content">
            <div className="area-pie-visual" aria-label={`${r.name} participation chart`}>
              {rate === null ? <span className="body-copy">No participation data</span> :
                <PieChart width={180} height={160}>
                  <Pie data={[{name:"Participating",value:rate},{name:"Not participating",value:100-rate}]}
                    dataKey="value" nameKey="name" cx={90} cy={80} outerRadius={68}
                    startAngle={90} endAngle={-270} isAnimationActive={false}>
                    <Cell fill="#4568c4"/><Cell fill="#a99ae4"/>
                  </Pie>
                  <Tooltip formatter={value => fmt(Number(value))} contentStyle={{
                    background:"var(--surface)",border:"1px solid var(--line)",borderRadius:8,color:"var(--ink)",fontSize:12
                  }}/>
                </PieChart>}
            </div>
            <div className="area-pie-legend">
              <span><i/> Participating <b>{num(r.participating)}</b></span>
              <span><i/> Not participating <b>{num(r.schools-r.participating)}</b></span>
            </div>
          </div>
          <div className="area-pie-footer"><small>{num(r.schools)} sampled schools</small>
          <button className="area-pie-link" onClick={() => onSelect(r.name,r.district)}>
            {blocks ? "Filter to block" : "Explore district"} <ChevronRight size={14}/>
          </button></div>
        </article>;
      })}</div>
      <div className="area-pagination"><small>Showing {current*pageSize+1}–{Math.min((current+1)*pageSize,rows.length)} of {rows.length}</small>
        <div><button className="button" disabled={current === 0} onClick={() => setPage(current-1)}>Previous</button>
          <button className="button" disabled={current >= pages-1} onClick={() => setPage(current+1)}>Next</button></div></div>
    </>}
  </Panel>;
}
function ProgramView({section,month,setMonth,filters,setFilters}:{section:Section;month:string;setMonth:(m:string)=>void;filters:{district:string;block:string;grade:string;subject:string};setFilters:(f:{district:string;block:string;grade:string;subject:string})=>void}) {
  const params = new URLSearchParams({month});
  Object.entries(filters).forEach(([k,v]) => { if (v) params.set(k,v); });
  const {data,error,loading,refresh} = useResource<Program>("/api/program?"+params);
  const [review,setReview] = useState<{text:string;mode:string;discussion:string[];actions:{title:string;description:string;owner:string;due:string;priority:string;status:string;area:string;metric:string}[]}|null>(null);
  const [busy,setBusy] = useState(false), [reviewError,setReviewError] = useState("");
  const [reviewKey,setReviewKey] = useState("");
  const [pdfError,setPdfError] = useState("");
  const key = params.toString();
  const reviewText = review && reviewKey === key ? [
    "Program summary\n"+review.text,
    "Leadership discussion\n"+review.discussion.map(d => "• "+d).join("\n"),
    "Suggested follow-up\nProposals for review. No actions have been assigned.\n"+
      review.actions.map(a => `${a.title} · ${a.area}\n${a.description}\n${a.owner} · Suggested due ${a.due} · ${a.metric} · ${a.priority}`).join("\n\n")
  ].join("\n\n") : "";
  const downloadReview = async () => {
    setPdfError("");
    try {
      const {createReportPdf} = await import("@/lib/report-pdf");
      createReportPdf(reviewText,"Monthly program review",month,"Program review").save(`program_review_${month}.pdf`);
    } catch { setPdfError("PDF download failed. Please try again."); }
  };
  const generate = async () => {
    setBusy(true); setReviewError("");
    try {
      const r = await fetch("/api/review?"+key,{method:"POST"}); const body = await r.json();
      if (!r.ok) throw new Error(body.error); setReview(body); setReviewKey(key);
    } catch(e) { setReviewError(String(e)); } finally { setBusy(false); }
  };
  const options = (values:string[],all:string) => [{value:"",label:all},...values.map(value => ({value,label:value}))];
  const change = (k:keyof typeof filters,v:string) => setFilters({...filters,[k]:v,...(k === "district" ? {block:""} : {})});
  const m = data?.metrics;
  const cards = m ? [
    {label:"Total schools",value:num(m.schools),icon:School},
    {label:"Participating schools",value:num(m.participating),icon:Users},
    {label:"Participation",value:fmt(m.participationRate),icon:TrendingUp,delta:data.comparison.participation.change},
    {label:"Evidence submitted",value:fmt(m.evidenceRate),icon:ClipboardCheck,delta:data.comparison.evidence.change},
    {label:"Total enrollment",value:num(m.enrollment),icon:GraduationCap},
    {label:"Session attendance",value:num(m.attendance),icon:Activity},
    {label:"Attendance rate",value:fmt(m.attendanceRate),icon:BarChart3,delta:data.comparison.attendance.change}
  ] : [];
  const trendAndPriority = data && <div className="two-col overview-charts"><Trend data={data}/><Panel title="Priority areas" subtitle="Districts with lowest attendance">
    <div className="priority-list">{[...data.districtPerformance].sort((a,b) => (a.attendanceRate ?? 101)-(b.attendanceRate ?? 101)).slice(0,5).map(r =>
      <div className="priority-row" key={r.name}><div><b>{r.name}</b><small>{r.schools} schools</small></div><div><Badge value={r.risk}/><b>{fmt(r.attendanceRate)}</b></div></div>)}</div>
  </Panel></div>;
  return <div className={section === "overview" ? "overview-page" : undefined}>
    <div className="intro"><div className="eyebrow">PROGRAM MONITORING</div><h1>{sections.find(s => s.id === section)?.label}</h1>
      <p>{section === "overview" ? "A monthly view of school implementation, evidence and attendance." : "Explore implementation performance across the selected reporting scope."}</p></div>
    <div className="filters">
      <div className="filter-heading"><span><SlidersHorizontal size={15}/> Filter scope</span>
        <button className="reset" onClick={() => setFilters({district:"",block:"",grade:"",subject:""})}>Reset filters</button></div>
      <div className="filter-fields">
      <Select label="Reporting month" value={month} onChange={setMonth} options={(data?.periods ?? ["2025-07","2025-08","2025-09"]).map(value => ({value,label:monthLabel(value)}))}/>
      <Select label="District" value={filters.district} onChange={v => change("district",v)} options={options(data?.districts ?? [],"All districts")}/>
      <Select label="Block" value={filters.block} onChange={v => change("block",v)} options={options((data?.blocks ?? []).filter(b => !filters.district || b.districtId === filters.district).map(b => b.id),"All blocks")}/>
      <Select label="Grade" value={filters.grade} onChange={v => change("grade",v)} options={options(["6","7","8"],"All grades")}/>
      <Select label="Subject" value={filters.subject} onChange={v => change("subject",v)} options={options(["Math","Science","Math and Science","Not applicable"],"All subjects")}/>
      </div>
    </div>
    {error && <div className="alert">{error} <button onClick={refresh}>Retry</button></div>}
    {!data && !error && <LoadingLine label="Loading program insights"/>}
    {data && m && <>
      {loading && <LoadingLine label="Updating selection"/>}
      {(section === "overview" || section === "program") && <>
        <div className="section-heading"><div><h2>Implementation snapshot</h2><p>Key measures for the selected scope</p></div><span className="scope-tag"><span/> {monthLabel(month)}</span></div>
        <div className="kpis program-kpis">{cards.slice(0,4).map(c => <div className="kpi" key={c.label}><div className="kpi-label">{c.label}<c.icon size={17}/></div>
          <strong>{c.value}</strong><small>{"delta" in c && c.delta != null ? <><span className={c.delta >= 0 ? "positive" : "negative"}>{c.delta >= 0 ? "+" : ""}{c.delta.toFixed(1)} pp</span> vs prior month</> : "Selected period"}</small>
          {c.label === "Participation" && <small>Previous {fmt(data.comparison.participation.previous)}</small>}
          {c.label === "Evidence submitted" && <small>Previous {fmt(data.comparison.evidence.previous)}</small>}
          {c.label === "Attendance rate" && <small>Previous {fmt(data.comparison.attendance.previous)}</small>}</div>)}</div>
        {section === "overview" && trendAndPriority}
        <div className="volume-strip">{cards.slice(4).map(c => <div className="volume-item" key={c.label}>
          <span className="volume-icon"><c.icon size={19}/></span><div><small>{c.label}</small><strong>{c.value}</strong>
          {c.label === "Attendance rate" && <small>Previous {fmt(data.comparison.attendance.previous)} · {data.comparison.attendance.change == null ? "No comparison" : (data.comparison.attendance.change >= 0 ? "+" : "")+data.comparison.attendance.change.toFixed(1)+" pp"}</small>}</div>
        </div>)}</div>
        {section === "program" && trendAndPriority}
        {section === "program" && <div className="two-col"><AreaComparison data={data} blocks={false}/><AreaComparison data={data} blocks/></div>}
      </>}
      {section === "geography" && <><div className="two-col"><AreaComparison data={data} blocks={false}/><AreaComparison data={data} blocks/></div>
        <AreaParticipation key={key+"district"} data={data} onSelect={name => change("district",name)}/>
        <AreaParticipation key={key+"block"} data={data} blocks onSelect={(name,district) => setFilters({...filters,district,block:name})}/>
        <PerformanceTable data={data} onDistrict={d => change("district",d)}/>{filters.district && <PerformanceTable data={data} blocks/>}</>}
      {section === "risks" && <><Panel title="Risk classification" subtitle="Classification uses attendance rates. Each indicator can be reviewed independently.">
        <div className="risk-legend">{[["On Track","≥ 75%"],["Behind","60–<75%"],["At Risk","35–<60%"],["Critical","<35%"]].map(([s,t]) => <div key={s}><Badge value={s}/> {t}</div>)}</div></Panel>
        <Panel title="Indicators requiring attention" subtitle="Thresholds are applied to the selected period.">
          <div className="priority-list">{[["Participation",m.participationRate],["Evidence submission",m.evidenceRate],["Attendance",m.attendanceRate]].map(([label,v]) =>
            <div className="priority-row" key={String(label)}><div><b>{label}</b><small>{tips[label === "Participation" ? 2 : label === "Attendance" ? 0 : 1]}</small></div><div><b>{fmt(v as number|null)}</b><Badge value={classifyRisk(v as number|null)}/></div></div>)}</div>
        </Panel><PerformanceTable data={data}/><PerformanceTable data={data} blocks/></>}
      {section === "insights" && <Panel title="Monthly program review" subtitle="Grounded in the current filters and verified metrics."
        action={<button className="primary" onClick={generate} disabled={busy}><Sparkles size={16}/>{busy ? "Generating…" : "Generate review"}</button>}>
        {(reviewError || pdfError) && <p className="alert">{reviewError || pdfError}</p>}
        {review && reviewKey === key ? <div className="report"><div className="report-tools"><Badge value={review.mode}/>
          <div className="report-actions"><CopyButton text={reviewText}/><button className="button" onClick={downloadReview}><Download size={15}/> Download PDF</button></div></div>
          <p className="pre">{review.text}</p><h3>Leadership discussion</h3><ul>{review.discussion.map(d => <li key={d}>{d}</li>)}</ul>
          <h3>Suggested follow-up</h3><p className="body-copy">Proposals for review. No actions have been assigned.</p>
          {review.actions.map((a,i) => <div className="priority-row" key={i}><div><b>{a.title} · {a.area}</b><small>{a.description}</small>
            <small>{a.owner} · Suggested due {a.due} · {a.metric}</small></div><Badge value={a.priority}/></div>)}</div> :
          <p className="empty">Generate a review to see progress, changes and priority areas.</p>}
      </Panel>}
      {section === "overview" && <PerformanceTable data={data}/>}
    </>}
  </div>;
}
function GrantView() {
  const list = useResource<Grants>("/api/grants");
  const [selected,setSelected] = useState(""), [period,setPeriod] = useState("2025-09");
  const grantId = selected || list.data?.[0]?.id || "";
  const resource = useResource<{data:Grant;report:string}>(grantId ? `/api/grants/${encodeURIComponent(grantId)}?month=${period}` : null);
  const [generated,setGenerated] = useState<{key:string;text:string;mode:string}|null>(null);
  const [exclusions,setExclusions] = useState<{key:string;ids:string[]}>({key:"",ids:[]});
  const [busy,setBusy] = useState(false), [error,setError] = useState("");
  const key = grantId+"|"+period;
  const g = resource.data?.data;
  const p = (g?.performance?.data ?? {}) as Record<string,unknown>;
  const assets = g && g.grantId === grantId && g.month === period ?
    g.evidence.map(e => evidenceItem({...e,grantMonth:{month:g.month,grant:g.grant}})) : [];
  const selectedIds = assets.filter(e => exclusions.key !== key || !exclusions.ids.includes(e.id)).map(e => e.id);
  const reportKey = key+"|"+[...selectedIds].sort().join(",");
  const toggleEvidence = (id:string) => {
    const ids = exclusions.key === key ? exclusions.ids : [];
    setExclusions({key,ids:ids.includes(id) ? ids.filter(x => x !== id) : [...ids,id]});
  };
  const generate = async () => {
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/grants/${encodeURIComponent(grantId)}/report?month=${period}`,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({evidenceIds:selectedIds})
      });
      const b = await r.json(); if (!r.ok) throw new Error(b.error);
      setGenerated({key:reportKey,text:b.report,mode:b.mode});
    } catch(e) { setError(String(e)); } finally { setBusy(false); }
  };
  const evidenceText = assets.filter(e => selectedIds.includes(e.id)).map(e =>
    `[${e.id}] ${e.title} — ${e.description} (Source: ${e.sourceFile}, row ${e.sourceRow}; ${e.month})`).join("\n");
  const baseReport = generated?.key === reportKey ? generated.text : resource.data?.report ?? "";
  const report = baseReport.split("\n\n").map(section => section.startsWith("Supporting evidence") ?
    "Supporting evidence · synthetic assessment assets\n"+(evidenceText || "No evidence selected.") : section).join("\n\n");
  const downloadPdf = async () => {
    setError("");
    try {
      const {createReportPdf} = await import("@/lib/report-pdf");
      createReportPdf(report,g?.grant.name ?? grantId,period,"Grant report",
        assets.filter(e => selectedIds.includes(e.id)).map(e => ({label:e.id+" · "+e.title,url:window.location.origin+"/api/evidence/"+encodeURIComponent(e.id)})))
        .save(`${grantId}_${period}_report.pdf`);
    } catch { setError("PDF download failed. Please try again."); }
  };
  return <>
    <div className="intro"><div className="eyebrow">GRANT OPERATIONS</div><h1>Grant Reporting</h1><p>Review grant performance, finance and linked evidence by reporting period.</p></div>
    <div className="filters"><Select label="Grant" value={grantId} onChange={setSelected} options={(list.data ?? []).map(x => ({value:x.id,label:x.name}))}/>
      <Select label="Reporting month" value={period} onChange={setPeriod} options={(list.data?.find(x => x.id === grantId)?.months ?? []).map(x => ({value:x.month,label:monthLabel(x.month)}))}/></div>
    {(list.error || resource.error) && <div className="alert">{list.error || resource.error}</div>}
    {!list.error && !resource.error && (!list.data || (grantId && (!g || g.grantId !== grantId || g.month !== period))) &&
      <LoadingLine label="Loading grant details"/>}
    {g && g.grantId === grantId && g.month === period && <>
      <Panel title={g.grant.name} subtitle={g.grant.donor+" · "+g.grant.periodStart+" to "+g.grant.periodEnd} action={<Badge value={String(p.report_status ?? "Unavailable")}/>}>
        <div className="detail-grid"><div><small>Covered districts</small><b>{g.grant.coverage.map(c => c.districtId).join(", ")}</b></div>
          <div><small>Reporting period</small><b>{monthLabel(g.month)}</b></div></div>
      </Panel>
      <div className="two-col"><Panel title="Financial overview" subtitle="Cumulative utilization in source units">
        <div className="detail-grid"><div><small>Approved budget</small><b>{num(g.finance.approved)}</b></div><div><small>Utilized</small><b>{num(g.finance.cumulative)}</b></div>
          <div><small>Utilization</small><b>{fmt(g.finance.rate)}</b></div><div><small>Monthly utilized</small><b>{num(g.finance.monthly)}</b></div></div>
        <div className="table-wrap"><table><thead><tr><th>Budget line</th><th>Approved</th><th>Utilized</th></tr></thead><tbody>
          {g.finances.map(l => <tr key={l.line}><td>{l.line}</td><td>{l.approved}</td><td>{l.cumulative}</td></tr>)}</tbody></table></div>
      </Panel><Panel title="Performance & milestones" subtitle="Source-reported measures">
        <div className="detail-grid">{[["PBL completion","pbl_completion_rate"],["Evidence","evidence_submission_rate"],["Attendance","attendance_rate"]].map(([label,k]) =>
          <div key={k}><small>{label}</small><b>{fmt(Number(p[k])*100)}</b></div>)}</div>
        <p className="body-copy">{String(p.milestone_summary ?? "")}</p><p className="body-copy">Risk status · {String(p.risk_status ?? "Unavailable")}</p>
      </Panel></div>
      <Panel title="Grant report preview" subtitle="Computed finance and source-provided outcomes"
        action={<button className="primary" disabled={busy} onClick={generate}><Sparkles size={16}/>{busy ? "Generating…" : "Generate report"}</button>}>
        {error && <p className="alert">{error}</p>}<div className="report"><div className="report-tools"><Badge value={generated?.key === reportKey ? generated.mode : "Deterministic"}/>
          <div className="report-actions"><CopyButton text={report}/><button className="button" disabled={!report} onClick={downloadPdf}><Download size={15}/> Download PDF</button></div></div><p className="pre">{report}</p>
          <div className="report-evidence"><h3>Report evidence</h3><p className="body-copy">Choose synthetic assets indexed for this grant and month. Images provide context for review.</p>
            <EvidenceCards items={assets} selectedIds={selectedIds} onSelect={toggleEvidence}/></div></div>
      </Panel>
    </>}
    <EvidenceGallery grants={list.data ?? []}/>
  </>;
}
function DataView() {
  type Data = {schools:number;responses:number;grants:number;assets:number;readOnly?:boolean;batches:{id:string;source:string;createdAt:string;hash:string}[]};
  const {data,error,refresh} = useResource<Data>("/api/data");
  const [busy,setBusy] = useState(false), [message,setMessage] = useState("");
  const run = async () => {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/data/import",{method:"POST"}); const b = await r.json();
      if (!r.ok) throw new Error(b.error); setMessage("Source files imported successfully."); refresh();
    } catch(e) { setMessage(String(e)); } finally { setBusy(false); }
  };
  return <><div className="intro"><div className="eyebrow">SOURCE ADMINISTRATION</div><h1>Data Management</h1><p>Inspect imported records and refresh the six configured source files.</p></div>
    {error && <p className="alert">{error}</p>}
    {!data && !error && <LoadingLine label="Loading source records"/>}
    {data && <><div className="kpis">{[["Schools",data.schools],["School-months",data.responses],["Grants",data.grants],["Evidence assets",data.assets]].map(([l,v]) =>
      <div className="kpi" key={l}><div className="kpi-label">{l}</div><strong>{num(Number(v))}</strong><small>Database records</small></div>)}</div>
      <Panel title="Import history" subtitle="Source files are validated before a transactional import."
        action={!data.readOnly && <button className="primary" onClick={run} disabled={busy}><RefreshCw size={15}/>{busy ? "Importing…" : "Reimport sources"}</button>}>
        {data.readOnly && <p className="body-copy">Bundled synthetic assessment data. This deployment is read-only.</p>}
        {message && <p className="body-copy">{message}</p>}<div className="table-wrap"><table><thead><tr><th>Source</th><th>Imported</th><th>Fingerprint</th></tr></thead>
          <tbody>{data.batches.map(b => <tr key={b.id}><td>{b.source}</td><td>{new Date(b.createdAt).toLocaleString()}</td><td><code>{b.hash.slice(0,12)}</code></td></tr>)}</tbody></table></div>
      </Panel></>}
  </>;
}
function SettingsView() {
  const {data,error} = useResource<{aiEnabled:boolean;provider:string}>("/api/settings");
  return <><div className="intro"><div className="eyebrow">WORKSPACE CONFIGURATION</div><h1>Settings</h1><p>Runtime configuration and reporting conventions.</p></div>
    <Panel title="AI integration" subtitle="Configured through server environment variables">
      {error ? <p className="alert">{error}</p> : <div className="detail-grid"><div><small>Provider</small><b>{data?.provider ?? "Loading…"}</b></div>
        <div><small>Mode</small><b>{data ? data.aiEnabled ? "Enabled" : "Deterministic fallback" : "Loading…"}</b></div></div>}
      <p className="body-copy">Set AI_ENABLED and GEMINI_API_KEY on the server to enable verified fact ordering. Credentials remain server-side.</p>
    </Panel><Panel title="Reporting conventions"><p className="body-copy">Participation and evidence use sampled schools as the denominator. Attendance uses two potential subject sessions per enrolled student. Risk categories use 75%, 60% and 35% thresholds.</p></Panel></>;
}
export function Workspace({section}:{section:Section}) {
  const [month,setMonth] = useState("2025-09");
  const [filters,setFilters] = useState({district:"",block:"",grade:"",subject:""});
  const [menu,setMenu] = useState(false);
  const router = useRouter();
  const [pending,startNavigation] = useTransition();
  const [destination,setDestination] = useState("");
  const label = sections.find(s => s.id === section)?.label ?? "Overview";
  return <div className="shell">
    <aside className={menu ? "sidebar open" : "sidebar"}>
      <div className="brand"><div><b>Mantra4Change</b><small>Program Intelligence</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{sections.map((s,i) => {
        const Icon = icons[i];
        return <Fragment key={s.id}>{i === 6 && <div className="nav-label nav-secondary">ADMINISTRATION</div>}
          <Link href={s.id === "overview" ? "/" : "/"+s.id} className={section === s.id ? "nav-item active" : "nav-item"}
            onNavigate={event => {
              if (s.id === section) { setMenu(false); return; }
              event.preventDefault();
              setMenu(false); setDestination(s.label);
              startNavigation(() => router.push(s.id === "overview" ? "/" : "/"+s.id));
            }}><Icon size={19} strokeWidth={1.8}/>{s.label}
            </Link></Fragment>;
      })}</nav>
      <div className="sidebar-bottom"><div><b>Program workspace</b><small>Assessment environment</small></div></div>
    </aside>
    <div className="main"><header className="topbar"><button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Toggle navigation"><Menu size={20}/></button>
      <div className="crumb"><span>Workspace</span><ChevronRight size={14}/><b>{label}</b></div>
      <div className="header-right">{pending && <LoadingLine label={`Opening ${destination}`}/>}
        <span className="period"><CalendarDays size={15}/>{monthLabel(month)}</span><span className="avatar" title="Program workspace">PW</span></div>
    </header>
    <main className="content">
      {section === "grants" ? <GrantView/> : section === "data" ? <DataView/> : section === "settings" ? <SettingsView/> :
        <ProgramView section={section} month={month} setMonth={setMonth} filters={filters} setFilters={setFilters}/>}
    </main><footer>Mantra4Change Program Intelligence <span>·</span> Synthetic assessment data</footer></div>
  </div>;
}
