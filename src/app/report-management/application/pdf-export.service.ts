import { Injectable, inject } from "@angular/core";
import { TranslateService } from "@ngx-translate/core";
import { LanguageStore } from "../../shared/application/language.store";
import { VehicleReport } from "../domain/model/vehicle-report.entity";
@Injectable({ providedIn: "root" })
export class PdfExportService {
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageStore);
  async download(report: VehicleReport): Promise<void> {
    const response = await fetch("/assets/fleetproof-logo.png");
    if (!response.ok) throw new Error("Unable to load report branding");
    const logo = new Uint8Array(await response.arrayBuffer());
    const { createReportPdf } = await import("./report-pdf");
    const doc = await createReportPdf(
      report,
      (key) => this.translate.instant(key),
      (value) => this.language.date(value),
      logo,
    );
    doc.save(
      "FleetProof-" +
        report.plate +
        "-v" +
        report.version +
        "-" +
        this.language.current() +
        ".pdf",
    );
  }
}
