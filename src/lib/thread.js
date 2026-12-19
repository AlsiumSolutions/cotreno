import { normalizeSearch } from "./format.js";

export function scoreOf(comment) {
  return comment.upvotes - comment.downvotes;
}

export function statusKey(train) {
  if (train.status === "soppresso") return "status.cancelled";
  if (train.status === "arrivato") return "status.arrived";
  return train.status === "in-partenza" ? "status.departing" : "status.inTransit";
}

export function commentLevel(comment, ownLevel = 1) {
  if (comment.authorId === "me") return Math.max(1, ownLevel || 1);
  return Math.max(1, comment.authorLevel || 1);
}

export function priorityOf(comment, ownLevel = 1) {
  return scoreOf(comment) + commentLevel(comment, ownLevel);
}

/**
 * Regole del thread:
 * 1. i post dei capotreno sono sempre in cima (tra loro, il più recente prima);
 * 2. gli altri commenti sono ordinati per priorità: (upvote - downvote) + livello;
 * 3. a parità di priorità contano punteggio, livello e poi il più recente.
 */
export function sortComments(comments, ownLevel = 1) {
  return [...comments].sort((a, b) => {
    if (a.isConductor !== b.isConductor) {
      return a.isConductor ? -1 : 1;
    }

    if (a.isConductor && b.isConductor) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    const priorityDiff = priorityOf(b, ownLevel) - priorityOf(a, ownLevel);
    if (priorityDiff !== 0) return priorityDiff;

    const scoreDiff = scoreOf(b) - scoreOf(a);
    if (scoreDiff !== 0) return scoreDiff;

    const levelDiff = commentLevel(b, ownLevel) - commentLevel(a, ownLevel);
    if (levelDiff !== 0) return levelDiff;

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function latestConductor(comments) {
  return (
    comments
      .filter((comment) => comment.isConductor)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0] ?? null
  );
}

export function sortTrainsForBoard(trains) {
  return [...trains].sort((a, b) => {
    const order = { "in-viaggio": 0, "in-partenza": 1, soppresso: 2 };
    const aOrder = order[a.status] ?? 1;
    const bOrder = order[b.status] ?? 1;
    if (aOrder !== bOrder) return aOrder - bOrder;

    if (a.status === "in-viaggio") {
      const delayDiff = b.delayMin - a.delayMin;
      if (delayDiff !== 0) return delayDiff;
    }

    return new Date(a.departure).getTime() - new Date(b.departure).getTime();
  });
}

export function trainMatchesSearch(train, query) {
  const needle = normalizeSearch(query).trim();
  if (!needle) return true;

  const haystack = normalizeSearch(
    [
      train.category,
      train.categoryName,
      train.number,
      train.from,
      train.to,
      train.nextStop ?? "",
      ...(train.stops ?? []).map((stop) => stop.name),
    ].join(" "),
  );

  return needle
    .split(/\s+/)
    .every((token) => haystack.includes(token));
}
