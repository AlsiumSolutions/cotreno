import { XP_RULES } from "./levels.js";
import { isCommentHidden } from "./spam.js";

export function getAllComments(state) {
  const trainComments = (state.trains ?? []).flatMap(
    (train) => train.comments ?? [],
  );
  const routeComments = Object.values(state.routeComments ?? {}).flat();
  return [...trainComments, ...routeComments].filter(
    (comment) => !isCommentHidden(comment),
  );
}

export function getAllQuickReports(state) {
  const trainReports = (state.trains ?? []).flatMap(
    (train) => train.reports ?? [],
  );
  const routeReports = Object.values(state.routeReports ?? {}).flat();
  return [...trainReports, ...routeReports];
}

export function getProfileStats(state) {
  const allComments = getAllComments(state);
  const allReports = getAllQuickReports(state);
  const ownComments = allComments.filter(
    (comment) => comment.authorId === "me",
  );
  const ownReports = allReports.filter((report) => report.authorId === "me");
  const upvotesReceived = ownComments.reduce(
    (total, comment) => total + (Number(comment.upvotes) || 0),
    0,
  );
  const downvotesReceived = ownComments.reduce(
    (total, comment) => total + (Number(comment.downvotes) || 0),
    0,
  );

  return {
    allComments: allComments.length,
    allQuickReports: allReports.length,
    ownComments: ownComments.length,
    textComments: ownComments.length,
    quickReports: ownReports.length,
    upvotesReceived,
    downvotesReceived,
    upvotesGiven: allComments.filter((comment) => comment.userVote === 1).length,
    downvotesGiven: allComments.filter((comment) => comment.userVote === -1).length,
    conductorPosts: ownComments.filter((comment) => comment.isConductor).length,
  };
}

export function calculateXpFromContributions(stats) {
  return (
    stats.textComments * XP_RULES.comment +
    stats.quickReports * XP_RULES.quickReport +
    stats.upvotesReceived * XP_RULES.upvoteReceived +
    stats.upvotesGiven * XP_RULES.upvoteGiven
  );
}
