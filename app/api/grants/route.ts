import { listGrants } from "@/lib/grants";
import { connection } from "next/server";
export async function GET() {
  await connection();
  try { return Response.json(await listGrants()); }
  catch { return Response.json({error:"Grant data unavailable"},{status:503}); }
}
