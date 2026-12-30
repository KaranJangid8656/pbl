export const sections = [
  {id:"overview",label:"Overview"},
  {id:"program",label:"Program Intelligence"},
  {id:"geography",label:"District Performance"},
  {id:"risks",label:"Risk & Gap Analysis"},
  {id:"grants",label:"Grant Reporting"},
  {id:"insights",label:"AI Insights"},
  {id:"data",label:"Data Management"},
  {id:"settings",label:"Settings"}
] as const;
export type Section = typeof sections[number]["id"];
