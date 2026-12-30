import snapshot from "../data/seed.json";
import { evidenceItem } from "./evidence";

// An explicit database URL selects PostgreSQL. A hosted demo can run without one.
export const useSeed = process.env.DATA_MODE === "seed" ||
  (process.env.DATA_MODE !== "postgres" && !process.env.DATABASE_URL);
export const seedRows = snapshot.rows;
export const seedBlocks = snapshot.blocks;
export const seedDistricts = [...new Set(seedRows.map(r => r.school.districtId))].sort().map(id => ({id}));
export const seedGrants = [...snapshot.grants].sort((a,b) => a.name.localeCompare(b.name));
export function seedMonths(id:string) {
  return snapshot.periods.filter(p => p.grantId === id).map(p => ({month:p.month})).sort((a,b) => a.month.localeCompare(b.month));
}
export function seedGrantDetail(id:string, month:string) {
  const period = snapshot.periods.find(p => p.grantId === id && p.month === month);
  const grant = snapshot.grants.find(g => g.id === id);
  return period && grant ? {...period,grant} : null;
}
export function seedEvidence(grantId?:string,month?:string) {
  return snapshot.periods.filter(p => (!grantId || p.grantId === grantId) && (!month || p.month === month))
    .flatMap(p => {
      const grant = snapshot.grants.find(g => g.id === p.grantId);
      return grant ? p.evidence.map(e => evidenceItem({...e,grantMonth:{month:p.month,grant}})) : [];
    }).sort((a,b) => a.id.localeCompare(b.id));
}
export function seedAsset(id:string) {
  return snapshot.periods.flatMap(p => p.evidence).find(e => e.id === id);
}
export function seedStatus() {
  return {batches:[],schools:new Set(seedRows.map(r => r.schoolId)).size,responses:seedRows.length,
    grants:snapshot.grants.length,assets:snapshot.periods.reduce((n,p) => n+p.evidence.length,0),readOnly:true};
}
