import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Papa from "papaparse";

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.join(app,"data");
const grantDir = path.join(root,"evidence");
const files = [
  ...["July","August","September"].map(m => path.join(root,"source/pbl",`PBL_School_Response_Data_${m}_2025.csv`)),
  ...["01_Grant_Profile_and_Finance.csv","02_Grant_Performance_and_Report_Material.csv","03_Evidence_and_Media_Index.csv"].map(f => path.join(root,"source/grants",f))
];
function readRows(file) {
  const result = Papa.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""),{header:true,skipEmptyLines:"greedy"});
  if (result.errors.length || !result.data.length) throw new Error(`Invalid source: ${file}`);
  return result.data.map((data,i) => ({data,sourceFile:path.basename(file),sourceRow:i+2}));
}
const sources = files.map(readRows);
const rows = sources.slice(0,3).flat().map(({data:r}) => ({
  schoolId:r["What is your school's synthetic school code?"], month:r["Reporting Month"],
  conducted:r["Was the PBL project conducted in your school this month?"] === "Yes",
  evidence:r["Was evidence submitted for the completed PBL project?"] === "Yes",
  classes:r["In which class/classes did you conduct the PBL project?"], subject:r["Which subject do you teach?"],
  school:{name:r["What is the name of your school?"],districtId:r["What is the name of your district?"],blockId:r["Block Details"]},
  grades:[6,7,8].map(grade => ({grade,enrollment:Number(r[`Total number of students enrolled in Class ${grade}, including all sections`]),
    science:Number(r[`Average student attendance during the Class ${grade} PBL Science session. If you did not teach Science in Class ${grade}, enter 0.`]),
    math:Number(r[`Average student attendance during the Class ${grade} PBL Math session. If you did not teach Math in Class ${grade}, enter 0.`])}))
}));
const grants = [...new Map(sources[3].map(({data:r}) => [r.grant_id,{
  id:r.grant_id,donor:r.donor,name:r.grant_name,periodStart:r.period_start,periodEnd:r.period_end,
  coverage:r.covered_districts.split(";").map(d => ({grantId:r.grant_id,districtId:d.trim()}))
}])).values()];
const periods = sources[4].map(({data:r,sourceFile,sourceRow}) => {
  const grantMonthId = JSON.stringify([r.grant_id,r.reporting_month]);
  const finances = sources[3].filter(x => x.data.grant_id === r.grant_id && x.data.reporting_month === r.reporting_month)
    .map(({data:f,sourceFile,sourceRow}) => ({grantMonthId,line:f.budget_line,approved:Number(f.approved_budget_units),
      monthly:Number(f.monthly_utilized_units),cumulative:Number(f.cumulative_utilized_units),sourceRate:Number(f.cumulative_utilization_rate),
      note:f.finance_note,sourceFile,sourceRow}));
  const evidence = sources[5].filter(x => x.data.grant_id === r.grant_id && x.data.reporting_month === r.reporting_month)
    .map(({data:e,sourceFile,sourceRow}) => ({id:e.record_id,grantMonthId,data:e,sourceFile,sourceRow}));
  return {id:grantMonthId,grantId:r.grant_id,month:r.reporting_month,finances,evidence,
    performance:{grantMonthId,data:r,sourceFile,sourceRow}};
});
const blocks = [...new Map(rows.map(r => [r.school.blockId,{id:r.school.blockId,districtId:r.school.districtId}])).values()];
const output = path.join(app,"data");
fs.mkdirSync(path.join(output,"evidence","images"),{recursive:true});
for (const {data:r} of sources[5]) {
  if (!/^images\/[a-zA-Z0-9_-]+\.png$/.test(r.relative_path)) throw new Error("Invalid image path");
  if (!fs.existsSync(path.join(grantDir,r.relative_path))) throw new Error(`Missing image: ${r.relative_path}`);
}
fs.writeFileSync(path.join(output,"seed.json"),JSON.stringify({rows,grants,periods,blocks}));
console.log(`Bundled ${rows.length} school-months, ${periods.length} grant-months and ${sources[5].length} images.`);
