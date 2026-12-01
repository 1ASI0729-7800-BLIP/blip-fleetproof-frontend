import { formatCaseNotes, formatCaseTitle } from "./case-text";

describe("case text formatting", () => {
  it("formats automatic telemetry notes and workflow actions in Spanish", () => {
    expect(formatCaseNotes(
      "Generated automatically from telemetry: TEMPERATURE_OUT_OF_RANGE\nRESOLVE: listo",
      "es",
    )).toBe(
      "Generado automáticamente por telemetría: temperatura fuera del rango configurado\nRESOLUCIÓN: listo",
    );
  });

  it("keeps workflow notes readable in English", () => {
    expect(formatCaseNotes("LOW_BATTERY\nRECORD_SOLUTION: Battery replaced", "en"))
      .toBe("low battery\nRECORDED SOLUTION: Battery replaced");
  });

  it("formats technical incident titles", () => {
    expect(formatCaseTitle("Inspect low vehicle battery", "es"))
      .toBe("Revisar batería del vehículo con voltaje bajo");
  });
});
