import { z } from "zod";
import { db } from "@/lib/db";
import { evidenceItem } from "@/lib/evidence";
export async function GET(request: Request) {
  const query = z.object({grantId:z.string().min(1).max(200).optional(),
    month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional()})
    .safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return Response.json({error:"Invalid evidence filters"},{status:400});
  try {
    const assets = await db.evidenceAsset.findMany({where:{grantMonth:{
      ...(query.data.grantId ? {grantId:query.data.grantId} : {}),
      ...(query.data.month ? {month:query.data.month} : {})
    }},include:{grantMonth:{include:{grant:true}}},orderBy:{id:"asc"}});
    return Response.json(assets.map(evidenceItem));
  } catch { return Response.json({error:"Evidence index unavailable"},{status:503}); }
}
