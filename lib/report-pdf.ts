import { jsPDF } from "jspdf";

export function createReportPdf(report: string, grantName: string, month: string, title = "Grant report",
  evidenceLinks: {label:string;url:string}[] = []) {
  const pdf = new jsPDF({unit:"mm",format:"a4"});
  const width = 210, height = 297, margin = 18, contentWidth = width - margin * 2;
  let y = 23;
  const header = () => {
    pdf.setFillColor(23,110,112);
    pdf.rect(0,0,width,4,"F");
    pdf.setFont("helvetica","bold");
    pdf.setFontSize(11);
    pdf.setTextColor(23,110,112);
    pdf.text("Mantra4Change | Program Intelligence",margin,13);
  };
  const nextPage = () => { pdf.addPage(); header(); y = 23; };
  header();
  pdf.setTextColor(23,45,59);
  pdf.setFontSize(20);
  pdf.text(title,margin,y);
  y += 9;
  pdf.setFont("helvetica","normal");
  pdf.setFontSize(10);
  pdf.setTextColor(80,99,110);
  const subtitle: string[] = pdf.splitTextToSize(grantName+" | "+month,contentWidth);
  for (const line of subtitle) { pdf.text(line,margin,y); y += 5; }
  y += 5;
  for (const section of report.split("\n\n")) {
    const [title,...body] = section.split("\n");
    if (y > height - 42) nextPage();
    pdf.setFont("helvetica","bold");
    pdf.setFontSize(12);
    pdf.setTextColor(23,110,112);
    const titles: string[] = pdf.splitTextToSize(title.replaceAll("·","-"),contentWidth);
    for (const line of titles) { if (y > height-20) nextPage(); pdf.text(line,margin,y); y += 6; }
    pdf.setFont("helvetica","normal");
    pdf.setFontSize(10);
    pdf.setTextColor(23,45,59);
    const lines: string[] = pdf.splitTextToSize(body.join(" ").replaceAll("·","|"),contentWidth);
    for (const line of lines) {
      if (y > height-20) { nextPage(); pdf.setFont("helvetica","normal"); pdf.setFontSize(10); pdf.setTextColor(23,45,59); }
      pdf.text(line,margin,y); y += 5;
    }
    y += 5;
  }
  if (evidenceLinks.length) {
    if (y > height-42) nextPage();
    pdf.setFont("helvetica","bold"); pdf.setFontSize(12); pdf.setTextColor(23,110,112);
    pdf.text("Synthetic evidence image links",margin,y); y += 7;
    pdf.setFont("helvetica","normal"); pdf.setFontSize(10);
    for (const link of evidenceLinks) {
      if (y > height-20) { nextPage(); pdf.setFont("helvetica","normal"); pdf.setFontSize(10); }
      const label = link.label.replaceAll("·","|").slice(0,100);
      pdf.textWithLink(label,margin,y,{url:link.url}); y += 6;
    }
  }
  const pages = pdf.getNumberOfPages();
  for (let page=1;page<=pages;page++) {
    pdf.setPage(page);
    pdf.setFont("helvetica","normal"); pdf.setFontSize(8); pdf.setTextColor(95,112,122);
    pdf.text("Synthetic assessment data",margin,height-10);
    pdf.text(`Page ${page} of ${pages}`,width-margin,height-10,{align:"right"});
  }
  return pdf;
}
