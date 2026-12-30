import fs from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { resolveEvidencePath } from "@/lib/evidence-path";
import { useSeed, seedAsset } from "@/lib/seed";
export async function GET(_: Request, context: {params:Promise<{id:string}>}) {
  const {id} = await context.params;
  try {
    const asset = useSeed ? seedAsset(id) : await db.evidenceAsset.findUnique({where:{id}});
    if (!asset) return new Response("Not found",{status:404});
    const relative = (asset.data as Record<string,unknown>).relative_path;
    if (typeof relative !== "string" || path.isAbsolute(relative)) return new Response("Invalid path",{status:400});
    const file = await resolveEvidencePath(path.resolve(process.cwd(),"data/evidence"),relative);
    if (!file) return new Response("Evidence unavailable",{status:404});
    const bytes = await fs.readFile(file);
    return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"image/png","X-Content-Type-Options":"nosniff"}});
  } catch { return new Response("Evidence unavailable",{status:404}); }
}
