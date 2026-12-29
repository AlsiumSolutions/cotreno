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
  return [...trains].sort(
    (a, b) =>
      new Date(a.departure).getTime() - new Date(b.departure).getTime(),
  );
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

export function stopNamesAfterDeparture(train) {
  const departure = new Date(train?.departure ?? 0).getTime();
  if (!Number.isFinite(departure)) return [];
  return (train.stops ?? [])
    .filter(
      (stop) =>
        stop?.name && new Date(stop.time ?? 0).getTime() > departure,
    )
    .map((stop) => stop.name);
}
