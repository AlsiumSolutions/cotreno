import { normalizeSearch } from "./format.js";

export function scoreOf(comment) {
  return comment.upvotes - comment.downvotes;
}

export function statusKey(train) {
  if (train.status === "soppresso") return "status.cancelled";
  if (train.status === "arrivato") return "status.arrived";
  return train.status === "in-partenza" ? "status.departing" : "status.inTransit";
}

/** I messaggi del thread seguono l'ordine di invio, dal più vecchio. */
export function sortComments(comments) {
  return [...comments].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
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
    const order = {
      "in-viaggio": 0,
      "in-partenza": 1,
      soppresso: 2,
      arrivato: 3,
    };
    const aOrder = order[a.status] ?? 1;
    const bOrder = order[b.status] ?? 1;
    if (aOrder !== bOrder) return aOrder - bOrder;

    if (a.status === "in-viaggio") {
      const delayDiff = b.delayMin - a.delayMin;
      if (delayDiff !== 0) return delayDiff;
    }

    if (a.status === "arrivato") {
      return new Date(b.departure).getTime() - new Date(a.departure).getTime();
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
