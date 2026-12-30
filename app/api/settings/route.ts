import { connection } from "next/server";
export async function GET() {
  await connection();
  return Response.json({aiEnabled:process.env.AI_ENABLED === "true" && Boolean(process.env.GEMINI_API_KEY),provider:"Gemini"});
}
