import {
  Ban,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Star,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatRelativeDay, formatTime, minutesUntil } from "../lib/format";
import { statusKey } from "../lib/thread";

export default function TrainCard({
  train,
  commentCount,
  isFavorite,
  onToggleFavorite,
}) {
  const { t, i18n } = useTranslation();
  const delayed = train.delayMin > 0;
  const isCancelled = train.status === "soppresso";
  const progress = Math.max(0, Math.min(1, train.progress));
  const minutesToDeparture = minutesUntil(train.departure);
  const departureNote =
    train.status === "in-partenza" && minutesToDeparture > 0
      ? minutesToDeparture >= 60
        ? t("trainCard.departureInLong", {
            duration: t("train.durationHoursMinutes", {
              hours: Math.floor(minutesToDeparture / 60),
              minutes: String(minutesToDeparture % 60).padStart(2, "0"),
            }),
          })
        : t("trainCard.departureIn", { count: minutesToDeparture })
      : "";
  const departureDayLabel = formatRelativeDay(train.departure, i18n.language);
  const arrivalDayLabel = formatRelativeDay(train.arrival, i18n.language);

  return (
    <article
      className={`train-card ${delayed ? "is-delayed" : ""} ${
        isCancelled ? "is-cancelled" : ""
      }`}
    >
      <a
        className="train-card__link"
        href={`#/treno/${train.id}`}
        aria-label={t("trainCard.openThreadAria", {
          category: train.category,
          number: train.number,
          from: train.from,
          to: train.to,
        })}
      >
        <div className="train-card__top">
          <div className="train-identity">
            <span className={`type-badge type-badge--${train.category.toLowerCase()}`}>
              {train.category}
            </span>
            <span className="train-number">{train.number}</span>
            <span className="train-category">{train.categoryName}</span>
          </div>
          <span className={`status-pill status-pill--${train.status}`}>
            <span className="status-dot" aria-hidden="true" />
            {t(statusKey(train))}
          </span>
        </div>

        <div className="train-route">
          <div className="train-route__station">
            <span className="train-route__time">
              {formatTime(train.departure, i18n.language)}
            </span>
            {departureDayLabel && (
              <span className="train-route__day">{departureDayLabel}</span>
            )}
            <span className="train-route__name">{train.from}</span>
          </div>

          <div className="train-route__middle" aria-hidden="true">
            {isCancelled ? (
              <span className="mini-track mini-track--cancelled" />
            ) : (
              <div className="mini-track">
                <span
                  className="mini-track__fill"
                  style={{ width: `${progress * 100}%` }}
                />
                <span
                  className="mini-track__marker"
                  style={{ left: `${progress * 100}%` }}
                />
              </div>
            )}
          </div>

          <div className="train-route__station train-route__station--end">
            <span className="train-route__time">
              {formatTime(train.arrival, i18n.language)}
            </span>
            {arrivalDayLabel && (
              <span className="train-route__day">{arrivalDayLabel}</span>
            )}
            <span className="train-route__name">{train.to}</span>
          </div>
        </div>

        {departureNote && (
          <p className="train-card__departure">{departureNote}</p>
        )}

        <div className="train-card__meta">
          {isCancelled ? (
            <span className="danger-chip">
              <Ban size={12} aria-hidden="true" />
              {t("status.cancelled")}
            </span>
          ) : delayed ? (
            <span className="delay-chip">
              <Clock size={12} aria-hidden="true" />
              {t("trainCard.delayChip", { minutes: train.delayMin })}
            </span>
          ) : (
            <span
              className={train.hasRealtime ? "ok-chip" : "scheduled-chip"}
            >
              {train.hasRealtime ? (
                <Check size={12} aria-hidden="true" />
              ) : (
                <Clock size={12} aria-hidden="true" />
              )}
              {train.hasRealtime
                ? t("status.onTime")
                : t("train.scheduledChip")}
            </span>
          )}
          {train.platform && train.platform !== "—" && (
            <span className="meta-item">
              <MapPin size={13} aria-hidden="true" />
              {t("trainCard.platformShort", { platform: train.platform })}
            </span>
          )}
          <span className="meta-item">
            <MessageCircle size={13} aria-hidden="true" />
            {commentCount ?? train.comments.length}
          </span>
        </div>
      </a>

      <button
        type="button"
        className={`favorite-toggle ${isFavorite ? "is-active" : ""}`}
        onClick={() => onToggleFavorite(train.id)}
        aria-label={
          isFavorite
            ? t("trainCard.removeFavoriteAria", {
                category: train.category,
                number: train.number,
              })
            : t("trainCard.addFavoriteAria", {
                category: train.category,
                number: train.number,
              })
        }
        aria-pressed={isFavorite}
        title={
          isFavorite
            ? t("trainCard.removeFavoriteTitle")
            : t("trainCard.addFavoriteTitle")
        }
      >
        <Star
          size={18}
          strokeWidth={2}
          fill={isFavorite ? "currentColor" : "none"}
        />
      </button>
    </article>
  );
}
