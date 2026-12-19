import {
  Ban,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Star,
} from "lucide-react";
import { formatTime, minutesUntil } from "../lib/format";
import { statusLabel } from "../lib/thread";

export default function TrainCard({
  train,
  commentCount,
  isFavorite,
  onToggleFavorite,
}) {
  const delayed = train.delayMin > 0;
  const isCancelled = train.status === "soppresso";
  const progress = Math.max(0, Math.min(1, train.progress));
  const minutesToDeparture = minutesUntil(train.departure);
  const departureNote =
    train.status === "in-partenza" && minutesToDeparture > 0
      ? `Partenza tra ${minutesToDeparture} min`
      : "";

  return (
    <article
      className={`train-card ${delayed ? "is-delayed" : ""} ${
        isCancelled ? "is-cancelled" : ""
      }`}
    >
      <a
        className="train-card__link"
        href={`#/treno/${train.id}`}
        aria-label={`Apri il thread di ${train.categoryName} ${train.number}, da ${train.from} a ${train.to}`}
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
            {statusLabel(train)}
          </span>
        </div>

        <div className="train-route">
          <div className="train-route__station">
            <span className="train-route__time">{formatTime(train.departure)}</span>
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
            <span className="train-route__time">{formatTime(train.arrival)}</span>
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
              Soppresso
            </span>
          ) : delayed ? (
            <span className="delay-chip">
              <Clock size={12} aria-hidden="true" />
              +{train.delayMin} min
            </span>
          ) : (
            <span className="ok-chip">
              <Check size={12} aria-hidden="true" />
              In orario
            </span>
          )}
          {train.platform && train.platform !== "—" && (
            <span className="meta-item">
              <MapPin size={13} aria-hidden="true" />
              Bin. {train.platform}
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
            ? `Rimuovi ${train.categoryName} ${train.number} dai seguiti`
            : `Segui ${train.categoryName} ${train.number}`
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
    </article>
  );
}
