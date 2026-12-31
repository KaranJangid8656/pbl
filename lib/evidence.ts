export type EvidenceItem = {
  id:string; grantId:string; grantName:string; month:string; title:string; description:string;
  category:string; type:string; district:string; fileName:string; usageNote:string; sourceFile:string; sourceRow:number;
  sourceDescription:string;
};
// Keep the indexed caption available while removing repetitive synthetic wording from the display caption.
export function displayEvidenceCaption(caption:string): string {
  if (caption.startsWith("Synthetic photo-style image showing ")) {
    const subject = caption.slice("Synthetic photo-style image showing ".length);
    return subject.charAt(0).toUpperCase()+subject.slice(1);
  }
  if (caption === "Synthetic clipping summary about improved project-based learning participation and evidence review practices.")
    return "The clipping summarizes reported improvements in project-based learning participation and evidence review practices.";
  if (caption === "Synthetic image representing students receiving recognition for completed PBL work.")
    return "A synthetic recognition graphic for completed project-based learning work.";
  return caption;
}
export function evidenceItem(asset: {
  id:string; data:unknown; sourceFile:string; sourceRow:number;
  grantMonth:{month:string; grant:{id:string;name:string}};
}): EvidenceItem {
  const d = asset.data as Record<string,unknown>;
  const value = (key:string) => typeof d[key] === "string" ? d[key] as string : "";
  const type = value("record_type");
  const sourceDescription = value("summary_or_caption");
  // Categories use the index title and type. Unknown records retain their source type.
  const category = type === "news_clipping" ? "News clipping" :
    value("title") === "Student project activity photo" ? "Project activity" :
    value("title") === "Student recognition image" ? "Student recognition" : type || "Uncategorized";
  return {id:asset.id,grantId:asset.grantMonth.grant.id,grantName:asset.grantMonth.grant.name,month:asset.grantMonth.month,
    title:value("title"),description:displayEvidenceCaption(sourceDescription),sourceDescription,category,type,district:value("district"),
    fileName:value("file_name"),usageNote:value("usage_note"),sourceFile:asset.sourceFile,sourceRow:asset.sourceRow};
}
