import test from "node:test";
import assert from "node:assert/strict";
import { createReportPdf } from "../lib/report-pdf.ts";
test("grant report exports a paginated PDF", () => {
  const pdf = createReportPdf("Grant overview\nLearning Support Grant AA\n\n"+("Outcomes\n"+"Verified source information. ".repeat(300)),"Learning Support Grant AA","2025-09");
  const bytes = Buffer.from(pdf.output("arraybuffer"));
  assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
  assert.ok(pdf.getNumberOfPages() > 1);
});

test("selected evidence links are embedded in the PDF", () => {
  const url = "http://localhost:3000/api/evidence/MEDIA_AA_01";
  const pdf = createReportPdf("Supporting evidence\nSynthetic assessment asset", "Grant AA", "2025-08", "Grant report", [{label:"MEDIA_AA_01",url}]);
  const output = pdf.output();
  assert.ok(output.includes("/URI"));
  assert.ok(output.includes(url));
});
