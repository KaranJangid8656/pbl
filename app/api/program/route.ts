import { z } from "zod";
import { programData } from "@/lib/program";
const query = z.object({
  month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  district:z.string().trim().min(1).max(200).optional(),
  block:z.string().trim().min(1).max(200).optional(),
  grade:z.coerce.number().int().min(6).max(8).optional(),
  subject:z.enum(["Math","Science","Math and Science","Not applicable"]).optional()
});
export async function GET(request: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({error:"Invalid filters"},{status:400});
  try { return Response.json(await programData(parsed.data)); }
  catch { return Response.json({error:"Program data is unavailable. Check the database connection."},{status:503}); }
}
