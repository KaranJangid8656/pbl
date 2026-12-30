import { z } from "zod";
import { grantDetail, grantReport } from "@/lib/grants";
import { narrative } from "@/lib/ai";
export async function POST(request: Request, context: {params:Promise<{id:string}>}) {
  const {id} = await context.params;
  const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).safeParse(new URL(request.url).searchParams.get("month"));
  if (!month.success || id.length > 200) return Response.json({error:"Invalid selection"},{status:400});
  try {
    const g = await grantDetail(id,month.data);
    if (!g) return Response.json({error:"Not found"},{status:404});
    const report = grantReport(g);
    const result = await narrative(report.split("\n\n").map((text,i) => ({id:String(i),text})));
    return Response.json({report:result.mode === "AI" ? report+"\n\nAI-arranged source summary\n"+result.text : report,mode:result.mode});
  } catch { return Response.json({error:"Report unavailable"},{status:503}); }
}
