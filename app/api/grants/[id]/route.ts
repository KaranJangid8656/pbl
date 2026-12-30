import { z } from "zod";
import { grantDetail, grantReport } from "@/lib/grants";
export async function GET(request: Request, context: {params:Promise<{id:string}>}) {
  const {id} = await context.params;
  const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).safeParse(new URL(request.url).searchParams.get("month"));
  if (!month.success || id.length > 200) return Response.json({error:"Invalid grant or month"},{status:400});
  try {
    const data = await grantDetail(id,month.data);
    return data ? Response.json({data,report:grantReport(data)}) : Response.json({error:"Grant period not found"},{status:404});
  } catch { return Response.json({error:"Grant data unavailable"},{status:503}); }
}
