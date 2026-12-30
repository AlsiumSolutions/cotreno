import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  Clock,
  Info,
  LockKeyhole,
  MessageCircle,
  TrainFront,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { timeAgo } from "../lib/format";
import {
  countReportsByType,
  getQuickReport,
  isReportActive,
} from "../lib/quickReports";
import { isCommentHidden } from "../lib/spam";
import { latestConductor, sortComments } from "../lib/thread";
import AuthSheet from "./AuthSheet";
import CommentCard from "./CommentCard";
import Composer from "./Composer";
import Logo from "./Logo";

export default function RouteView({
  route,
  routeComments,
  routeReports,
  profile,
  levelInfo,
  conductorUnlocked,
  onVote,
  onAddComment,
  onAddPresetComment,
  onAddQuickReport,
  onReportSpam,
  onUnlockConductor,
  onOpenInfo,
}) {
  const { t, i18n } = useTranslation();
  const [role, setRole] = useState("passenger");
  const [highlightedId, setHighlightedId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const textareaRef = useRef(null);
  const focusTimerRef = useRef(null);

  const scope = "route";
  const ownerId = route.id;
  const routeLabel = route.shortLabel ?? route.label;
  const rawComments = routeComments ?? [];
  const rawReports = routeReports ?? [];
  const comments = useMemo(
    () =>
      sortComments(rawComments.filter((comment) => !isCommentHidden(comment))),
    [rawComments],
  );
  const latestCrew = useMemo(() => latestConductor(comments), [comments]);
  const quickReportCounts = useMemo(
    () => countReportsByType(rawReports),
    [rawReports],
  );
  const activeQuickReportIds = useMemo(
    () =>
      new Set(
        rawReports
          .filter(
            (report) => report.authorId === "me" && isReportActive(report),
          )
          .map((report) => report.reportType),
      ),
    [rawReports],
  );
  const rewardedQuickReportTypes = useMemo(
    () =>
      new Set(
        rawReports
          .filter((report) => report.authorId === "me")
          .map((report) => getQuickReport(report.reportType)?.type)
          .filter(Boolean),
      ),
    [rawReports],
  );
  const canEarnCommentXp = !rawComments.some(
    (comment) => comment.authorId === "me",
  );

  useEffect(
    () => () => window.clearTimeout(focusTimerRef.current),
    [],
  );

  useEffect(() => {
    if (!highlightedId) return undefined;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`comment-${highlightedId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    const timer = window.setTimeout(() => setHighlightedId(null), 2800);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [highlightedId]);

  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.hash = "#/";
    }
  };

  const focusComposer = () => {
    textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 280);
  };

  const handleAuthSuccess = () => {
    setAuthOpen(false);
    setRole("conductor");
    focusComposer();
  };

  const handleRoleChange = (nextRole) => {
    if (nextRole === "conductor") {
      if (conductorUnlocked) {
        setRole("conductor");
      } else {
        setAuthOpen(true);
      }
      return;
    }
    setRole("passenger");
  };

  const handleConductorCta = () => {
    if (!conductorUnlocked) {
      setAuthOpen(true);
      return;
    }
    setRole("conductor");
    focusComposer();
  };

  const handlePublish = ({ text, role: nextRole }) => {
    const result = onAddComment(scope, ownerId, text, nextRole);
    if (result?.auth) {
      setAuthOpen(true);
      return result;
    }
    if (result?.ok) setHighlightedId(result.comment.id);
    return result;
  };

  const handleQuickReport = (reportType) => {
    onAddQuickReport(scope, ownerId, reportType);
  };

  const handlePresetMessage = (presetId) => {
    const result = onAddPresetComment(scope, ownerId, presetId, role);
    if (result?.auth) {
      setAuthOpen(true);
      return result;
    }
    if (result?.ok) setHighlightedId(result.comment.id);
    return result;
  };

  const handleReportSpam = (commentId) => {
    onReportSpam(scope, ownerId, commentId);
  };

  const handleVote = (commentId, direction) => {
    onVote(scope, ownerId, commentId, direction);
  };

  const crewTitle = latestCrew
    ? t("train.crew.onboardRoute")
    : t("train.crew.noneRoute");
  const conductorCopy = latestCrew
    ? latestCrew.authorId === "me"
      ? t("train.crew.ownUpdate")
      : t("train.crew.updatedBy", {
          name: latestCrew.authorName,
          time: timeAgo(latestCrew.createdAt, i18n.language),
        })
    : t("train.crew.ctaRoute");

  return (
    <div className="page route-page">
      <header className="page-head page-head--compact">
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
        <span className="eyebrow eyebrow--light">{t("thread.titleRoute")}</span>
        <h1>{route.label}</h1>
        <p>{t("route.subtitle", { from: route.from, to: route.to })}</p>
      </header>

      <main className="detail-content">
        <section
          className={`conductor-card ${latestCrew ? "is-onboard" : ""}`}
          aria-labelledby="route-conductor-title"
        >
          <div className="conductor-card__top">
            <span className="conductor-card__icon" aria-hidden="true">
              <TrainFront size={18} />
            </span>
            <div>
              <h2 id="route-conductor-title">{crewTitle}</h2>
              <p>{conductorCopy}</p>
            </div>
          </div>
          <button
            type="button"
            className="conductor-card__cta"
            onClick={handleConductorCta}
          >
            {conductorUnlocked ? (
              <TrainFront size={16} aria-hidden="true" />
            ) : (
              <LockKeyhole size={16} aria-hidden="true" />
            )}
            {t("train.crew.publish")}
          </button>
          <p className="conductor-card__note">
            {conductorUnlocked
              ? t("train.crew.active")
              : t("train.crew.locked")}
          </p>
        </section>

        <Composer
          scope={scope}
          role={role}
          onRoleChange={handleRoleChange}
          onPublish={handlePublish}
          onQuickReport={handleQuickReport}
          onPresetMessage={handlePresetMessage}
          textareaRef={textareaRef}
          activeQuickReportIds={activeQuickReportIds}
          rewardedQuickReportTypes={rewardedQuickReportTypes}
          quickReportCounts={quickReportCounts}
          conductorUnlocked={conductorUnlocked}
          levelInfo={levelInfo}
          canEarnCommentXp={canEarnCommentXp}
        />

        <section className="thread" aria-labelledby="route-thread-title">
          <div className="thread-head">
            <div>
              <span className="section-kicker">{t("thread.titleRoute")}</span>
              <h2 id="route-thread-title">
                {comments.length === 0
                  ? t("thread.none")
                  : t("thread.updates", { count: comments.length })}
              </h2>
              <p className="thread-subtitle">
                {t("thread.scopeRoute", { route: routeLabel })}
              </p>
            </div>
            <button
              type="button"
              className="icon-button icon-button--soft"
              onClick={onOpenInfo}
              aria-label={t("thread.infoAria")}
            >
              <Info size={18} />
            </button>
          </div>

          <div className="thread-rule">
            <span>
              <Clock size={12} aria-hidden="true" />
              {t("thread.ruleOrder")}
            </span>
          </div>

          {comments.length > 0 ? (
            <div className="comment-list">
              {comments.map((comment) => {
                const isOwn = comment.authorId === "me";
                return (
                  <CommentCard
                    key={comment.id}
                    comment={comment}
                    authorName={
                      isOwn
                        ? profile.name
                        : comment.authorName || t("thread.defaultAuthor")
                    }
                    isOwn={isOwn}
                    level={isOwn ? levelInfo.level : comment.authorLevel || 1}
                    highlighted={highlightedId === comment.id}
                    onVote={handleVote}
                    onReportSpam={handleReportSpam}
                  />
                );
              })}
              <div className="thread-end">
                <span />
                {t("thread.end")}
                <span />
              </div>
            </div>
          ) : (
            <div className="empty-state empty-state--thread">
              <span className="empty-state__icon" aria-hidden="true">
                <MessageCircle size={25} />
              </span>
              <h3>{t("thread.emptyRoute")}</h3>
              <p>{t("thread.emptyBody")}</p>
            </div>
          )}
        </section>
      </main>

      <AuthSheet
        open={authOpen}
        onClose={closeAuth}
        onUnlock={onUnlockConductor}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
