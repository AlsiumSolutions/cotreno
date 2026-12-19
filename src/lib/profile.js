import { XP_RULES } from "./levels.js";
import { isCommentHidden } from "./spam.js";
import { isReportActive } from "./quickReports.js";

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

export function getUserStats(state, userId) {
  const comments = getAllComments(state);
  const reports = getAllQuickReports(state);
  const userComments = comments.filter((comment) => comment.authorId === userId);
  const userReports = reports.filter((report) => report.authorId === userId);

  return {
    comments: userComments.length,
    reports: userReports.length,
    activeReports: userReports.filter(isReportActive).length,
    upvotesReceived: userComments.reduce(
      (total, comment) => total + (Number(comment.upvotes) || 0),
      0,
    ),
    upvotesGiven:
      userId === "me"
        ? comments.filter((comment) => comment.userVote === 1).length
        : null,
  };
}

function reportContext(report, context) {
  return {
    ...report,
    ...context,
    replacementReportType: null,
  };
}

/**
 * Ultime segnalazioni di un utente, incluse quelle sostituite da una nuova
 * segnalazione dello stesso tipo. Le segnalazioni non sono eliminate.
 */
export function getRecentReportsForUser(state, userId, limit = 20) {
  const items = [];

  for (const train of state.trains ?? []) {
    const scopeLabel = [train.category, train.number].filter(Boolean).join(" ");
    const scopeDetail =
      train.origin && train.destination
        ? `${train.origin} → ${train.destination}`
        : [train.from, train.to].filter(Boolean).join(" → ");
    for (const report of train.reports ?? []) {
      if (report.authorId !== userId) continue;
      const replacement = report.replacedBy
        ? (train.reports ?? []).find((item) => item.id === report.replacedBy)
        : null;
      items.push({
        ...reportContext(report, {
          scopeType: "train",
          scopeId: train.id,
          scopeLabel,
          scopeDetail,
          trainId: train.id,
        }),
        replacementReportType: replacement?.reportType ?? null,
      });
    }
  }

  for (const [routeId, reports] of Object.entries(state.routeReports ?? {})) {
    const route = (state.routes ?? []).find((item) => item.id === routeId);
    for (const report of reports ?? []) {
      if (report.authorId !== userId) continue;
      const replacement = report.replacedBy
        ? reports.find((item) => item.id === report.replacedBy)
        : null;
      items.push({
        ...reportContext(report, {
          scopeType: "route",
          scopeId: routeId,
          scopeLabel: route?.label ?? routeId,
          scopeDetail: route?.shortLabel ?? "",
        }),
        replacementReportType: replacement?.reportType ?? null,
      });
    }
  }

  return items
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, limit);
}

export function findUserRecord(state, userId) {
  if (!userId) return null;
  if (userId === "me") {
    return {
      id: "me",
      name: state.profile?.name || "Marta Ricci",
      level: null,
      isCurrent: true,
    };
  }

  const listed = (state.users ?? []).find((user) => user.id === userId);
  if (listed) {
    return { ...listed, isCurrent: false };
  }

  const comment = getAllComments(state).find(
    (item) => item.authorId === userId,
  );
  if (comment) {
    return {
      id: userId,
      name: comment.authorName || "Utente",
      level: comment.authorLevel || 1,
      isCurrent: false,
    };
  }

  const report = getAllQuickReports(state).find(
    (item) => item.authorId === userId,
  );
  if (report) {
    return {
      id: userId,
      name: report.authorName || "Utente",
      level: report.authorLevel || 1,
      isCurrent: false,
    };
  }

  return null;
}

export function calculateXpFromContributions(stats) {
  return (
    stats.textComments * XP_RULES.comment +
    stats.quickReports * XP_RULES.quickReport +
    stats.upvotesReceived * XP_RULES.upvoteReceived +
    stats.upvotesGiven * XP_RULES.upvoteGiven
  );
}
