import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Papa from "papaparse";
import { classifyRisk, percent, metrics, filterRows, groupPerformance, compare, previousMonth, utilization } from "../lib/analytics.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = fs.readFileSync(path.join(root,"02_Primary_PBL_Data/csv_exports/PBL_School_Response_Data_July_2025.csv"),"utf8");
const records = Papa.parse(source,{header:true,skipEmptyLines:"greedy"}).data;
const rows = records.map(r => ({
  schoolId:r["What is your school's synthetic school code?"], month:r["Reporting Month"],
  conducted:r["Was the PBL project conducted in your school this month?"] === "Yes",
  evidence:r["Was evidence submitted for the completed PBL project?"] === "Yes",
  subject:r["Which subject do you teach?"], classes:r["In which class/classes did you conduct the PBL project?"],
  school:{districtId:r["What is the name of your district?"],blockId:r["Block Details"],name:r["What is the name of your school?"]},
  grades:[6,7,8].map(grade => ({ grade,
    enrollment:Number(r[`Total number of students enrolled in Class ${grade}, including all sections`]),
    science:Number(r[`Average student attendance during the Class ${grade} PBL Science session. If you did not teach Science in Class ${grade}, enter 0.`]),
    math:Number(r[`Average student attendance during the Class ${grade} PBL Math session. If you did not teach Math in Class ${grade}, enter 0.`])
  }))
}));
test("risk boundaries and unavailable values", () => {
  for (const [n,s] of [[75,"On Track"],[74.99,"Behind"],[60,"Behind"],[59.99,"At Risk"],[35,"At Risk"],[34.99,"Critical"],[null,"Unavailable"],[NaN,"Unavailable"]])
    assert.equal(classifyRisk(n),s);
  assert.equal(percent(1,0),null);
});
test("July metrics reconcile to independent source totals", () => {
  const m = metrics(rows);
  assert.equal(m.schools,new Set(records.map(r => r["What is your school's synthetic school code?"])).size);
  assert.equal(m.participating,records.filter(r => r["Was the PBL project conducted in your school this month?"] === "Yes").length);
  assert.equal(m.evidence,records.filter(r => r["Was evidence submitted for the completed PBL project?"] === "Yes").length);
  assert.equal(m.enrollment,records.reduce((a,r) => a + Number(r["Derived: Total enrollment across Classes 6-8"]),0));
  assert.equal(m.attendance,records.reduce((a,r) => a + Number(r["Derived: Total attendance across PBL Science and Math sessions"]),0));
  assert.equal(m.attendanceRate,100*m.attendance/(2*m.enrollment));
  assert.equal(metrics([...rows,rows[0]]).schools,m.schools);
});
test("filters and geography aggregation", () => {
  const f = {month:"2025-07",district:rows[0].school.districtId};
  const filtered = filterRows(rows,f);
  assert.ok(filtered.every(r => r.school.districtId === f.district));
  const groups = groupPerformance(filtered,"block");
  assert.equal(groups.reduce((a,g) => a+g.schools,0),filtered.length);
  assert.ok(filterRows(rows,{...f,grade:6,subject:"Math"}).every(r => r.classes.includes("6")));
});
test("comparison and utilization", () => {
  assert.equal(previousMonth("2025-01"),"2024-12");
  assert.equal(compare(75,60).change,15);
  assert.equal(compare(75,null).direction,"Unavailable");
  assert.deepEqual(utilization([{approved:100,cumulative:40,monthly:10},{approved:100,cumulative:60,monthly:20}]),
    {approved:200,cumulative:100,monthly:30,rate:50});
});
