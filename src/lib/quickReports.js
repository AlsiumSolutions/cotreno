export const QUICK_REPORT_TYPES = [
  { id: "crowding", labelKey: "quickReportTypes.crowding" },
  { id: "punctuality", labelKey: "quickReportTypes.punctuality" },
  { id: "platform", labelKey: "quickReportTypes.platform" },
  { id: "announcements", labelKey: "quickReportTypes.announcements" },
  { id: "services", labelKey: "quickReportTypes.services" },
];

export const QUICK_REPORTS = [
  // Affollamento
  {
    id: "seats",
    type: "crowding",
    labelKey: "quickReports.seats",
    tone: "mint",
    icon: "seat",
  },
  {
    id: "good_ride",
    type: "crowding",
    labelKey: "quickReports.good_ride",
    tone: "blue",
    icon: "seat",
  },
  {
    id: "crowded",
    type: "crowding",
    labelKey: "quickReports.crowded",
    tone: "orange",
    icon: "users",
  },
  {
    id: "very_crowded",
    type: "crowding",
    labelKey: "quickReports.very_crowded",
    tone: "orange",
    icon: "users",
  },
  {
    id: "standing",
    type: "crowding",
    labelKey: "quickReports.standing",
    tone: "amber",
    icon: "users",
  },
  {
    id: "full_carriage",
    type: "crowding",
    labelKey: "quickReports.full_carriage",
    tone: "red",
    icon: "users",
  },

  // Puntualità: un unico ritardo generico
  {
    id: "on_time",
    type: "punctuality",
    labelKey: "quickReports.on_time",
    tone: "mint",
    icon: "check",
  },
  {
    id: "delay",
    type: "punctuality",
    labelKey: "quickReports.delay",
    tone: "amber",
    icon: "clock",
  },
  {
    id: "cancelled",
    type: "punctuality",
    labelKey: "quickReports.cancelled",
    tone: "red",
    icon: "ban",
  },

  // Binario
  {
    id: "platform_confirmed",
    type: "platform",
    labelKey: "quickReports.platform_confirmed",
    tone: "mint",
    icon: "map",
  },
  {
    id: "platform_changed",
    type: "platform",
    labelKey: "quickReports.platform_changed",
    tone: "orange",
    icon: "map",
  },

  // Annunci
  {
    id: "announcements_ok",
    type: "announcements",
    labelKey: "quickReports.announcements_ok",
    tone: "mint",
    icon: "volume",
  },
  {
    id: "no_announcements",
    type: "announcements",
    labelKey: "quickReports.no_announcements",
    tone: "amber",
    icon: "volumeOff",
  },

  // Servizi essenziali: bagni e clima
  {
    id: "toilet_ok",
    type: "services",
    labelKey: "quickReports.toilet_ok",
    tone: "mint",
    icon: "bath",
  },
  {
    id: "toilet_off",
    type: "services",
    labelKey: "quickReports.toilet_off",
    tone: "red",
    icon: "bath",
  },
  {
    id: "ac_ok",
    type: "services",
    labelKey: "quickReports.ac_ok",
    tone: "mint",
    icon: "snow",
  },
  {
    id: "ac_broken",
    type: "services",
    labelKey: "quickReports.ac_broken",
    tone: "red",
    icon: "thermometer",
  },
];

export const QUICK_REPORT_BY_ID = Object.fromEntries(
  QUICK_REPORTS.map((report) => [report.id, report]),
);

export const QUICK_REPORT_TYPE_BY_ID = Object.fromEntries(
  QUICK_REPORT_TYPES.map((type) => [type.id, type]),
);

export function getQuickReport(reportType) {
  return QUICK_REPORT_BY_ID[reportType] ?? null;
}

export function getQuickReportType(reportType) {
  const report = getQuickReport(reportType);
  return report ? (QUICK_REPORT_TYPE_BY_ID[report.type] ?? null) : null;
}

export function optionsForType(typeId) {
  return QUICK_REPORTS.filter((report) => report.type === typeId);
}

export function isReportActive(report) {
  return Boolean(report) && !report.removedAt;
}

export function hasUsedQuickReportType(reports, typeId, authorId = "me") {
  return reports.some(
    (report) =>
      report.authorId === authorId &&
      getQuickReportType(report.reportType)?.id === typeId,
  );
}

export function replaceActiveReportsOfType(
  reports,
  typeId,
  authorId,
  replacementId,
  removedAt,
) {
  return reports.map((report) => {
    if (report.authorId !== authorId || !isReportActive(report)) return report;
    if (getQuickReportType(report.reportType)?.id !== typeId) return report;
    return {
      ...report,
      removedAt,
      replacedBy: replacementId,
    };
  });
}

/** Conteggio delle azioni rapide attive, per opzione. */
export function countReportsByType(reports = []) {
  const counts = Object.fromEntries(
    QUICK_REPORTS.map((report) => [report.id, 0]),
  );

  for (const report of reports) {
    if (
      isReportActive(report) &&
      Object.prototype.hasOwnProperty.call(counts, report.reportType)
    ) {
      counts[report.reportType] += 1;
    }
  }

  return counts;
}

export function countReportsByOption(reports = []) {
  return countReportsByType(reports);
}
