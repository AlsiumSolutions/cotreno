import { ArrowDown, ArrowUp, Flag, Pin, TrainFront } from "lucide-react";
import {
  avatarColor,
  formatFullDate,
  initials,
  timeAgo,
} from "../lib/format";
import { SPAM_REPORT_THRESHOLD } from "../lib/spam";
import { scoreOf } from "../lib/thread";

export default function CommentCard({
  comment,
  authorName,
  isOwn,
  level,
  highlighted,
  onVote,
  onReportSpam,
}) {
  const score = scoreOf(comment);
  const scoreLabel = score > 0 ? `+${score}` : `${score}`;
  const spamReports = Number(comment.spamReports) || 0;

  return (
    <article
      id={`comment-${comment.id}`}
      className={`comment-card ${comment.isConductor ? "comment-card--conductor" : ""} ${
        highlighted ? "is-highlighted" : ""
      }`}
    >
      {comment.isConductor && (
        <div className="comment-pin">
          <Pin size={12} aria-hidden="true" />
          Fissato in cima al thread
        </div>
      )}

      <div className="comment-head">
        <span
          className="avatar"
          style={{ backgroundColor: avatarColor(authorName) }}
          aria-hidden="true"
        >
          {initials(authorName)}
        </span>
        <div className="comment-who">
          <div className="comment-name-row">
            <strong>{authorName}</strong>
            {isOwn && <span className="badge-you">Tu</span>}
            {comment.isConductor && (
              <span className="badge-conductor">
                <TrainFront size={12} aria-hidden="true" />
                Capotreno
              </span>
            )}
            <span className="level-badge" title={`Livello ${level}`}>
              Lv. {level}
            </span>
          </div>
          <div className="comment-meta-row">
            <time
              className="comment-time"
              dateTime={comment.createdAt}
              title={formatFullDate(comment.createdAt)}
            >
              {timeAgo(comment.createdAt)}
            </time>
            {!isOwn && onReportSpam && (
              <button
                type="button"
                className="spam-report-btn"
                onClick={() => onReportSpam(comment.id)}
                title={`Segnala come spam (${spamReports}/${SPAM_REPORT_THRESHOLD})`}
                aria-label={`Segnala come spam. ${spamReports} segnalazioni su ${SPAM_REPORT_THRESHOLD}.`}
              >
                <Flag size={11} aria-hidden="true" />
                {spamReports > 0
                  ? `${spamReports}/${SPAM_REPORT_THRESHOLD}`
                  : "Segnala spam"}
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="comment-text">{comment.content}</p>

      <div className="comment-footer">
        <div
          className={`vote-group ${isOwn ? "vote-group--disabled" : ""}`}
          role="group"
          aria-label={`Vota il commento di ${authorName}`}
        >
          <button
            type="button"
            className={`vote-btn vote-btn--up ${comment.userVote === 1 ? "is-active" : ""}`}
            onClick={() => onVote(comment.id, 1)}
            aria-pressed={comment.userVote === 1}
            aria-label={
              isOwn
                ? "Non puoi votare un tuo commento"
                : `Upvote: ${comment.upvotes} voti utili`
            }
            title={isOwn ? "Non puoi votare un tuo commento" : "Upvote: utile"}
            disabled={isOwn}
          >
            <ArrowUp size={15} strokeWidth={2.6} aria-hidden="true" />
            <span>{comment.upvotes}</span>
          </button>
          <button
            type="button"
            className={`vote-btn vote-btn--down ${comment.userVote === -1 ? "is-active" : ""}`}
            onClick={() => onVote(comment.id, -1)}
            aria-pressed={comment.userVote === -1}
            aria-label={
              isOwn
                ? "Non puoi votare un tuo commento"
                : `Downvote: ${comment.downvotes} voti non utili`
            }
            title={isOwn ? "Non puoi votare un tuo commento" : "Downvote: non utile"}
            disabled={isOwn}
          >
            <ArrowDown size={15} strokeWidth={2.6} aria-hidden="true" />
            <span>{comment.downvotes}</span>
          </button>
        </div>
        <span className="comment-score">
          Punteggio <strong>{scoreLabel}</strong>
        </span>
      </div>
    </article>
  );
}
