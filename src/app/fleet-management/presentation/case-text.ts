const titles: Record<string, { es: string; en: string }> = {
  "Investigate temperature outside configured range": {
    es: "Investigar temperatura fuera del rango configurado",
    en: "Investigate temperature outside configured range",
  },
  "Inspect low vehicle battery": {
    es: "Revisar batería del vehículo con voltaje bajo",
    en: "Inspect low vehicle battery",
  },
  "Review overspeed incident": {
    es: "Revisar incidente por exceso de velocidad",
    en: "Review overspeed incident",
  },
  "Review harsh vehicle movement": {
    es: "Revisar movimiento brusco del vehículo",
    en: "Review harsh vehicle movement",
  },
};

const actionLabels: Record<string, { es: string; en: string }> = {
  ASSIGN: { es: "ASIGNACIÓN", en: "ASSIGNMENT" },
  CONTACT_DRIVER: { es: "CONTACTO CON EL CONDUCTOR", en: "DRIVER CONTACT" },
  DRIVER_RESPONDED: { es: "RESPUESTA DEL CONDUCTOR", en: "DRIVER RESPONSE" },
  DRIVER_NO_RESPONSE: { es: "CONDUCTOR SIN RESPUESTA", en: "DRIVER DID NOT RESPOND" },
  ESCALATE: { es: "ESCALAMIENTO", en: "ESCALATION" },
  REQUEST_ASSISTANCE: { es: "SOLICITUD DE ASISTENCIA", en: "ASSISTANCE REQUEST" },
  RECORD_SOLUTION: { es: "SOLUCIÓN REGISTRADA", en: "RECORDED SOLUTION" },
  RESOLVE: { es: "RESOLUCIÓN", en: "RESOLUTION" },
  CLOSE: { es: "CIERRE", en: "CLOSURE" },
};

const risks: Record<string, { es: string; en: string }> = {
  TEMPERATURE_OUT_OF_RANGE: {
    es: "temperatura fuera del rango configurado",
    en: "temperature outside the configured range",
  },
  LOW_BATTERY: { es: "batería baja", en: "low battery" },
  OVERSPEED: { es: "exceso de velocidad", en: "overspeed" },
  HARSH_MOVEMENT: { es: "movimiento brusco", en: "harsh movement" },
};

export function caseLanguage(): "es" | "en" {
  return document.documentElement.lang === "en" ? "en" : "es";
}

export function formatCaseTitle(value: string, language = caseLanguage()): string {
  return titles[value]?.[language] ?? value;
}

export function formatCaseNotes(value: string, language = caseLanguage()): string {
  let formatted = value.replace(
    /Generated automatically from telemetry:/g,
    language === "es"
      ? "Generado automáticamente por telemetría:"
      : "Generated automatically from telemetry:",
  );

  for (const [code, labels] of Object.entries(risks)) {
    formatted = formatted.replaceAll(code, labels[language]);
  }

  for (const [action, labels] of Object.entries(actionLabels)) {
    formatted = formatted.replace(
      new RegExp(`(^|\\n)${action}:\\s*`, "g"),
      `$1${labels[language]}: `,
    );
  }

  return formatted;
}
