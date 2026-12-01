import type { jsPDF } from "jspdf";
import type { VehicleReport } from "../domain/model/vehicle-report.entity";

type Color = [number, number, number];
const navy: Color = [22, 50, 79];
const teal: Color = [8, 127, 140];
const muted: Color = [87, 108, 124];
const colors: Record<string, Color> = {
  high: [177, 44, 58], medium: [143, 99, 18], low: [33, 112, 77], unknown: muted,
};

/** Vector layout with explicit page boundaries; text remains searchable in the PDF. */
export async function createReportPdf(
  report: VehicleReport,
  t: (key: string) => string,
  date: (value: string) => string,
  logo: Uint8Array,
): Promise<jsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ format: "a4", unit: "mm" });
  doc.setProperties({ title: `${t("report.title")} ${report.plate}`, author: "FleetProof | BLIP", subject: t("report.subtitle") });
  let y = 46;
  const clean = (value: string): string => value.replace(/[\u0000-\u001f]/g, " ").replace(/[–—]/g, "-");
  const header = (): void => {
    doc.setFillColor(...navy); doc.rect(0, 0, 210, 4, "F");
    const img = doc.getImageProperties(logo);
    doc.addImage(logo, "PNG", 16, 12, 48, 48 * img.height / img.width);
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...navy);
    doc.text(clean(report.plate), 194, 17, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted);
    doc.text(`ID ${report.id} / v${report.version}`, 194, 23, { align: "right" });
    doc.setDrawColor(220, 230, 236); doc.line(16, 37, 194, 37);
  };
  const space = (height: number): void => {
    if (y + height > 269) { doc.addPage(); header(); y = 46; }
  };
  const text = (value: string, size = 10, color: Color = navy, indent = 0): void => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(size);
    const lines: string[] = doc.splitTextToSize(clean(value), 178 - indent);
    for (const line of lines) {
      space(6); doc.setFont("helvetica", "normal"); doc.setFontSize(size); doc.setTextColor(...color);
      doc.text(line, 16 + indent, y); y += 5;
    }
    y += 2;
  };
  const icon = (kind: "file" | "source" | "alert", x: number, top: number): void => {
    doc.setDrawColor(...teal); doc.setLineWidth(.4);
    if (kind === "alert") {
      doc.triangle(x, top + 5, x + 3, top, x + 6, top + 5, "S");
      doc.line(x + 3, top + 1.7, x + 3, top + 3.3); doc.circle(x + 3, top + 4.2, .18, "F");
    } else {
      doc.roundedRect(x, top, 5, 6, .7, .7, "S");
      doc.line(x + 1, top + 2, x + 4, top + 2); doc.line(x + 1, top + 3.5, x + 4, top + 3.5);
      if (kind === "source") doc.line(x + 1, top + 5, x + 3, top + 5);
    }
  };
  const section = (label: string, kind: "file" | "source" | "alert"): void => {
    space(22); y += 3;
    doc.setFillColor(237, 247, 248); doc.roundedRect(16, y - 6, 178, 12, 2, 2, "F");
    icon(kind, 20, y - 3); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...navy);
    doc.text(clean(label), 30, y + 1); y += 13;
  };
  header();
  doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.setTextColor(...navy);
  doc.text(t("report.pdfTitle"), 16, y); y += 10;
  text(`${t("vehicle.plate")}: ${report.plate}   |   ${t("common.date")}: ${date(report.createdAt)}`, 9, muted);
  section(t("report.pdfSummary"), "file");
  text(`${t("vehicle.risk")}: ${t("risk." + report.risk)}`, 13, colors[report.risk]);
  text(t(report.explanation));
  text(`${t("common.status")}: ${t(report.complete ? "report.complete" : "report.partial")}`);
  text(`${t("report.coverage")}: ${report.sources.filter(s => s.status === "available").length} / ${report.sources.length}`);
  text(`${t("report.findings")}: ${report.findings.length}`);
  section(t("report.coverage"), "source");
  if (!report.sources.length) text(t("report.emptyPlate"), 10, muted);
  for (const source of report.sources) {
    space(30);
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...teal);
    const name: string[] = doc.splitTextToSize(clean(source.name), 178);
    for (const line of name) { space(6); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...teal); doc.text(line, 16, y); y += 6; }
    text(`${t("report." + source.status)} / ${date(source.checkedAt)}`, 9, muted);
    text(source.status === "available" ? (source.evidence || t("report.pdfNoReference")) : t("report.sourceFailure"));
    y += 1;
  }
  section(t("report.findings"), "alert");
  if (!report.findings.length) text(t("report.noFindings"), 10, muted);
  for (const [i, finding] of report.findings.entries()) {
    space(20);
    text(`${i + 1}. ${t("risk." + finding.severity)} / ${finding.source}`, 10, colors[finding.severity]);
    text(t(finding.descriptionKey), 10, navy, 5);
  }
  section(t("report.pdfScope"), "file");
  text(t("report.notOfficial"), 9, muted);
  text(t("report.pdfSnapshot"), 9, muted);
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setDrawColor(220, 230, 236); doc.line(16, 279, 194, 279);
    doc.setTextColor(...muted); doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    doc.text(`BLIP / FleetProof / ${clean(report.plate)}`, 16, 285);
    doc.text(`${i} / ${pages}`, 194, 285, { align: "right" });
  }
  return doc;
}
