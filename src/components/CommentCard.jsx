import { ArrowDown, ArrowUp, Flag, Pin, TrainFront } from "lucide-react";
import { useTranslation } from "react-i18next";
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
  const { t, i18n } = useTranslation();
  const score = scoreOf(comment);
  const scoreLabel = score > 0 ? `+${score}` : `${score}`;
  const spamReports = Number(comment.spamReports) || 0;
  const authorHref = comment.authorId
    ? isOwn
      ? "#/profilo"
      : `#/utente/${encodeURIComponent(comment.authorId)}`
    : null;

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
          {t("comment.pinned")}
        </div>
      )}

      <div className="comment-head">
        {authorHref ? (
          <a
            href={authorHref}
            className="avatar comment-avatar-link"
            style={{ backgroundColor: avatarColor(authorName) }}
            aria-hidden="true"
            tabIndex={-1}
          >
            {initials(authorName)}
          </a>
        ) : (
          <span
            className="avatar"
            style={{ backgroundColor: avatarColor(authorName) }}
            aria-hidden="true"
          >
            {initials(authorName)}
          </span>
        )}
        <div className="comment-who">
          <div className="comment-name-row">
            <strong>
              {authorHref ? (
                <a
                  href={authorHref}
                  className="comment-author-link"
                  aria-label={t("comment.openProfile", {
                    name: authorName,
                  })}
                >
                  {authorName}
                </a>
              ) : (
                authorName
              )}
            </strong>
            {isOwn && <span className="badge-you">{t("comment.you")}</span>}
            {comment.isConductor && (
              <span className="badge-conductor">
                <TrainFront size={12} aria-hidden="true" />
                {t("roles.conductor")}
              </span>
            )}
            <span
              className="level-badge"
              title={t("common.level", { level })}
            >
              {t("common.levelShort", { level })}
            </span>
          </div>
          <div className="comment-meta-row">
            <time
              className="comment-time"
              dateTime={comment.createdAt}
              title={formatFullDate(comment.createdAt, i18n.language)}
            >
              {timeAgo(comment.createdAt, i18n.language)}
            </time>
            {!isOwn && onReportSpam && (
              <button
                type="button"
                className="spam-report-btn"
                onClick={() => onReportSpam(comment.id)}
                title={t("comment.reportSpamTitle", {
                  count: spamReports,
                  threshold: SPAM_REPORT_THRESHOLD,
                })}
                aria-label={t("comment.reportSpamAria", {
                  count: spamReports,
                  threshold: SPAM_REPORT_THRESHOLD,
                })}
              >
                <Flag size={11} aria-hidden="true" />
                {spamReports > 0
                  ? `${spamReports}/${SPAM_REPORT_THRESHOLD}`
                  : t("comment.reportSpam")}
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
          aria-label={t("comment.voteGroupAria", { name: authorName })}
        >
          <button
            type="button"
            className={`vote-btn vote-btn--up ${comment.userVote === 1 ? "is-active" : ""}`}
            onClick={() => onVote(comment.id, 1)}
            aria-pressed={comment.userVote === 1}
            aria-label={
              isOwn
                ? t("comment.ownVoteAria")
                : t("comment.upvoteAria", { count: comment.upvotes })
            }
            title={isOwn ? t("comment.ownVoteTitle") : t("comment.upvoteTitle")}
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
                ? t("comment.ownVoteAria")
                : t("comment.downvoteAria", { count: comment.downvotes })
            }
            title={
              isOwn ? t("comment.ownVoteTitle") : t("comment.downvoteTitle")
            }
            disabled={isOwn}
          >
            <ArrowDown size={15} strokeWidth={2.6} aria-hidden="true" />
            <span>{comment.downvotes}</span>
          </button>
        </div>
        <span className="comment-score">
          {t("comment.score")} <strong>{scoreLabel}</strong>
        </span>
      </div>
    </article>
  );
}
