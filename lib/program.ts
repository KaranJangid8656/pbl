import { db } from "./db";
import { filterRows, metrics, groupPerformance, compare, previousMonth, type Filters } from "./analytics";
import { useSeed, seedRows, seedBlocks, seedDistricts } from "./seed";

export async function programData(filters: Filters) {
  const months = useSeed ? [...new Set(seedRows.map(r => r.month))].sort().map(month => ({month})) :
    await db.monthlyResponse.findMany({select:{month:true},distinct:["month"],orderBy:{month:"asc"}});
  const periods = months.map(x => x.month);
  const rows = useSeed ? seedRows : await db.monthlyResponse.findMany({
    where:{month:{in:periods},school:{...(filters.district ? {districtId:filters.district} : {}),...(filters.block ? {blockId:filters.block} : {})}},
    select:{schoolId:true,month:true,conducted:true,evidence:true,subject:true,classes:true,
      school:{select:{districtId:true,blockId:true,name:true}},grades:{select:{grade:true,enrollment:true,science:true,math:true}}}
  });
  const select = (month: string) => filterRows(rows,{...filters,month});
  const current = select(filters.month);
  const values = metrics(current,filters);
  const prev = previousMonth(filters.month);
  const previous = periods.includes(prev) ? metrics(select(prev),filters) : null;
  const trends = periods.map(month => ({month,...metrics(select(month),filters)}));
  const [districts,blocks] = useSeed ? [seedDistricts,seedBlocks] : await Promise.all([
    db.district.findMany({orderBy:{id:"asc"}}),
    db.block.findMany({orderBy:{id:"asc"}})
  ]);
  return { filters, periods, districts:districts.map(d => d.id), blocks:blocks.map(b => ({id:b.id,districtId:b.districtId})),
    metrics:values, trends,
    comparison:{ participation:compare(values.participationRate,previous?.participationRate ?? null),
      evidence:compare(values.evidenceRate,previous?.evidenceRate ?? null),
      attendance:compare(values.attendanceRate,previous?.attendanceRate ?? null) },
    districtPerformance:groupPerformance(current,"district",filters),
    blockPerformance:groupPerformance(current,"block",filters) };
}
