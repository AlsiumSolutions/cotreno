import {
  ArrowLeft,
  Check,
  Medal,
  MessageCircle,
  Radio,
  ThumbsUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { avatarColor, initials } from "../lib/format";
import { titleKeyForLevel } from "../lib/levels";
import { getUserStats } from "../lib/profile";
import Logo from "./Logo";
import ReportHistory from "./ReportHistory";

export default function UserProfileView({ state, user, levelInfo }) {
  const { t } = useTranslation();

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.hash = "#/";
    }
  };

  if (!user) {
    return (
      <div className="page">
        <header className="page-head page-head--profile">
          <div className="page-head__top">
            <Logo light />
            <button
              type="button"
              className="icon-button"
              onClick={goBack}
              aria-label={t("common.back")}
              title={t("common.back")}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          </div>
        </header>
        <main className="page-content">
          <div className="empty-state empty-state--page">
            <h2>{t("userProfile.notFoundTitle")}</h2>
            <p>{t("userProfile.notFoundBody")}</p>
            <button type="button" className="btn btn--primary" onClick={goBack}>
              {t("common.back")}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const stats = getUserStats(state, user.id);
  const level = user.isCurrent ? levelInfo.level : user.level || 1;

  return (
    <div className="page">
      <header className="page-head page-head--profile">
        <div className="page-head__top">
          <Logo light />
          <button
            type="button"
            className="icon-button"
            onClick={goBack}
            aria-label={t("common.back")}
            title={t("common.back")}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="profile-headline">
          <span
            className="avatar avatar--xl"
            style={{ backgroundColor: avatarColor(user.name) }}
            aria-hidden="true"
          >
            {initials(user.name)}
          </span>
          <div className="profile-headline__copy">
            <span className="eyebrow eyebrow--light">
              {t("userProfile.eyebrow")}
            </span>
            <h1>{user.name}</h1>
            <p className="profile-headline__title">
              <Medal size={13} aria-hidden="true" />
              {t(titleKeyForLevel(level))}
            </p>
          </div>
        </div>
      </header>

      <main className="page-content">
        <section
          className="profile-stats"
          aria-label={t("userProfile.statsAria", { name: user.name })}
        >
          <div className="profile-stat">
            <span
              className="profile-stat__icon profile-stat__icon--green"
              aria-hidden="true"
            >
              <MessageCircle size={17} />
            </span>
            <strong>{stats.comments}</strong>
            <span>{t("profile.stats.comments")}</span>
          </div>
          <div className="profile-stat">
            <span
              className="profile-stat__icon profile-stat__icon--orange"
              aria-hidden="true"
            >
              <Radio size={17} />
            </span>
            <strong>{stats.reports}</strong>
            <span>{t("userProfile.stats.reports")}</span>
          </div>
          <div className="profile-stat">
            <span
              className="profile-stat__icon profile-stat__icon--gold"
              aria-hidden="true"
            >
              <Check size={17} />
            </span>
            <strong>{stats.activeReports}</strong>
            <span>{t("userProfile.stats.activeReports")}</span>
          </div>
          <div className="profile-stat">
            <span
              className="profile-stat__icon profile-stat__icon--blue"
              aria-hidden="true"
            >
              <ThumbsUp size={17} />
            </span>
            <strong>{stats.upvotesReceived}</strong>
            <span>{t("profile.stats.upvotesReceived")}</span>
          </div>
        </section>

        <section
          className="panel report-history-panel"
          aria-labelledby="public-profile-reports-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">
                {t("profile.reports.kicker")}
              </span>
              <h2 id="public-profile-reports-title">
                {t("profile.reports.title")}
              </h2>
            </div>
          </div>
          <p className="panel-description">
            {t("userProfile.reportsDescription", { name: user.name })}
          </p>
          <ReportHistory state={state} userId={user.id} limit={20} />
        </section>
      </main>
    </div>
  );
}
