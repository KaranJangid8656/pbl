import { z } from "zod";
import { programReview } from "@/lib/review";
const schema = z.object({month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  district:z.string().max(200).optional(),block:z.string().max(200).optional(),
  grade:z.coerce.number().int().min(6).max(8).optional(),
  subject:z.enum(["Math","Science","Math and Science","Not applicable"]).optional()});
export async function POST(request: Request) {
  const parsed = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({error:"Invalid filters"},{status:400});
  try { return Response.json(await programReview(parsed.data)); }
  catch { return Response.json({error:"Review unavailable"},{status:503}); }
}
