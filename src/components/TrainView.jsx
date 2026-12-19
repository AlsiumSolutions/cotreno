import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Ban,
  Check,
  ChevronDown,
  Clock,
  Info,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Pin,
  Route,
  Share2,
  Star,
  TrainFront,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  formatRelativeDay,
  formatTime,
  minutesUntil,
  timeAgo,
} from "../lib/format";
import {
  countReportsByType,
  getQuickReport,
  isReportActive,
} from "../lib/quickReports";
import { isCommentHidden } from "../lib/spam";
import {
  latestConductor,
  sortComments,
  statusKey,
} from "../lib/thread";
import AuthSheet from "./AuthSheet";
import CommentCard from "./CommentCard";
import Composer from "./Composer";

export default function TrainView({
  train,
  route,
  boardContext,
  routeComments,
  routeReports,
  profile,
  levelInfo,
  isFavorite,
  conductorUnlocked,
  onToggleFavorite,
  onVote,
  onAddComment,
  onAddPresetComment,
  onAddQuickReport,
  onReportSpam,
  onUnlockConductor,
  notify,
  onOpenInfo,
}) {
  const { t, i18n } = useTranslation();
  const [role, setRole] = useState("passenger");
  const [scope, setScope] = useState("train");
  const [highlightedId, setHighlightedId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const textareaRef = useRef(null);
  const focusTimerRef = useRef(null);

  const routeId = route?.id ?? train.routeId;
  const routeLabel = route?.shortLabel ?? `${train.from} – ${train.to}`;
  const ownerId = scope === "train" ? train.id : routeId;
  const rawComments = (
    scope === "train" ? train.comments : (routeComments ?? [])
  );
  const rawReports = (
    scope === "train" ? (train.reports ?? []) : (routeReports ?? [])
  );
  const comments = useMemo(
    () =>
      sortComments(
        rawComments.filter((comment) => !isCommentHidden(comment)),
        levelInfo.level,
      ),
    [rawComments, levelInfo.level],
  );
  const latestCrew = useMemo(
    () => latestConductor(comments),
    [comments],
  );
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

  const delayed = train.delayMin > 0;
  const isCancelled = train.status === "soppresso";
  const progress = Math.max(0, Math.min(1, train.progress));
  const durationMinutes = Math.max(
    0,
    Math.round(
      (new Date(train.arrival).getTime() - new Date(train.departure).getTime()) /
        60_000,
    ),
  );
  const formatDuration = (minutes) =>
    minutes >= 60
      ? t("train.durationHoursMinutes", {
          hours: Math.floor(minutes / 60),
          minutes: String(minutes % 60).padStart(2, "0"),
        })
      : t("train.durationMinutes", { minutes });
  const durationLabel = formatDuration(durationMinutes);
  const minutesToDeparture = minutesUntil(train.departure);
  const countdownLabel =
    minutesToDeparture >= 60
      ? t("train.departureInCaptionLong", {
          duration: formatDuration(minutesToDeparture),
        })
      : t("train.departureInCaption", { count: minutesToDeparture });
  const departureDayLabel = formatRelativeDay(train.departure, i18n.language);
  const arrivalDayLabel = formatRelativeDay(train.arrival, i18n.language);
  const boardDepartureDayLabel = boardContext?.boardDeparture
    ? formatRelativeDay(boardContext.boardDeparture, i18n.language)
    : "";
  const boardDepartureLabel = boardContext?.boardDeparture
    ? [
        formatTime(boardContext.boardDeparture, i18n.language),
        boardDepartureDayLabel,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const showBoardContext = Boolean(
    boardContext?.boardStationName &&
      boardContext?.boardDeparture &&
      boardContext.boardStationName !== train.from,
  );
  const progressCaption = isCancelled
    ? t("train.cancelledService")
    : train.status === "in-viaggio"
      ? t("train.nextStopCaption", { stop: train.nextStop ?? train.to })
      : minutesToDeparture > 0
        ? countdownLabel
        : t("status.departing");

  useEffect(() => {
    return () => window.clearTimeout(focusTimerRef.current);
  }, []);

  useEffect(() => {
    setHighlightedId(null);
  }, [scope]);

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

  const handleShare = async () => {
    const url = window.location.href;
    const payload = {
      title: t("meta.title.train", {
        category: train.category || train.categoryName,
        number: train.number,
      }),
      text: t("train.shareText", {
        category: train.category || train.categoryName,
        number: train.number,
        from: train.from,
        to: train.to,
      }),
      url,
    };

    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      notify(t("train.shareToast"));
    } catch {
      notify(t("train.shareCopyError"), "warning");
    }
  };

  const crewTitle = latestCrew
    ? scope === "train"
      ? t("train.crew.onboardTrain")
      : t("train.crew.onboardRoute")
    : scope === "train"
      ? t("train.crew.noneTrain")
      : t("train.crew.noneRoute");

  const conductorCopy = latestCrew
    ? latestCrew.authorId === "me"
      ? t("train.crew.ownUpdate")
      : t("train.crew.updatedBy", {
          name: latestCrew.authorName,
          time: timeAgo(latestCrew.createdAt, i18n.language),
        })
    : scope === "train"
      ? t("train.crew.ctaTrain")
      : t("train.crew.ctaRoute");

  const scopeSubtitle =
    scope === "train"
      ? t("thread.scopeTrain", {
          category: train.category || train.categoryName,
          number: train.number,
        })
      : t("thread.scopeRoute", { route: routeLabel });

  const threadTitle =
    scope === "train" ? t("thread.titleTrain") : t("thread.titleRoute");

  return (
    <div className="detail">
      <div className="detail-topbar">
        <a href="#/" className="icon-button" aria-label={t("train.backAria")}>
          <ArrowLeft size={20} />
        </a>
        <div className="detail-topbar__title">
          <span
            className={`type-dot type-dot--${train.category.toLowerCase()}`}
            aria-hidden="true"
          />
          <span>
            {train.category || train.categoryName} {train.number}
          </span>
        </div>
        <div className="detail-topbar__actions">
          <button
            type="button"
            className={`icon-button ${isFavorite ? "is-active" : ""}`}
            onClick={() => onToggleFavorite(train.id)}
            aria-label={
              isFavorite
                ? t("train.favoriteRemoveAria")
                : t("train.favoriteAddAria")
            }
            aria-pressed={isFavorite}
            title={
              isFavorite
                ? t("train.favoriteRemoveTitle")
                : t("train.favoriteAddTitle")
            }
          >
            <Star
              size={18}
              strokeWidth={2}
              fill={isFavorite ? "currentColor" : "none"}
            />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={handleShare}
            aria-label={t("train.shareAria")}
            title={t("train.shareTitle")}
          >
            <Share2 size={18} />
          </button>
        </div>
      </div>

      <header
        className={`train-hero ${delayed ? "is-delayed" : ""} ${
          isCancelled ? "is-cancelled" : ""
        }`}
        aria-labelledby="train-route-title"
      >
        <TrainFront
          className="train-hero__watermark"
          size={190}
          strokeWidth={0.7}
          aria-hidden="true"
        />

        <div className="train-hero__top">
          <div className="train-hero__identity">
            <span
              className={`type-badge type-badge--${train.category.toLowerCase()}`}
            >
              {train.category}
            </span>
            <span className="train-hero__number">{train.number}</span>
            <span className="train-hero__category">{train.categoryName}</span>
          </div>
          <span className={`status-pill status-pill--${train.status}`}>
            <span className="status-dot" aria-hidden="true" />
            {t(statusKey(train))}
          </span>
        </div>

        <h1 className="train-hero__route" id="train-route-title">
          <span>{train.from}</span>
          <ArrowRight size={18} aria-hidden="true" />
          <span>{train.to}</span>
        </h1>

        <div className="train-hero__times">
          <div className="hero-time">
            <span>{t("train.departure")}</span>
            <strong>{formatTime(train.departure, i18n.language)}</strong>
            {departureDayLabel && (
              <small className="hero-time__day">{departureDayLabel}</small>
            )}
          </div>
          <div
            className="hero-duration"
            aria-label={t("train.durationAria", { duration: durationLabel })}
          >
            <span />
            {durationLabel}
            <span />
          </div>
          <div className="hero-time hero-time--end">
            <span>{t("train.arrival")}</span>
            <strong>{formatTime(train.arrival, i18n.language)}</strong>
            {arrivalDayLabel && (
              <small className="hero-time__day">{arrivalDayLabel}</small>
            )}
          </div>
        </div>

        {showBoardContext && (
          <p className="hero-board-context">
            <MapPin size={12} aria-hidden="true" />
            {t("train.boardContext", {
              station: boardContext.boardStationName,
              time: boardDepartureLabel,
            })}
          </p>
        )}

        <div className="hero-progress">
          <div className="hero-progress__track" aria-hidden="true">
            {!isCancelled && (
              <span
                className="hero-progress__fill"
                style={{ width: `${progress * 100}%` }}
              />
            )}
            {train.stops.map((stop, index) => (
              <span
                key={`${stop.name}-${index}`}
                className={`hero-progress__stop ${
                  !isCancelled &&
                  train.status === "in-viaggio" &&
                  stop.fraction <= progress
                    ? "is-passed"
                    : ""
                }`}
                style={{ left: `${stop.fraction * 100}%` }}
              />
            ))}
            {!isCancelled && (
              <span
                className="hero-progress__marker"
                style={{ left: `${progress * 100}%` }}
              >
                <TrainFront size={12} strokeWidth={2.5} />
              </span>
            )}
          </div>
          <p className="hero-progress__caption">
            {isCancelled ? (
              <Ban size={12} aria-hidden="true" />
            ) : (
              <TrainFront size={12} aria-hidden="true" />
            )}
            {progressCaption}
          </p>
        </div>

        <div className="train-hero__bottom">
          {isCancelled ? (
            <span className="hero-chip hero-chip--cancelled">
              <Ban size={13} aria-hidden="true" />
              {t("train.cancelledChip")}
            </span>
          ) : delayed ? (
            <span className="hero-chip hero-chip--delay">
              <Clock size={13} aria-hidden="true" />
              {t("train.delayChip", { minutes: train.delayMin })}
            </span>
          ) : train.hasRealtime ? (
            <span className="hero-chip hero-chip--ok">
              <Check size={13} aria-hidden="true" />
              {t("status.onTime")}
            </span>
          ) : (
            <span className="hero-chip hero-chip--scheduled">
              <Clock size={13} aria-hidden="true" />
              {t("train.scheduledChip")}
            </span>
          )}
          {train.platform && train.platform !== "—" && (
            <span className="hero-meta">
              <MapPin size={13} aria-hidden="true" />
              {t("train.platform", { platform: train.platform })}
            </span>
          )}
          <span className="hero-meta">
            <span className="hero-meta__dot" aria-hidden="true" />
            {t("train.updated", {
              time: timeAgo(train.updatedAt, i18n.language),
            })}
          </span>
        </div>
      </header>

      <main className="detail-content">
        <details className="stops-card">
          <summary className="stops-summary">
            <span className="stops-summary__icon" aria-hidden="true">
              <MapPin size={17} />
            </span>
            <span className="stops-summary__text">
              <strong>{t("train.stopsTitle")}</strong>
              <small>
                {t("train.stopsSummary", {
                  count: train.stops.length,
                  from: train.from,
                  to: train.to,
                })}
              </small>
            </span>
            <ChevronDown
              className="stops-chevron"
              size={18}
              aria-hidden="true"
            />
          </summary>
          <ol className="stops-list">
            {train.stops.map((stop, index) => {
              const passed =
                !isCancelled &&
                train.status === "in-viaggio" &&
                stop.fraction < train.progress;
              const isNext =
                !isCancelled &&
                train.status === "in-viaggio" &&
                stop.fraction > train.progress &&
                stop.name === train.nextStop;
              return (
                <li
                  key={`${stop.name}-${index}`}
                  className={`stop ${passed ? "is-passed" : ""} ${
                    isNext ? "is-next" : ""
                  }`}
                >
                  <span className="stop__dot" aria-hidden="true">
                    {passed ? <Check size={10} strokeWidth={3} /> : null}
                  </span>
                  <div className="stop__main">
                    <span className="stop__name">
                      {stop.name}
                      {isNext && (
                        <span className="stop__badge">
                          {t("train.nextBadge")}
                        </span>
                      )}
                    </span>
                  </div>
                  <time className="stop__time" dateTime={stop.time}>
                    {formatTime(stop.time, i18n.language)}
                  </time>
                </li>
              );
            })}
          </ol>
        </details>

        <section
          className={`conductor-card ${latestCrew ? "is-onboard" : ""}`}
          aria-labelledby="conductor-title"
        >
          <div className="conductor-card__top">
            <span className="conductor-card__icon" aria-hidden="true">
              <TrainFront size={18} />
            </span>
            <div>
              <h2 id="conductor-title">{crewTitle}</h2>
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

        <div className="scope-bar">
          <span className="scope-bar__label">{t("train.scope.label")}</span>
          <div
            className="scope-switch"
            role="group"
            aria-label={t("train.scope.aria")}
          >
            <button
              type="button"
              className={`scope-switch__btn ${scope === "train" ? "is-active" : ""}`}
              aria-pressed={scope === "train"}
              onClick={() => setScope("train")}
            >
              <TrainFront size={15} aria-hidden="true" />
              {t("train.scope.train", { number: train.number })}
            </button>
            <button
              type="button"
              className={`scope-switch__btn ${scope === "route" ? "is-active" : ""}`}
              aria-pressed={scope === "route"}
              onClick={() => setScope("route")}
            >
              <Route size={15} aria-hidden="true" />
              {t("train.scope.route", { route: routeLabel })}
            </button>
          </div>
        </div>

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

        <section className="thread" aria-labelledby="thread-title">
          <div className="thread-head">
            <div>
              <span className="section-kicker">{threadTitle}</span>
              <h2 id="thread-title">
                {comments.length === 0
                  ? t("thread.none")
                  : t("thread.updates", { count: comments.length })}
              </h2>
              <p className="thread-subtitle">{scopeSubtitle}</p>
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
              <Pin size={12} aria-hidden="true" />
              {t("thread.ruleCrew")}
            </span>
            <span className="thread-rule__sep" aria-hidden="true">
              ·
            </span>
            <span>
              <ArrowUpDown size={12} aria-hidden="true" />
              {t("thread.rulePriority")}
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
              <h3>
                {scope === "train"
                  ? t("thread.emptyTrain")
                  : t("thread.emptyRoute")}
              </h3>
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
