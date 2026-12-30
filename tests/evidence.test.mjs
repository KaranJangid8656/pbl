import test from "node:test";
import assert from "node:assert/strict";
import { displayEvidenceCaption, evidenceItem } from "../lib/evidence.ts";

test("display captions retain the indexed meaning and original source", () => {
  const caption = "Synthetic photo-style image showing students presenting a handmade project to classmates.";
  const item = evidenceItem({id:"MEDIA_CC_01",data:{summary_or_caption:caption},sourceFile:"index.csv",sourceRow:4,
    grantMonth:{month:"2025-09",grant:{id:"GRANT_CC_2025",name:"Grant CC"}}});
  assert.equal(item.description,"Students presenting a handmade project to classmates.");
  assert.equal(item.sourceDescription,caption);
  assert.equal(displayEvidenceCaption("Unrecognized source caption."),"Unrecognized source caption.");
});
