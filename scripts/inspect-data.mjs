import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pbl = path.join(root, "02_Primary_PBL_Data/csv_exports");
const grant = path.join(root, "03_Grant_Reporting_Evidence");
const files = [
  ...["July", "August", "September"].map(m => path.join(pbl, `PBL_School_Response_Data_${m}_2025.csv`)),
  ...["01_Grant_Profile_and_Finance.csv", "02_Grant_Performance_and_Report_Material.csv", "03_Evidence_and_Media_Index.csv"].map(f => path.join(grant, "csv", f))
];
function parseCsv(source) {
  const rows = []; let row = [], field = "", quoted = false;
  const s = source.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (quoted && s[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (c === "," && !quoted) { row.push(field); field = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (quoted) throw new Error("Unterminated quoted field");
  if (field || row.length) { row.push(field); rows.push(row); }
  const headers = rows.shift();
  if (new Set(headers).size !== headers.length) throw new Error("Duplicate headers");
  for (const r of rows) if (r.length !== headers.length) throw new Error("Invalid row width");
  return { headers, rows, records: rows.map(r => Object.fromEntries(headers.map((h,i) => [h,r[i]]))) };
}
const datasets = files.map(f => ({ file: path.basename(f), ...parseCsv(fs.readFileSync(f, "utf8")) }));
const report = datasets.map(({file,headers,rows,records}) => ({
  file, rows: rows.length, exactDuplicateRows: rows.length - new Set(rows.map(r => JSON.stringify(r))).size,
  sample: records[0],
  columns: headers.map(h => {
    const vals = records.map(r => r[h]).filter(v => v.trim() !== "");
    const unique = [...new Set(vals)];
    const numeric = vals.length > 0 && vals.every(v => Number.isFinite(Number(v)));
    return { name: h, inferred: numeric ? (vals.every(v => Number.isInteger(Number(v))) ? "integer" : "number") : vals.length && vals.every(v => /^\d{4}-\d\d-\d\d/.test(v)) ? "date/text" : "text",
      missing: rows.length - vals.length, distinct: unique.length,
      examples: unique.slice(0, 4), ...(numeric ? { min: Math.min(...vals.map(Number)), max: Math.max(...vals.map(Number)) } : {}) };
  })
}));
const p = datasets.slice(0,3).flatMap(d => d.records);
const g = datasets[3].records, perf = datasets[4].records, media = datasets[5].records;
const code = "What is your school's synthetic school code?";
const month = "Reporting Month";
const countDup = (rows, key) => rows.length - new Set(rows.map(key)).size;
const grantMonths = new Set(perf.map(r => r.grant_id + "|" + r.reporting_month));
const checks = {
  pblEvidenceWithoutConducted: p.filter(r => r["Was evidence submitted for the completed PBL project?"] === "Yes" && r["Was the PBL project conducted in your school this month?"] !== "Yes").length,
  pblDerivedMismatches: p.filter(r => {
    const sum = [6,7,8].reduce((a, n) => a + Number(r[`Total number of students enrolled in Class ${n}, including all sections`]), 0);
    const attendance = [6,7,8].reduce((a,n) => a + ["Science","Math"].reduce((b,s) => b + Number(r[`Average student attendance during the Class ${n} PBL ${s} session. If you did not teach ${s} in Class ${n}, enter 0.`]),0),0);
    return sum !== Number(r["Derived: Total enrollment across Classes 6-8"]) || attendance !== Number(r["Derived: Total attendance across PBL Science and Math sessions"]) || Math.abs(attendance / (2 * sum) - Number(r["Derived: Overall PBL attendance rate"])) > 0.000051;
  }).length,
  grantReconciliation: perf.map(r => {
    const districts = new Set(r.covered_districts.split(";").map(s => s.trim()));
    const subset = p.filter(x => x[month] === r.reporting_month && districts.has(x["What is the name of your district?"]));
    return { grant: r.grant_id, month: r.reporting_month, districtMatchedSchools: subset.length, reportedSchools: Number(r.sampled_school_records),
      matchedEnrollment: subset.reduce((a,x) => a + Number(x["Derived: Total enrollment across Classes 6-8"]),0), reportedEnrollment: Number(r.total_enrollment) };
  }),
  pblDistinctSchools: new Set(p.map(r => r[code])).size,
  pblDuplicateSchoolMonths: countDup(p, r => r[code] + "|" + r[month]),
  financeDuplicateKeys: countDup(g, r => [r.grant_id,r.reporting_month,r.budget_line].join("|")),
  performanceDuplicateKeys: countDup(perf, r => r.grant_id + "|" + r.reporting_month),
  mediaDuplicateIds: countDup(media, r => r.record_id),
  mediaWithoutPerformance: media.filter(r => !grantMonths.has(r.grant_id + "|" + r.reporting_month)),
  financeWithoutPerformance: g.filter(r => !grantMonths.has(r.grant_id + "|" + r.reporting_month)).length,
  mediaPaths: media.map(r => {
    const target = path.resolve(grant, r.relative_path);
    const rel = path.relative(grant, target);
    const safe = !rel.startsWith("..") && !path.isAbsolute(rel);
    return { id: r.record_id, path: r.relative_path, safe, exists: safe && fs.existsSync(target) && fs.statSync(target).isFile() };
  }),
  monthly: datasets.slice(0,3).map(d => ({ file: d.file, schools: new Set(d.records.map(r => r[code])).size,
    conducted: d.records.filter(r => r["Was the PBL project conducted in your school this month?"] === "Yes").length,
    evidence: d.records.filter(r => r["Was evidence submitted for the completed PBL project?"] === "Yes").length }))
};
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../docs/data-profile.json");
fs.writeFileSync(out, JSON.stringify({ datasets: report, checks }, null, 2) + "\n");
console.log(JSON.stringify({ files: report.map(({file,rows,exactDuplicateRows}) => ({file,rows,exactDuplicateRows})), checks }, null, 2));
