import { useTranslation } from "react-i18next";
import { formatFullDate, timeAgo } from "../lib/format";
import { getRecentReportsForUser } from "../lib/profile";
import {
  getQuickReport,
  getQuickReportType,
  isReportActive,
} from "../lib/quickReports";
import QuickReportIcon from "./QuickReportIcon";

export default function ReportHistory({ state, userId, limit = 20 }) {
  const { t, i18n } = useTranslation();
  const reports = getRecentReportsForUser(state, userId, limit);

  if (reports.length === 0) {
    return <p className="report-history__empty">{t("reports.empty")}</p>;
  }

  return (
    <ul className="report-history">
      {reports.map((report) => {
        const config = getQuickReport(report.reportType);
        const typeConfig = getQuickReportType(report.reportType);
        const replacementConfig = report.replacementReportType
          ? getQuickReport(report.replacementReportType)
          : null;
        const active = isReportActive(report);
        const scopeText =
          report.scopeType === "train"
            ? [report.scopeLabel, report.scopeDetail]
                .filter(Boolean)
                .join(" · ")
            : report.scopeLabel;
        const label = config ? t(config.labelKey) : report.reportType;
        const typeLabel = typeConfig ? t(typeConfig.labelKey) : "";

        return (
          <li
            key={`${report.scopeId}-${report.id}`}
            className={`report-history__item ${
              active ? "" : "is-replaced"
            }`}
          >
            <span
              className={`report-history__icon quick-report-btn--${
                config?.tone ?? "neutral"
              }`}
              aria-hidden="true"
            >
              <QuickReportIcon name={config?.icon ?? "check"} size={15} />
            </span>
            <div className="report-history__body">
              <div className="report-history__top">
                <strong className="report-history__label">{label}</strong>
                {typeLabel && (
                  <span className="report-history__type">{typeLabel}</span>
                )}
                <span
                  className={`report-history__status ${
                    active ? "is-active" : "is-replaced"
                  }`}
                >
                  {active
                    ? t("reports.status.active")
                    : t("reports.status.replaced")}
                </span>
              </div>
              <div className="report-history__meta">
                <span>{scopeText}</span>
                <span aria-hidden="true">·</span>
                <time
                  dateTime={report.createdAt}
                  title={formatFullDate(report.createdAt, i18n.language)}
                >
                  {timeAgo(report.createdAt, i18n.language)}
                </time>
              </div>
              {!active && replacementConfig && (
                <p className="report-history__replacement">
                  {t("reports.replacedBy", {
                    label: t(replacementConfig.labelKey),
                  })}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
