import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { useSeed } from "@/lib/seed";
const run = promisify(execFile);
let importing = false;
export async function POST(request: Request) {
  if (useSeed) return Response.json({error:"The bundled assessment dataset is read-only."},{status:403});
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return Response.json({error:"Invalid origin"},{status:403});
  if (importing) return Response.json({error:"Import already running"},{status:409});
  importing = true;
  try {
    await run(process.execPath,["--env-file-if-exists=.env",path.resolve("scripts/import-data.mjs")],{cwd:process.cwd(),timeout:180000,maxBuffer:1024*1024});
    return Response.json({ok:true});
  } catch { return Response.json({error:"Import failed. Validate source files and check the database connection."},{status:500}); }
  finally { importing = false; }
}
