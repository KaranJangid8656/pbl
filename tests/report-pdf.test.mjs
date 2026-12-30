import test from "node:test";
import assert from "node:assert/strict";
import { createReportPdf } from "../lib/report-pdf.ts";
test("grant report exports a paginated PDF", () => {
  const pdf = createReportPdf("Grant overview\nLearning Support Grant AA\n\n"+("Outcomes\n"+"Verified source information. ".repeat(300)),"Learning Support Grant AA","2025-09");
  const bytes = Buffer.from(pdf.output("arraybuffer"));
  assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
  assert.ok(pdf.getNumberOfPages() > 1);
});
