import { z } from "zod";
export type Fact = { id: string; text: string };
const selectionSchema = z.object({order:z.array(z.string())});
export async function narrative(facts: Fact[]): Promise<{text:string; mode:"AI"|"Deterministic"}> {
  const fallback = {text:facts.map(f => f.text).join("\n"),mode:"Deterministic" as const};
  if (process.env.AI_ENABLED !== "true" || !process.env.GEMINI_API_KEY || !facts.length) return fallback;
  try {
    // The model may order verified statements. Only source-derived statements are rendered.
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{
      method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":process.env.GEMINI_API_KEY},
      signal:AbortSignal.timeout(12000),
      body:JSON.stringify({contents:[{parts:[{text:"Order these verified program facts for a leadership review. Return JSON with an order array containing each fact ID exactly once. Facts: "+JSON.stringify(facts)}]}],
        generationConfig:{responseMimeType:"application/json"}})
    });
    if (!res.ok) return fallback;
    const body = await res.json();
    const parsed = selectionSchema.safeParse(JSON.parse(body.candidates?.[0]?.content?.parts?.[0]?.text ?? ""));
    if (!parsed.success || parsed.data.order.length !== facts.length || new Set(parsed.data.order).size !== facts.length) return fallback;
    const lookup = new Map(facts.map(f => [f.id,f.text]));
    if (parsed.data.order.some(id => !lookup.has(id))) return fallback;
    return {text:parsed.data.order.map(id => lookup.get(id)).join("\n"),mode:"AI"};
  } catch { return fallback; }
}
