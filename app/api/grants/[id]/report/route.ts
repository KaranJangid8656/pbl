import { z } from "zod";
import { grantDetail, grantReport } from "@/lib/grants";
import { narrative } from "@/lib/ai";
export async function POST(request: Request, context: {params:Promise<{id:string}>}) {
  const {id} = await context.params;
  const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).safeParse(new URL(request.url).searchParams.get("month"));
  if (!month.success || id.length > 200) return Response.json({error:"Invalid selection"},{status:400});
  let selectedIds: string[]|undefined;
  if (request.body) {
    const body = await request.json().catch(() => null);
    const parsed = z.object({evidenceIds:z.array(z.string().min(1).max(200)).max(100)}).safeParse(body);
    if (!parsed.success) return Response.json({error:"Invalid evidence selection"},{status:400});
    selectedIds = parsed.data.evidenceIds;
  }
  try {
    const g = await grantDetail(id,month.data);
    if (!g) return Response.json({error:"Not found"},{status:404});
    if (selectedIds && (new Set(selectedIds).size !== selectedIds.length ||
      selectedIds.some(id => !g.evidence.some(e => e.id === id))))
      return Response.json({error:"Evidence must belong to the selected grant and month"},{status:400});
    const report = grantReport(g,selectedIds);
    const result = await narrative(report.split("\n\n").map((text,i) => ({id:String(i),text})));
    return Response.json({report:result.mode === "AI" ? report+"\n\nAI-arranged source summary\n"+result.text : report,mode:result.mode});
  } catch { return Response.json({error:"Report unavailable"},{status:503}); }
}
