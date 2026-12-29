import { normalizeSearch } from "./format.js";
import { delayMinutes } from "./fl5.js";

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

/**
 * Vista del treno fino alla destinazione scelta nel filtro "Arrivo".
 * L'orario e il ritardo mostrati sono quelli di arrivo alla fermata selezionata.
 */
export function trainWithDestination(train, destinationName, now = Date.now()) {
  const destination = String(destinationName ?? "").trim();
  if (!train || !destination || destination === train.to) return train;

  const stop = (train.stops ?? []).find((item) => item?.name === destination);
  if (!stop) return train;

  const arrival = stop.arrival ?? stop.scheduledArrival ?? stop.time ?? null;
  if (!arrival) return train;

  const arrivalDelayMin = delayMinutes(stop.arrival, stop.scheduledArrival);
  const arrivalHasRealtime =
    Boolean(stop.arrivalHasRealtime) ||
    Boolean(
      stop.arrival &&
        stop.scheduledArrival &&
        stop.arrival !== stop.scheduledArrival,
    );
  const departureTime = new Date(
    train.departure ?? train.scheduledDeparture ?? 0,
  ).getTime();
  const arrivalTime = new Date(arrival).getTime();
  if (!Number.isFinite(departureTime) || !Number.isFinite(arrivalTime)) {
    return {
      ...train,
      to: destination,
      arrival,
      scheduledArrival: stop.scheduledArrival ?? null,
      arrivalDelayMin,
    };
  }

  const view = {
    ...train,
    to: destination,
    arrival,
    scheduledArrival: stop.scheduledArrival ?? null,
    arrivalDelayMin,
  };
  if (arrivalTime <= departureTime) {
    if (view.status === "arrivato") {
      view.delayMin = arrivalDelayMin;
      view.hasRealtime = arrivalHasRealtime;
    }
    return view;
  }

  view.progress = Math.max(
    0,
    Math.min(1, (now - departureTime) / (arrivalTime - departureTime)),
  );
  if (train.status !== "soppresso") {
    view.status =
      now < departureTime
        ? "in-partenza"
        : now < arrivalTime
          ? "in-viaggio"
          : "arrivato";
  }
  if (view.status === "arrivato") {
    view.delayMin = arrivalDelayMin;
    view.hasRealtime = arrivalHasRealtime;
  }
  return view;
}
