export const QUICK_REPORTS = [
  {
    id: "crowded",
    labelKey: "quickReports.crowded",
    tone: "orange",
    icon: "users",
  },
  {
    id: "delay",
    labelKey: "quickReports.delay",
    tone: "amber",
    icon: "clock",
  },
  {
    id: "cancelled",
    labelKey: "quickReports.cancelled",
    tone: "red",
    icon: "ban",
  },
  {
    id: "on_time",
    labelKey: "quickReports.on_time",
    tone: "mint",
    icon: "check",
  },
  {
    id: "seats",
    labelKey: "quickReports.seats",
    tone: "blue",
    icon: "seat",
  },
  {
    id: "platform_change",
    labelKey: "quickReports.platform_change",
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
