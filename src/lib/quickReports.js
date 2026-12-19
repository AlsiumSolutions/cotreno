export const QUICK_REPORT_TYPES = [
  { id: "crowding", labelKey: "quickReportTypes.crowding" },
  { id: "punctuality", labelKey: "quickReportTypes.punctuality" },
  { id: "weather", labelKey: "quickReportTypes.weather" },
  { id: "services", labelKey: "quickReportTypes.services" },
  { id: "info", labelKey: "quickReportTypes.info" },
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

  // Puntualità
  {
    id: "on_time",
    type: "punctuality",
    labelKey: "quickReports.on_time",
    tone: "mint",
    icon: "check",
  },
  {
    id: "delay_5",
    type: "punctuality",
    labelKey: "quickReports.delay_5",
    tone: "amber",
    icon: "clock",
  },
  {
    id: "delay_10",
    type: "punctuality",
    labelKey: "quickReports.delay_10",
    tone: "amber",
    icon: "clock",
  },
  {
    id: "delay_20",
    type: "punctuality",
    labelKey: "quickReports.delay_20",
    tone: "orange",
    icon: "clock",
  },
  {
    id: "delay_30_plus",
    type: "punctuality",
    labelKey: "quickReports.delay_30_plus",
    tone: "red",
    icon: "clock",
  },
  {
    id: "cancelled",
    type: "punctuality",
    labelKey: "quickReports.cancelled",
    tone: "red",
    icon: "ban",
  },

  // Meteo
  {
    id: "sunny",
    type: "weather",
    labelKey: "quickReports.sunny",
    tone: "amber",
    icon: "sun",
  },
  {
    id: "rain",
    type: "weather",
    labelKey: "quickReports.rain",
    tone: "blue",
    icon: "rain",
  },
  {
    id: "snow",
    type: "weather",
    labelKey: "quickReports.snow",
    tone: "blue",
    icon: "snow",
  },
  {
    id: "fog",
    type: "weather",
    labelKey: "quickReports.fog",
    tone: "violet",
    icon: "fog",
  },
  {
    id: "wind",
    type: "weather",
    labelKey: "quickReports.wind",
    tone: "violet",
    icon: "wind",
  },
  {
    id: "hot",
    type: "weather",
    labelKey: "quickReports.hot",
    tone: "orange",
    icon: "sun",
  },
  {
    id: "cold",
    type: "weather",
    labelKey: "quickReports.cold",
    tone: "blue",
    icon: "thermometer",
  },

  // Servizi a bordo
  {
    id: "wifi_ok",
    type: "services",
    labelKey: "quickReports.wifi_ok",
    tone: "mint",
    icon: "wifi",
  },
  {
    id: "wifi_off",
    type: "services",
    labelKey: "quickReports.wifi_off",
    tone: "red",
    icon: "wifiOff",
  },
  {
    id: "power_ok",
    type: "services",
    labelKey: "quickReports.power_ok",
    tone: "mint",
    icon: "plug",
  },
  {
    id: "power_off",
    type: "services",
    labelKey: "quickReports.power_off",
    tone: "red",
    icon: "plug",
  },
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
    id: "bar_open",
    type: "services",
    labelKey: "quickReports.bar_open",
    tone: "mint",
    icon: "coffee",
  },
  {
    id: "bar_closed",
    type: "services",
    labelKey: "quickReports.bar_closed",
    tone: "red",
    icon: "coffee",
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

  // Informazioni
  {
    id: "announcements_ok",
    type: "info",
    labelKey: "quickReports.announcements_ok",
    tone: "mint",
    icon: "volume",
  },
  {
    id: "no_announcements",
    type: "info",
    labelKey: "quickReports.no_announcements",
    tone: "amber",
    icon: "volumeOff",
  },
  {
    id: "displays_ok",
    type: "info",
    labelKey: "quickReports.displays_ok",
    tone: "mint",
    icon: "monitor",
  },
  {
    id: "displays_off",
    type: "info",
    labelKey: "quickReports.displays_off",
    tone: "red",
    icon: "monitorOff",
  },
  {
    id: "platform_confirmed",
    type: "info",
    labelKey: "quickReports.platform_confirmed",
    tone: "mint",
    icon: "map",
  },
  {
    id: "platform_changed",
    type: "info",
    labelKey: "quickReports.platform_changed",
    tone: "orange",
    icon: "map",
  },
  {
    id: "staff_helpful",
    type: "info",
    labelKey: "quickReports.staff_helpful",
    tone: "blue",
    icon: "info",
  },
];

export const QUICK_REPORT_PAGE_SIZE = 6;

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
