import { db } from "@/lib/db";
import { useSeed, seedStatus } from "@/lib/seed";
import { connection } from "next/server";
export async function GET() {
  await connection();
  if (useSeed) return Response.json(seedStatus());
  try {
    const [batches,schools,responses,grants,assets] = await Promise.all([
      db.importBatch.findMany({orderBy:{createdAt:"desc"}}),db.school.count(),db.monthlyResponse.count(),
      db.grant.count(),db.evidenceAsset.count()
    ]);
    return Response.json({batches,schools,responses,grants,assets});
  } catch { return Response.json({error:"Database unavailable"},{status:503}); }
}
