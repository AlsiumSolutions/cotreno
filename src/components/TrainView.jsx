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
import { QUICK_REPORT_COOLDOWN_MS } from "../lib/config";
import { formatTime, minutesUntil, timeAgo } from "../lib/format";
import { countReportsByType } from "../lib/quickReports";
import { isCommentHidden } from "../lib/spam";
import {
  latestConductor,
  sortComments,
  statusLabel,
} from "../lib/thread";
import AuthSheet from "./AuthSheet";
import CommentCard from "./CommentCard";
import Composer from "./Composer";

export default function TrainView({
  train,
  route,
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
  const quickReportsDisabled = useMemo(() => {
    const cutoff = Date.now() - QUICK_REPORT_COOLDOWN_MS;
    return new Set(
      rawReports
        .filter(
          (report) =>
            report.authorId === "me" &&
            new Date(report.createdAt).getTime() > cutoff,
        )
        .map((report) => report.reportType),
    );
  }, [rawReports]);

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
  const durationLabel =
    durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${String(
          durationMinutes % 60,
        ).padStart(2, "0")}m`
      : `${durationMinutes}m`;
  const minutesToDeparture = minutesUntil(train.departure);
  const progressCaption = isCancelled
    ? "Circolazione soppressa"
    : train.status === "in-viaggio"
      ? `Prossima fermata: ${train.nextStop ?? train.to}`
      : minutesToDeparture > 0
        ? `Partenza tra ${minutesToDeparture} min`
        : "In partenza";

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
      title: `${train.categoryName} ${train.number} · CoTreno`,
      text: `Segui il thread di ${train.categoryName} ${train.number} (${train.from} → ${train.to}) su CoTreno.`,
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
      notify("Link del treno copiato");
    } catch {
      notify("Copia link non disponibile su questo browser", "warning");
    }
  };

  const crewTitle = latestCrew
    ? scope === "train"
      ? "Capotreno a bordo"
      : "Capotreno sulla tratta"
    : scope === "train"
      ? "Nessun capotreno segnalato"
      : "Nessun capotreno sulla tratta";

  const conductorCopy = latestCrew
    ? latestCrew.authorId === "me"
      ? "Il tuo aggiornamento da capotreno è in cima al thread."
      : `${latestCrew.authorName} ha aggiornato il thread ${timeAgo(latestCrew.createdAt)}.`
    : scope === "train"
      ? "Se sei a bordo, pubblica come capotreno: il tuo post va in cima al thread."
      : "Se sei di servizio sulla tratta, pubblica come capotreno: il tuo post va in cima al thread.";

  const scopeSubtitle =
    scope === "train"
      ? `Solo per ${train.categoryName} ${train.number}`
      : `Valido per tutti i treni della tratta ${routeLabel}`;

  const threadTitle = scope === "train" ? "Thread del treno" : "Thread della tratta";

  return (
    <div className="detail">
      <div className="detail-topbar">
        <a href="#/" className="icon-button" aria-label="Torna ai treni">
          <ArrowLeft size={20} />
        </a>
        <div className="detail-topbar__title">
          <span
            className={`type-dot type-dot--${train.category.toLowerCase()}`}
            aria-hidden="true"
          />
          <span>
            {train.categoryName} {train.number}
          </span>
        </div>
        <div className="detail-topbar__actions">
          <button
            type="button"
            className={`icon-button ${isFavorite ? "is-active" : ""}`}
            onClick={() => onToggleFavorite(train.id)}
            aria-label={
              isFavorite ? "Rimuovi il treno dai seguiti" : "Segui il treno"
            }
            aria-pressed={isFavorite}
            title={isFavorite ? "Rimuovi dai seguiti" : "Segui questo treno"}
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
            aria-label="Condividi questo treno"
            title="Condividi"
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
            {statusLabel(train)}
          </span>
        </div>

        <h1 className="train-hero__route" id="train-route-title">
          <span>{train.from}</span>
          <ArrowRight size={18} aria-hidden="true" />
          <span>{train.to}</span>
        </h1>

        <div className="train-hero__times">
          <div className="hero-time">
            <span>Partenza</span>
            <strong>{formatTime(train.departure)}</strong>
          </div>
          <div className="hero-duration" aria-label={`Durata ${durationLabel}`}>
            <span />
            {durationLabel}
            <span />
          </div>
          <div className="hero-time hero-time--end">
            <span>Arrivo</span>
            <strong>{formatTime(train.arrival)}</strong>
          </div>
        </div>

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
              Treno soppresso
            </span>
          ) : delayed ? (
            <span className="hero-chip hero-chip--delay">
              <Clock size={13} aria-hidden="true" />
              +{train.delayMin} min di ritardo
            </span>
          ) : (
            <span className="hero-chip hero-chip--ok">
              <Check size={13} aria-hidden="true" />
              In orario
            </span>
          )}
          {train.platform && train.platform !== "—" && (
            <span className="hero-meta">
              <MapPin size={13} aria-hidden="true" />
              Binario {train.platform}
            </span>
          )}
          <span className="hero-meta">
            <span className="hero-meta__dot" aria-hidden="true" />
            Aggiornato {timeAgo(train.updatedAt)}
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
              <strong>Fermate del viaggio</strong>
              <small>
                {train.stops.length} fermate · {train.from} → {train.to}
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
                      {isNext && <span className="stop__badge">Prossima</span>}
                    </span>
                  </div>
                  <time className="stop__time" dateTime={stop.time}>
                    {formatTime(stop.time)}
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
            Pubblica come capotreno
          </button>
          <p className="conductor-card__note">
            {conductorUnlocked
              ? "Accesso capotreno attivo"
              : "Accesso protetto da codice"}
          </p>
        </section>

        <div className="scope-bar">
          <span className="scope-bar__label">Stai aggiornando</span>
          <div
            className="scope-switch"
            role="group"
            aria-label="Scegli cosa aggiornare"
          >
            <button
              type="button"
              className={`scope-switch__btn ${scope === "train" ? "is-active" : ""}`}
              aria-pressed={scope === "train"}
              onClick={() => setScope("train")}
            >
              <TrainFront size={15} aria-hidden="true" />
              Treno {train.number}
            </button>
            <button
              type="button"
              className={`scope-switch__btn ${scope === "route" ? "is-active" : ""}`}
              aria-pressed={scope === "route"}
              onClick={() => setScope("route")}
            >
              <Route size={15} aria-hidden="true" />
              Tratta {routeLabel}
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
          quickReportsDisabled={quickReportsDisabled}
          quickReportCounts={quickReportCounts}
          conductorUnlocked={conductorUnlocked}
          levelInfo={levelInfo}
        />

        <section className="thread" aria-labelledby="thread-title">
          <div className="thread-head">
            <div>
              <span className="section-kicker">{threadTitle}</span>
              <h2 id="thread-title">
                {comments.length === 0
                  ? "Ancora nessun aggiornamento"
                  : comments.length === 1
                    ? "1 aggiornamento"
                    : `${comments.length} aggiornamenti`}
              </h2>
              <p className="thread-subtitle">{scopeSubtitle}</p>
            </div>
            <button
              type="button"
              className="icon-button icon-button--soft"
              onClick={onOpenInfo}
              aria-label="Come funzionano ordinamento, voti e moderazione"
            >
              <Info size={18} />
            </button>
          </div>

          <div className="thread-rule">
            <span>
              <Pin size={12} aria-hidden="true" />
              Capotreno in cima
            </span>
            <span className="thread-rule__sep" aria-hidden="true">
              ·
            </span>
            <span>
              <ArrowUpDown size={12} aria-hidden="true" />
              Priorità: punteggio + livello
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
                    authorName={isOwn ? profile.name : comment.authorName || "Utente"}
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
                Fine del thread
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
                  ? "Nessun aggiornamento per questo treno"
                  : "Nessun aggiornamento per questa tratta"}
              </h3>
              <p>
                Usa un messaggio rapido, un quick report o scrivi tu il primo.
              </p>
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
