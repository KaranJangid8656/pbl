import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveEvidencePath } from "../lib/evidence-path.ts";
import { narrative } from "../lib/ai.ts";
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../03_Grant_Reporting_Evidence");
test("evidence paths stay inside the image directory", async () => {
  assert.ok(await resolveEvidencePath(base,"images/student_project_activity_photo_01.png"));
  assert.equal(await resolveEvidencePath(base,"../00_START_HERE.pdf"),null);
  assert.equal(await resolveEvidencePath(base,"images/does-not-exist.png"),null);
  assert.equal(await resolveEvidencePath(base,path.join(base,"images/student_project_activity_photo_01.png")),null);
});
test("disabled AI returns verified facts", async () => {
  const previous = process.env.AI_ENABLED;
  process.env.AI_ENABLED = "false";
  try {
    assert.deepEqual(await narrative([{id:"one",text:"Verified fact."}]),{text:"Verified fact.",mode:"Deterministic"});
  } finally {
    if (previous === undefined) delete process.env.AI_ENABLED;
    else process.env.AI_ENABLED = previous;
  }
});
