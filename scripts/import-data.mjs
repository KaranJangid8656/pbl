import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import Papa from "papaparse";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pblDir = path.join(root, "02_Primary_PBL_Data/csv_exports");
const grantDir = path.join(root, "03_Grant_Reporting_Evidence");
const files = [
  ...["July","August","September"].map(m => path.join(pblDir, `PBL_School_Response_Data_${m}_2025.csv`)),
  ...["01_Grant_Profile_and_Finance.csv","02_Grant_Performance_and_Report_Material.csv","03_Evidence_and_Media_Index.csv"].map(f => path.join(grantDir,"csv",f))
];
const text = z.string().trim().min(1);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const number = z.string().trim().min(1).transform(Number).pipe(z.number().finite().nonnegative());
const integer = number.pipe(z.number().int());
const yesNo = z.enum(["Yes","No"]).transform(x => x === "Yes");
const gradeKey = (n,s) => `Average student attendance during the Class ${n} PBL ${s} session. If you did not teach ${s} in Class ${n}, enter 0.`;
const enrollKey = n => `Total number of students enrolled in Class ${n}, including all sections`;
const pblSchema = z.object({
  "Reporting Month": month, Timestamp: text,
  "What is the name of your school?": text, "What is your school's synthetic school code?": text,
  "What is the name of your district?": text, "Block Details": text,
  "Was the PBL project conducted in your school this month?": yesNo,
  "Was evidence submitted for the completed PBL project?": yesNo,
  "In which class/classes did you conduct the PBL project?": text, "Which subject do you teach?": text,
  ...Object.fromEntries([6,7,8].flatMap(n => [[enrollKey(n),integer],[gradeKey(n,"Science"),integer],[gradeKey(n,"Math"),integer]]))
});
const financeSchema = z.object({ grant_id:text, donor:text, grant_name:text, period_start:text, period_end:text,
  covered_districts:text, reporting_month:month, budget_line:text, approved_budget_units:integer,
  monthly_utilized_units:integer, cumulative_utilized_units:integer, cumulative_utilization_rate:number, finance_note:text });
const performanceSchema = z.object({ grant_id:text, reporting_month:month, sampled_school_records:integer,
  schools_completed_pbl:integer, pbl_completion_rate:number, schools_with_evidence:integer,
  evidence_submission_rate:number, total_enrollment:integer, total_attendance:integer, attendance_rate:number,
  milestone_summary:text, draft_report_text:text, risk_status:text });
const evidenceSchema = z.object({ record_id:text, grant_id:text, reporting_month:month, relative_path:text,
  file_name:text, title:text, summary_or_caption:text, usage_note:text });
const schemas = [pblSchema,pblSchema,pblSchema,financeSchema,performanceSchema,evidenceSchema];
const sources = files.map((f,i) => {
  const bytes = fs.readFileSync(f);
  const parsed = Papa.parse(bytes.toString("utf8").replace(/^\uFEFF/,""), { header:true, skipEmptyLines:"greedy" });
  if (parsed.errors.length) throw new Error(`${path.basename(f)}: ${JSON.stringify(parsed.errors)}`);
  const rows = parsed.data.map((raw,j) => {
    const result = schemas[i].safeParse(raw);
    if (!result.success) throw new Error(`${path.basename(f)} row ${j+2}: ${result.error.message}`);
    return { ...result.data, raw, row:j+2 };
  });
  if (!rows.length) throw new Error(`Empty source: ${f}`);
  return { file:path.basename(f), hash:crypto.createHash("sha256").update(bytes).digest("hex"), rows };
});
function unique(rows, key, label) {
  const seen = new Set();
  for (const r of rows) {
    const k = key(r);
    if (seen.has(k)) throw new Error(`Duplicate ${label}: ${k}`);
    seen.add(k);
  }
}
const schoolRows = sources.slice(0,3).flatMap(s => s.rows.map(r => ({...r, source:s.file, hash:s.hash})));
const schoolCode = r => r["What is your school's synthetic school code?"];
const monthKey = (g,m) => JSON.stringify([g,m]);
unique(schoolRows,r => monthKey(schoolCode(r),r["Reporting Month"]),"school-month");
unique(sources[3].rows,r => JSON.stringify([r.grant_id,r.reporting_month,r.budget_line]),"finance line");
unique(sources[4].rows,r => monthKey(r.grant_id,r.reporting_month),"grant-month");
unique(sources[5].rows,r => r.record_id,"evidence ID");
const performanceKeys = new Set(sources[4].rows.map(r => monthKey(r.grant_id,r.reporting_month)));
for (const r of [...sources[3].rows,...sources[5].rows])
  if (!performanceKeys.has(monthKey(r.grant_id,r.reporting_month))) throw new Error("Unmatched grant-month");
for (const r of sources[5].rows) {
  const target = path.resolve(grantDir,r.relative_path);
  const rel = path.relative(grantDir,target);
  if (rel.startsWith("..") || path.isAbsolute(rel) || !fs.existsSync(target) || !fs.statSync(target).isFile())
    throw new Error(`Invalid evidence path for ${r.record_id}`);
}
console.log(JSON.stringify(sources.map(s => ({ file:s.file, rows:s.rows.length, hash:s.hash })),null,2));
if (process.argv.includes("--validate-only")) process.exit(0);
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL before importing");
const db = new PrismaClient();
const id = (g,m) => monthKey(g,m);
try {
  await db.$transaction(async tx => {
    const batches = new Map();
    for (const s of sources) {
      const batch = await tx.importBatch.upsert({ where:{ source_hash:{source:s.file,hash:s.hash} },
        create:{id:crypto.randomUUID(),source:s.file,hash:s.hash,summary:{rows:s.rows.length,errors:0}},
        update:{} });
      batches.set(s.file,batch.id);
    }
    const districts = [...new Set(schoolRows.map(r => r["What is the name of your district?"]))];
    await tx.district.createMany({data:districts.map(id => ({id})),skipDuplicates:true});
    const blocks = new Map(), schools = new Map();
    for (const r of schoolRows) {
      const districtId = r["What is the name of your district?"], blockId = r["Block Details"];
      const existingBlock = blocks.get(blockId);
      if (existingBlock && existingBlock.districtId !== districtId) throw new Error("Block district conflict");
      blocks.set(blockId,{id:blockId,districtId});
      const school = { id:schoolCode(r), name:r["What is the name of your school?"], districtId, blockId };
      const old = schools.get(school.id);
      if (old && JSON.stringify(old) !== JSON.stringify(school)) throw new Error("School identity conflict");
      schools.set(school.id,school);
    }
    await tx.block.createMany({data:[...blocks.values()],skipDuplicates:true});
    await tx.school.createMany({data:[...schools.values()],skipDuplicates:true});
    await tx.monthlyResponse.deleteMany({where:{sourceFile:{in:sources.slice(0,3).map(s => s.file)}}});
    // Insert in batches to stay below database parameter limits.
    for (let i=0;i<schoolRows.length;i+=500) {
      const chunk = schoolRows.slice(i,i+500);
      await tx.monthlyResponse.createMany({data:chunk.map(r => ({
        id:monthKey(schoolCode(r),r["Reporting Month"]), schoolId:schoolCode(r), month:r["Reporting Month"],
        timestamp:r.Timestamp, conducted:r["Was the PBL project conducted in your school this month?"],
        evidence:r["Was evidence submitted for the completed PBL project?"],
        classes:r["In which class/classes did you conduct the PBL project?"],subject:r["Which subject do you teach?"],
        sourceFile:r.source,sourceRow:r.row,importId:batches.get(r.source),raw:r.raw
      }))});
      await tx.gradeResponse.createMany({data:chunk.flatMap(r => [6,7,8].map(n => ({
        responseId:monthKey(schoolCode(r),r["Reporting Month"]),grade:n,enrollment:r[enrollKey(n)],
        science:r[gradeKey(n,"Science")],math:r[gradeKey(n,"Math")]
      })))});
    }
    const grants = new Map(sources[3].rows.map(r => [r.grant_id,r]));
    for (const r of grants.values()) {
      const data = {donor:r.donor,name:r.grant_name,periodStart:r.period_start,periodEnd:r.period_end};
      await tx.grant.upsert({where:{id:r.grant_id},create:{id:r.grant_id,...data},update:data});
      await tx.grantCoverage.deleteMany({where:{grantId:r.grant_id}});
      await tx.grantCoverage.createMany({data:r.covered_districts.split(";").map(s => ({grantId:r.grant_id,districtId:s.trim()}))});
    }
    for (const r of sources[4].rows) {
      const grantMonthId = id(r.grant_id,r.reporting_month);
      await tx.grantMonth.upsert({where:{id:grantMonthId},create:{id:grantMonthId,grantId:r.grant_id,month:r.reporting_month},update:{}});
      await tx.grantPerformance.upsert({where:{grantMonthId},create:{grantMonthId,data:r.raw,sourceFile:sources[4].file,sourceRow:r.row},
        update:{data:r.raw,sourceFile:sources[4].file,sourceRow:r.row}});
    }
    for (const r of sources[4].rows) {
      const grantMonthId = id(r.grant_id,r.reporting_month);
      await tx.financeLine.deleteMany({where:{grantMonthId}});
      await tx.evidenceAsset.deleteMany({where:{grantMonthId}});
    }
    await tx.financeLine.createMany({data:sources[3].rows.map(r => ({
      grantMonthId:id(r.grant_id,r.reporting_month),line:r.budget_line,approved:r.approved_budget_units,
      monthly:r.monthly_utilized_units,cumulative:r.cumulative_utilized_units,sourceRate:r.cumulative_utilization_rate,
      note:r.finance_note,sourceFile:sources[3].file,sourceRow:r.row
    }))});
    await tx.evidenceAsset.createMany({data:sources[5].rows.map(r => ({
      id:r.record_id,grantMonthId:id(r.grant_id,r.reporting_month),data:r.raw,sourceFile:sources[5].file,sourceRow:r.row
    }))});
  },{timeout:120000,maxWait:10000});
  console.log("Import committed successfully.");
} finally { await db.$disconnect(); }
