import { useId, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Pin,
  Send,
  ShieldAlert,
  TrainFront,
  UserRound,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  FREE_TEXT_MIN_LEVEL,
  XP_RULES,
  canWriteFreeText,
  xpRequiredForLevel,
} from "../lib/levels";
import { containsOffensiveLanguage } from "../lib/moderation";
import { PRESET_MESSAGES } from "../lib/presetMessages";
import {
  QUICK_REPORTS,
  QUICK_REPORT_PAGE_SIZE,
  QUICK_REPORT_TYPES,
} from "../lib/quickReports";
import { detectSpamContent } from "../lib/spam";
import QuickReportIcon from "./QuickReportIcon";

const MAX_LENGTH = 280;

export default function Composer({
  scope,
  role,
  onRoleChange,
  onPublish,
  onQuickReport,
  onPresetMessage,
  textareaRef,
  activeQuickReportIds,
  rewardedQuickReportTypes,
  quickReportCounts,
  conductorUnlocked,
  levelInfo,
  canEarnCommentXp,
}) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [quickType, setQuickType] = useState("all");
  const [quickPage, setQuickPage] = useState(0);
  const fieldId = useId();
  const trimmed = text.trim();
  const isConductor = role === "conductor";
  const freeTextAllowed = canWriteFreeText(
    levelInfo.level,
    role,
    conductorUnlocked,
  );
  const hasProfanity = containsOffensiveLanguage(text);
  const spamCheck = freeTextAllowed
    ? detectSpamContent(text)
    : { isSpam: false, reasons: [] };
  const blocked = hasProfanity || spamCheck.isSpam;
  const xpToFreeText = Math.max(
    0,
    xpRequiredForLevel(FREE_TEXT_MIN_LEVEL) - levelInfo.xp,
  );
  const placeholder =
    scope === "route"
      ? t("composer.placeholderRoute")
      : t("composer.placeholderTrain");
  const spamReasonLabel = spamCheck.reasons
    .map((reason) => t(reason))
    .join(", ");
  const quickOptions =
    quickType === "all"
      ? QUICK_REPORTS
      : QUICK_REPORTS.filter((report) => report.type === quickType);
  const quickPageCount = Math.max(
    1,
    Math.ceil(quickOptions.length / QUICK_REPORT_PAGE_SIZE),
  );
  const safeQuickPage = Math.min(quickPage, quickPageCount - 1);
  const visibleQuickOptions = quickOptions.slice(
    safeQuickPage * QUICK_REPORT_PAGE_SIZE,
    safeQuickPage * QUICK_REPORT_PAGE_SIZE + QUICK_REPORT_PAGE_SIZE,
  );
  const hasUnrewardedQuickType =
    quickType === "all"
      ? QUICK_REPORT_TYPES.some(
          (type) => !rewardedQuickReportTypes?.has(type.id),
        )
      : !rewardedQuickReportTypes?.has(quickType);
  const hasCommentXp = canEarnCommentXp !== false;

  const selectQuickType = (nextType) => {
    setQuickType(nextType);
    setQuickPage(0);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!freeTextAllowed || !trimmed || blocked) return;
    const result = onPublish({ text: trimmed, role });
    if (result?.ok) setText("");
  };

  return (
    <form
      className={`composer ${isConductor ? "composer--conductor" : ""}`}
      onSubmit={handleSubmit}
    >
      <div className="composer__top">
        <div>
          <span className="panel-kicker">{t("composer.kicker")}</span>
          <h2>{t("composer.title")}</h2>
        </div>
        <span className="composer__live">
          <span className="live-dot live-dot--small" aria-hidden="true" />
          {t("common.live")}
        </span>
      </div>

      <div className="role-block">
        <span className="role-label">{t("composer.roleLabel")}</span>
        <div
          className="role-switch"
          role="group"
          aria-label={t("composer.roleAria")}
        >
          <button
            type="button"
            className={`role-switch__btn ${!isConductor ? "is-active" : ""}`}
            aria-pressed={!isConductor}
            onClick={() => onRoleChange("passenger")}
          >
            <UserRound size={15} aria-hidden="true" />
            {t("roles.passenger")}
          </button>
          <button
            type="button"
            className={`role-switch__btn role-switch__btn--conductor ${
              isConductor ? "is-active" : ""
            }`}
            aria-pressed={isConductor}
            onClick={() => onRoleChange("conductor")}
            title={
              conductorUnlocked
                ? t("composer.roleConductorUnlocked")
                : t("composer.roleConductorLocked")
            }
          >
            {conductorUnlocked ? (
              <TrainFront size={15} aria-hidden="true" />
            ) : (
              <LockKeyhole size={15} aria-hidden="true" />
            )}
            {t("roles.conductor")}
          </button>
        </div>
      </div>

      {isConductor && (
        <div className="conductor-hint">
          <Pin size={15} aria-hidden="true" />
          <p>
            <strong>{t("composer.conductorHintTitle")}</strong>{" "}
            {t("composer.conductorHintBody")}
          </p>
        </div>
      )}

      <div className="quick-reports">
        <div className="quick-reports__head">
          <span className="quick-reports__title">
            {t("composer.quickReportsTitle")}
          </span>
          <span className="xp-pill">
            <Zap size={11} aria-hidden="true" />
            {hasUnrewardedQuickType
              ? t("common.xpPlus", { amount: XP_RULES.quickReport })
              : t("composer.xpAlreadyEarned")}
          </span>
        </div>
        <div
          className="quick-type-tabs"
          role="group"
          aria-label={t("composer.quickReportTypesAria")}
        >
          <button
            type="button"
            className={`quick-type-tab ${quickType === "all" ? "is-active" : ""}`}
            aria-pressed={quickType === "all"}
            onClick={() => selectQuickType("all")}
          >
            {t("composer.quickReportAllTypes")}
          </button>
          {QUICK_REPORT_TYPES.map((type) => (
            <button
              key={type.id}
              type="button"
              className={`quick-type-tab ${
                quickType === type.id ? "is-active" : ""
              }`}
              aria-pressed={quickType === type.id}
              onClick={() => selectQuickType(type.id)}
            >
              {t(type.labelKey)}
            </button>
          ))}
        </div>
        {quickPageCount > 1 && (
          <div className="quick-report-pager">
            <button
              type="button"
              className="quick-report-pager__btn"
              disabled={safeQuickPage === 0}
              aria-label={t("composer.quickReportPrev")}
              onClick={() =>
                setQuickPage((page) => Math.max(0, page - 1))
              }
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span>
              {t("composer.quickReportPage", {
                current: safeQuickPage + 1,
                total: quickPageCount,
              })}
            </span>
            <button
              type="button"
              className="quick-report-pager__btn"
              disabled={safeQuickPage >= quickPageCount - 1}
              aria-label={t("composer.quickReportNext")}
              onClick={() =>
                setQuickPage((page) => Math.min(quickPageCount - 1, page + 1))
              }
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
        <p className="quick-report-hint">
          {t("composer.quickReportXpHint")}
        </p>
        <div className="quick-report-grid">
          {visibleQuickOptions.map((report) => {
            const active = activeQuickReportIds?.has(report.id);
            const count = quickReportCounts?.[report.id] ?? 0;
            const label = t(report.labelKey);
            const xpNote = rewardedQuickReportTypes?.has(report.type)
              ? ` ${t("composer.xpAlreadyEarned")}`
              : "";
            return (
              <button
                key={report.id}
                type="button"
                className={`quick-report-btn quick-report-btn--${report.tone} ${
                  active ? "is-selected" : ""
                }`}
                onClick={() => onQuickReport(report.id)}
                disabled={active}
                title={
                  active
                    ? t("composer.quickReportActiveTitle", { label })
                    : `${t("composer.quickReportSendTitle", {
                        label,
                        count,
                      })}${xpNote}`
                }
                aria-label={
                  active
                    ? t("composer.quickReportActiveTitle", { label })
                    : `${t("composer.quickReportAria", {
                        label,
                        count,
                      })}${xpNote}`
                }
              >
                <span className="quick-report-btn__icon" aria-hidden="true">
                  <QuickReportIcon name={report.icon} size={17} />
                </span>
                <span className="quick-report-btn__label">{label}</span>
                <span className="quick-report-btn__count" aria-hidden="true">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="composer__divider">
        <span>{t("composer.divider")}</span>
      </div>

      <div className="preset-messages">
        <div className="preset-messages__head">
          <span className="quick-reports__title">
            {t("composer.presetsTitle")}
          </span>
          <span className={`xp-pill ${hasCommentXp ? "" : "xp-pill--earned"}`}>
            <Zap size={11} aria-hidden="true" />
            {hasCommentXp
              ? t("common.xpPlus", { amount: XP_RULES.comment })
              : t("composer.xpAlreadyEarned")}
          </span>
        </div>
        <div className="preset-message-row">
          {PRESET_MESSAGES.map((preset) => {
            const message = t(preset.messageKey);
            return (
              <button
                key={preset.id}
                type="button"
                className="preset-chip"
                onClick={() => onPresetMessage(preset.id)}
                title={message}
                aria-label={t("composer.presetAria", { message })}
              >
                {t(preset.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      {freeTextAllowed ? (
        <>
          <div className="composer__field">
            <label className="sr-only" htmlFor={fieldId}>
              {t("composer.commentLabel")}
            </label>
            <textarea
              ref={textareaRef}
              id={fieldId}
              value={text}
              onChange={(event) =>
                setText(event.target.value.slice(0, MAX_LENGTH))
              }
              placeholder={placeholder}
              maxLength={MAX_LENGTH}
              rows={3}
              aria-invalid={blocked}
              aria-describedby={`${fieldId}-limit`}
            />
            <span id={`${fieldId}-limit`} className="char-count">
              {t("composer.charCount", {
                count: text.length,
                max: MAX_LENGTH,
              })}
            </span>
          </div>

          {hasProfanity && (
            <div className="moderation-error" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <p>
                <strong>{t("composer.profanityTitle")}</strong>{" "}
                {t("composer.profanityBody")}
              </p>
            </div>
          )}

          {spamCheck.isSpam && (
            <div className="moderation-error" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <p>
                <strong>{t("composer.spamTitle")}</strong>{" "}
                {t("composer.spamBody", { reasons: spamReasonLabel })}
              </p>
            </div>
          )}

          <div className="composer__footer">
            <span
              className={`composer__reward ${
                hasCommentXp ? "" : "composer__reward--earned"
              }`}
            >
              <Zap size={12} aria-hidden="true" />
              {hasCommentXp
                ? t("common.xpPlus", { amount: XP_RULES.comment })
                : t("composer.xpAlreadyEarned")}
            </span>
            <button
              type="submit"
              className="btn btn--publish"
              disabled={!trimmed || blocked}
            >
              <Send size={16} aria-hidden="true" />
              {isConductor ? t("composer.publishPinned") : t("composer.publish")}
            </button>
          </div>
        </>
      ) : (
        <div className="free-text-lock">
          <span className="free-text-lock__icon" aria-hidden="true">
            <LockKeyhole size={17} />
          </span>
          <div>
            <strong>
              {t("composer.freeTextLockTitle", {
                level: FREE_TEXT_MIN_LEVEL,
              })}
            </strong>
            <p>{t("composer.freeTextLockBody", { xp: xpToFreeText })}</p>
          </div>
        </div>
      )}
    </form>
  );
}
