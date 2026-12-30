import { listGrants } from "@/lib/grants";
export async function GET() {
  try { return Response.json(await listGrants()); }
  catch { return Response.json({error:"Grant data unavailable"},{status:503}); }
}
