import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Info,
  KeyRound,
  LogOut,
  Medal,
  MessageCircle,
  Moon,
  Pencil,
  Radio,
  Sun,
  ThumbsUp,
  Trophy,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES } from "../i18n";
import { avatarColor, initials } from "../lib/format";
import {
  FREE_TEXT_MIN_LEVEL,
  XP_RULES,
  xpRequiredForLevel,
} from "../lib/levels";
import { getProfileStats } from "../lib/profile";
import Logo from "./Logo";
import ReportHistory from "./ReportHistory";
import { RulesList } from "./Rules";

export default function ProfileView({
  state,
  levelInfo,
  theme,
  conductorUnlocked,
  onRename,
  onToggleTheme,
  onLockConductor,
  onOpenInfo,
}) {
  const { t, i18n } = useTranslation();
  const activeLanguage = i18n.resolvedLanguage || i18n.language;
  const name = state.profile.name;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const stats = getProfileStats(state);

  useEffect(() => {
    if (!editing) setDraft(name);
  }, [editing, name]);

  const startEditing = () => {
    setDraft(name);
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(name);
    setEditing(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextName = draft.replace(/\s+/g, " ").trim().slice(0, 24);
    if (!nextName) return;
    onRename(nextName);
    setEditing(false);
  };

  return (
    <div className="page">
      <header className="page-head page-head--profile">
        <div className="page-head__top">
          <Logo light />
          <span className="header-chip">
            <Trophy size={12} aria-hidden="true" />
            {t("common.level", { level: levelInfo.level })}
          </span>
        </div>
        <div className="profile-headline">
          <span
            className="avatar avatar--xl"
            style={{ backgroundColor: avatarColor(name) }}
            aria-hidden="true"
          >
            {initials(name)}
          </span>
          <div className="profile-headline__copy">
            <span className="eyebrow eyebrow--light">
              {t("profile.eyebrow")}
            </span>
            <h1>{name}</h1>
            <p className="profile-headline__title">
              <Medal size={13} aria-hidden="true" />
              {t(levelInfo.titleKey)}
            </p>
          </div>
        </div>
      </header>

      <main className="page-content">
        <section className="profile-stats" aria-label={t("profile.statsAria")}>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--green" aria-hidden="true">
              <MessageCircle size={17} />
            </span>
            <strong>{stats.textComments}</strong>
            <span>{t("profile.stats.comments")}</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--orange" aria-hidden="true">
              <Radio size={17} />
            </span>
            <strong>{stats.quickReports}</strong>
            <span>{t("profile.stats.quickReports")}</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--blue" aria-hidden="true">
              <ThumbsUp size={17} />
            </span>
            <strong>{stats.upvotesReceived}</strong>
            <span>{t("profile.stats.upvotesReceived")}</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--gold" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
            <strong>{stats.upvotesGiven}</strong>
            <span>{t("profile.stats.upvotesGiven")}</span>
          </div>
        </section>

        <section className="panel xp-panel" aria-labelledby="xp-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">{t("profile.xp.kicker")}</span>
              <h2 id="xp-title">
                {t("common.level", { level: levelInfo.level })}
              </h2>
            </div>
            <span className="xp-total">
              <Zap size={14} aria-hidden="true" />
              {t("common.xp", { amount: levelInfo.xp })}
            </span>
          </div>

          <div
            className="xp-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={levelInfo.xpForNextLevel}
            aria-valuenow={levelInfo.xpIntoLevel}
            aria-label={t("profile.xp.ariaProgress", {
              level: levelInfo.level + 1,
            })}
          >
            <span style={{ width: `${Math.round(levelInfo.progress * 100)}%` }} />
          </div>
          <div className="xp-progress__legend">
            <span>{t(levelInfo.titleKey)}</span>
            <span>
              {t("profile.xp.legend", {
                current: levelInfo.xpIntoLevel,
                total: levelInfo.xpForNextLevel,
              })}
            </span>
          </div>
          <p className="xp-next">
            {t("profile.xp.nextLevel", {
              xp: levelInfo.xpToNextLevel,
              level: levelInfo.level + 1,
            })}
          </p>
          {levelInfo.level < FREE_TEXT_MIN_LEVEL && (
            <p className="xp-next">
              {t("profile.xp.freeTextUnlock", {
                level: FREE_TEXT_MIN_LEVEL,
                xp: Math.max(
                  0,
                  xpRequiredForLevel(FREE_TEXT_MIN_LEVEL) - levelInfo.xp,
                ),
              })}
            </p>
          )}

          <div className="xp-rules-grid">
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <MessageCircle size={14} />
              </span>
              <span>{t("profile.xp.rules.comment")}</span>
              <strong>
                {t("common.xpPlus", { amount: XP_RULES.comment })}
              </strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <Radio size={14} />
              </span>
              <span>{t("profile.xp.rules.quickReport")}</span>
              <strong>
                {t("common.xpPlus", { amount: XP_RULES.quickReport })}
              </strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <ThumbsUp size={14} />
              </span>
              <span>{t("profile.xp.rules.upvoteReceived")}</span>
              <strong>
                {t("common.xpPlus", { amount: XP_RULES.upvoteReceived })}
              </strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <ArrowUpRight size={14} />
              </span>
              <span>{t("profile.xp.rules.upvoteGiven")}</span>
              <strong>
                {t("common.xpPlus", { amount: XP_RULES.upvoteGiven })}
              </strong>
            </div>
          </div>
        </section>

        <section
          className="panel report-history-panel"
          aria-labelledby="profile-reports-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">
                {t("profile.reports.kicker")}
              </span>
              <h2 id="profile-reports-title">
                {t("profile.reports.title")}
              </h2>
            </div>
          </div>
          <p className="panel-description">
            {t("profile.reports.description")}
          </p>
          <ReportHistory state={state} userId="me" limit={20} />
        </section>

        <section className="panel setting-panel" aria-labelledby="theme-title">
          <div className="setting-panel__copy">
            <span className="panel-kicker">{t("profile.theme.kicker")}</span>
            <h2 id="theme-title">
              {t(
                theme === "dark"
                  ? "profile.theme.dark"
                  : "profile.theme.light",
              )}
            </h2>
            <p>
              {t(
                theme === "dark"
                  ? "profile.theme.darkDescription"
                  : "profile.theme.lightDescription",
              )}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={theme === "dark"}
            aria-label={t("profile.theme.dark")}
            className={`theme-switch ${theme === "dark" ? "is-on" : ""}`}
            onClick={onToggleTheme}
          >
            <Moon
              size={13}
              className="theme-switch__icon theme-switch__icon--moon"
              aria-hidden="true"
            />
            <Sun
              size={13}
              className="theme-switch__icon theme-switch__icon--sun"
              aria-hidden="true"
            />
            <span className="theme-switch__thumb" aria-hidden="true" />
          </button>
        </section>

        <section
          className="panel language-panel"
          aria-labelledby="language-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">
                {t("profile.language.kicker")}
              </span>
              <h2 id="language-title">{t("profile.language.title")}</h2>
            </div>
          </div>
          <p className="language-description">
            {t("profile.language.description")}
          </p>
          <div
            className="language-switch"
            role="group"
            aria-label={t("profile.language.aria")}
          >
            {SUPPORTED_LANGUAGES.map((language) => (
              <button
                key={language.code}
                type="button"
                className={`language-option ${
                  activeLanguage === language.code ? "is-active" : ""
                }`}
                aria-pressed={activeLanguage === language.code}
                onClick={() => i18n.changeLanguage(language.code)}
              >
                <span className="language-option__code">
                  {language.short}
                </span>
                {t(language.nameKey)}
              </button>
            ))}
          </div>
        </section>

        <section
          className="panel setting-panel crew-panel"
          aria-labelledby="crew-title"
        >
          <div className="crew-panel__main">
            <span
              className={`crew-badge ${conductorUnlocked ? "is-on" : ""}`}
              aria-hidden="true"
            >
              <KeyRound size={18} />
            </span>
            <div className="setting-panel__copy">
              <span className="panel-kicker">{t("roles.conductor")}</span>
              <h2 id="crew-title">
                {t(
                  conductorUnlocked
                    ? "profile.crew.activeTitle"
                    : "profile.crew.lockedTitle",
                )}
              </h2>
              <p>
                {t(
                  conductorUnlocked
                    ? "profile.crew.activeBody"
                    : "profile.crew.lockedBody",
                )}
              </p>
            </div>
          </div>
          {conductorUnlocked && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onLockConductor}
            >
              <LogOut size={15} /> {t("profile.crew.deactivate")}
            </button>
          )}
        </section>

        <section className="panel name-panel" aria-labelledby="name-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">{t("profile.name.kicker")}</span>
              <h2 id="name-title">{t("profile.name.title")}</h2>
            </div>
            {!editing && (
              <button
                type="button"
                className="icon-button icon-button--soft"
                onClick={startEditing}
                aria-label={t("profile.name.editAria")}
                title={t("profile.name.editTitle")}
              >
                <Pencil size={17} />
              </button>
            )}
          </div>

          {editing ? (
            <form className="name-form" onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="profile-name">
                {t("profile.name.label")}
              </label>
              <input
                id="profile-name"
                className="text-input"
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={24}
                autoFocus
                placeholder={t("profile.name.placeholder")}
                autoComplete="off"
              />
              <p className="name-form__hint">{t("profile.name.hint")}</p>
              <div className="name-form__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={cancelEditing}
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn--primary btn--sm"
                  disabled={!draft.trim()}
                >
                  <Check size={16} /> {t("common.save")}
                </button>
              </div>
            </form>
          ) : (
            <div className="name-display">
              <span className="name-display__value">{name}</span>
              <span className="name-display__hint">
                {t("profile.name.hintValue")}
              </span>
            </div>
          )}
        </section>

        <section className="panel rules-panel" aria-labelledby="rules-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">{t("profile.rules.kicker")}</span>
              <h2 id="rules-title">{t("profile.rules.title")}</h2>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onOpenInfo}
            >
              <Info size={15} /> {t("profile.rules.details")}
            </button>
          </div>
          <RulesList compact />
        </section>
      </main>
    </div>
  );
}
