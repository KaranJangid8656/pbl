import { db } from "@/lib/db";
export async function GET() {
  try {
    const [batches,schools,responses,grants,assets] = await Promise.all([
      db.importBatch.findMany({orderBy:{createdAt:"desc"}}),db.school.count(),db.monthlyResponse.count(),
      db.grant.count(),db.evidenceAsset.count()
    ]);
    return Response.json({batches,schools,responses,grants,assets});
  } catch { return Response.json({error:"Database unavailable"},{status:503}); }
}
