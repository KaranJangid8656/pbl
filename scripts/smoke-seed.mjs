import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const port = 3108;
const server = spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","--port",String(port)],{
  env:{...process.env,DATA_MODE:"seed"},stdio:["ignore","pipe","pipe"]
});
let logs = "";
server.stdout.on("data",b => { logs += b; });
server.stderr.on("data",b => { logs += b; });
const base = `http://127.0.0.1:${port}`;
async function get(path) {
  const response = await fetch(base+path,{signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,200,path);
  return response;
}
try {
  let ready = false;
  for (let i=0;i<60;i++) {
    try { await fetch(base,{signal:AbortSignal.timeout(1000)}); ready = true; break; }
    catch { await new Promise(r => setTimeout(r,500)); }
  }
  assert.ok(ready,logs);
  const program = await (await get("/api/program?month=2025-09")).json();
  assert.equal(program.metrics.schools,2300);
  const grants = await (await get("/api/grants")).json();
  assert.equal(grants.length,3);
  const detail = await (await get(`/api/grants/${grants[0].id}?month=2025-09`)).json();
  assert.ok(detail.report.includes("Financial utilization"));
  const evidence = await (await get("/api/evidence")).json();
  assert.equal(evidence.length,9);
  const image = await get("/api/evidence/MEDIA_AA_01");
  assert.equal(image.headers.get("content-type"),"image/png");
  assert.ok((await image.arrayBuffer()).byteLength > 0);
  console.log("Production seed smoke test passed: program, grants, evidence and image.");
} catch (error) {
  console.error(logs);
  throw error;
} finally {
  server.kill();
}
