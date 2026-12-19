export const QUICK_REPORTS = [
  {
    id: "crowded",
    label: "Affollato",
    description: "Treno molto affollato",
    tone: "orange",
    icon: "users",
  },
  {
    id: "delay",
    label: "Ritardo",
    description: "Ritardo segnalato a bordo",
    tone: "amber",
    icon: "clock",
  },
  {
    id: "cancelled",
    label: "Soppresso",
    description: "Treno soppresso",
    tone: "red",
    icon: "ban",
  },
  {
    id: "on_time",
    label: "In orario",
    description: "Treno in orario",
    tone: "mint",
    icon: "check",
  },
  {
    id: "seats",
    label: "Posti liberi",
    description: "Ci sono posti liberi",
    tone: "blue",
    icon: "seat",
  },
  {
    id: "platform_change",
    label: "Binario cambiato",
    description: "Il binario è cambiato",
    tone: "violet",
    icon: "map",
  },
];

export const QUICK_REPORT_BY_ID = Object.fromEntries(
  QUICK_REPORTS.map((report) => [report.id, report]),
);

export function getQuickReport(reportType) {
  return QUICK_REPORT_BY_ID[reportType] ?? null;
}

/** Conteggio dei quick report per tipo, con tutte le chiavi presenti. */
export function countReportsByType(reports = []) {
  const counts = Object.fromEntries(
    QUICK_REPORTS.map((report) => [report.id, 0]),
  );

  for (const report of reports) {
    if (Object.prototype.hasOwnProperty.call(counts, report.reportType)) {
      counts[report.reportType] += 1;
    }
  }

  return counts;
}
