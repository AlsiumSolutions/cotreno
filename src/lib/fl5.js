export const FL5_LINE = {
  id: "fl5-lazio",
  label: "FL5 Lazio",
  shortLabel: "FL5",
};

export const FL5_ROUTE = {
  id: "fl5-lazio",
  label: "FL5 Lazio",
  shortLabel: "FL5",
  from: "Roma Termini",
  to: "Civitavecchia",
};

export const FL5_STATIONS = [
  {
    code: "08409",
    queryId: "it-trenitalia_08409:station",
    name: "Roma Termini",
  },
  {
    code: "08408",
    queryId: "it-trenitalia_08408:station",
    name: "Roma Tuscolana",
  },
  {
    code: "08406",
    queryId: "it-trenitalia_08406:station",
    name: "Roma Ostiense",
  },
  {
    code: "08405",
    queryId: "it-trenitalia_08405:station",
    name: "Roma Trastevere",
  },
  {
    code: "08323",
    queryId: "it-trenitalia_08323:station",
    name: "Roma San Pietro",
  },
  {
    code: "08025",
    queryId: "it-trenitalia_08025",
    name: "Roma Aurelia",
  },
  {
    code: "08020",
    queryId: "it-trenitalia_08020",
    name: "Maccarese-Fregene",
  },
  {
    code: "08019",
    queryId: "it-trenitalia_08019",
    name: "Torre in Pietra-Palidoro",
  },
  {
    code: "08021",
    queryId: "it-trenitalia_08021:station",
    name: "Ladispoli-Cerveteri",
  },
  {
    code: "08022",
    queryId: "it-trenitalia_08022",
    name: "Marina di Cerveteri",
  },
  {
    code: "08016",
    queryId: "it-trenitalia_08016",
    name: "Santa Severa",
  },
  {
    code: "08015",
    queryId: "it-trenitalia_08015",
    name: "Santa Marinella",
  },
  {
    code: "08010",
    queryId: "it-trenitalia_08010:station",
    name: "Civitavecchia",
  },
];

export const DEFAULT_STATION_ID = FL5_STATIONS[0].queryId;

const STATION_BY_QUERY_ID = new Map(
  FL5_STATIONS.map((station) => [station.queryId, station]),
);
const STATION_BY_CODE = new Map(
  FL5_STATIONS.map((station) => [station.code, station]),
);
const FL5_ROMAN_ENDPOINTS = new Set(["ROMA TERMINI", "ROMA TIBURTINA"]);
const API_BASE = "https://api.transitous.org/api/v1";

export function getFl5Station(stationIdOrCode) {
  if (STATION_BY_QUERY_ID.has(stationIdOrCode)) {
    return STATION_BY_QUERY_ID.get(stationIdOrCode);
  }
  return STATION_BY_CODE.get(stationIdOrCode) ?? null;
}

export function getFl5StationByCode(code) {
  return STATION_BY_CODE.get(String(code)) ?? null;
}

function stopCode(stopId) {
  const match = String(stopId ?? "").match(/it-trenitalia_(\d+)/);
  return match?.[1] ?? null;
}

export function stationDisplayName(stop) {
  const code = stopCode(stop?.parentId || stop?.stopId);
  const known = code ? getFl5StationByCode(code) : null;
  if (known) return known.name;

  const raw = String(stop?.name ?? "").trim();
  if (!raw) return "—";
  return raw
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function isFl5StopTime(stopTime) {
  if (!stopTime || stopTime.mode !== "REGIONAL_RAIL") return false;
  const from = String(stopTime.tripFrom?.name ?? "").toUpperCase();
  const to = String(stopTime.tripTo?.name ?? "").toUpperCase();
  return (
    (from === "CIVITAVECCHIA" && FL5_ROMAN_ENDPOINTS.has(to)) ||
    (FL5_ROMAN_ENDPOINTS.has(from) && to === "CIVITAVECCHIA")
  );
}

export function isFl5TripLeg(leg) {
  if (!leg) return false;
  const from = String(leg.from?.name ?? leg.tripFrom ?? "").toUpperCase();
  const to = String(leg.to?.name ?? leg.tripTo ?? "").toUpperCase();
  if (!from || !to || from === to) return false;
  return (
    (from === "CIVITAVECCHIA" && FL5_ROMAN_ENDPOINTS.has(to)) ||
    (FL5_ROMAN_ENDPOINTS.has(from) && to === "CIVITAVECCHIA")
  );
}

function delayMinutes(actual, scheduled) {
  const actualTime = new Date(actual).getTime();
  const scheduledTime = new Date(scheduled).getTime();
  if (!Number.isFinite(actualTime) || !Number.isFinite(scheduledTime)) return 0;
  return Math.max(0, Math.round((actualTime - scheduledTime) / 60_000));
}

function normalizeBoardEntry(stopTime, station) {
  const scheduledDeparture = stopTime.place?.scheduledDeparture ?? null;
  const departure =
    stopTime.place?.departure ?? stopTime.place?.scheduledDeparture ?? null;
  const cancelled = Boolean(stopTime.cancelled || stopTime.tripCancelled);
  const hasRealtime =
    Boolean(stopTime.realTime) ||
    (stopTime.place?.departureTimestampReason &&
      stopTime.place.departureTimestampReason !== "NO_RT_DATA");

  return {
    tripId: stopTime.tripId,
    number: stopTime.tripShortName ?? stopTime.displayName ?? "",
    boardStationId: station.queryId,
    boardStationName: station.name,
    scheduledDeparture,
    departure,
    hasRealtime,
    cancelled,
    delayMin: delayMinutes(departure, scheduledDeparture),
    sortTime: new Date(scheduledDeparture ?? departure).getTime() || 0,
    realtimeSource: stopTime.place?.departureTimestampReason ?? null,
  };
}

/**
 * Legge il tabellone Transitous di una stazione FL5 e restituisce solo le corse
 * regionali Roma Termini/Tiburtina ↔ Civitavecchia, ordinate per partenza.
 */
export async function fetchFl5Board(stationId, { signal, limit = 8 } = {}) {
  const station = getFl5Station(stationId) ?? getFl5Station(DEFAULT_STATION_ID);
  const url = new URL(`${API_BASE}/stoptimes`);
  url.searchParams.set("stopId", station.queryId);
  url.searchParams.set("n", "100");

  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Transitous HTTP ${response.status}`);
  }
  const payload = await response.json();
  const byTrip = new Map();

  for (const stopTime of payload.stopTimes ?? []) {
    if (!isFl5StopTime(stopTime) || byTrip.has(stopTime.tripId)) continue;
    byTrip.set(stopTime.tripId, normalizeBoardEntry(stopTime, station));
  }

  return [...byTrip.values()]
    .sort((a, b) => a.sortTime - b.sortTime)
    .slice(0, limit);
}

function stopTimeOf(stop) {
  return (
    stop?.departure ??
    stop?.arrival ??
    stop?.scheduledDeparture ??
    stop?.scheduledArrival ??
    null
  );
}

function buildStops(leg) {
  const rawStops = [
    leg.from,
    ...(Array.isArray(leg.intermediateStops) ? leg.intermediateStops : []),
    leg.to,
  ].filter(Boolean);
  const times = rawStops.map((stop) =>
    new Date(stopTimeOf(stop) ?? 0).getTime(),
  );
  const validTimes = times.filter((time) => Number.isFinite(time) && time > 0);
  const first = validTimes[0] ?? 0;
  const last = validTimes.at(-1) ?? first;
  const span = Math.max(1, last - first);

  return rawStops.map((stop, index) => {
    const time = stopTimeOf(stop);
    const timestamp = new Date(time ?? 0).getTime();
    return {
      name: stationDisplayName(stop),
      stopId: stop.stopId ?? null,
      time,
      fraction: Math.max(
        0,
        Math.min(1, (Number.isFinite(timestamp) ? timestamp - first : 0) / span),
      ),
      cancelled: Boolean(stop.cancelled),
    };
  });
}

function tripStatus(leg, entry, now = Date.now()) {
  if (leg.cancelled || entry?.cancelled) return "soppresso";
  const departure = new Date(
    leg.from?.departure ?? leg.from?.scheduledDeparture ?? 0,
  ).getTime();
  const arrival = new Date(
    leg.to?.arrival ?? leg.to?.scheduledArrival ?? 0,
  ).getTime();
  if (Number.isFinite(departure) && now < departure) return "in-partenza";
  if (Number.isFinite(arrival) && now < arrival) return "in-viaggio";
  return "arrivato";
}

function tripProgress(leg, entry, now = Date.now()) {
  if (leg.cancelled || entry?.cancelled) return 0;
  const start = new Date(
    leg.from?.departure ?? leg.from?.scheduledDeparture ?? 0,
  ).getTime();
  const end = new Date(
    leg.to?.arrival ?? leg.to?.scheduledArrival ?? 0,
  ).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.max(0, Math.min(1, (now - start) / (end - start)));
}

function nextStopName(stops, progress) {
  return stops.find((stop) => stop.fraction > progress)?.name ?? null;
}

/**
 * Converte un trip Transitous nel formato treno usato dall'app.
 */
export function normalizeFl5Trip(
  leg,
  entry,
  { routeId = FL5_ROUTE.id, now = Date.now() } = {},
) {
  const stops = buildStops(leg);
  const progress = tripProgress(leg, entry, now);
  const departure =
    leg.from?.departure ?? leg.from?.scheduledDeparture ?? entry?.departure;
  const scheduledDeparture =
    leg.from?.scheduledDeparture ?? entry?.scheduledDeparture;
  const arrival = leg.to?.arrival ?? leg.to?.scheduledArrival ?? null;
  const hasRealtime =
    Boolean(leg.realTime) ||
    Boolean(entry?.hasRealtime) ||
    (leg.from?.departureTimestampReason &&
      leg.from.departureTimestampReason !== "NO_RT_DATA");

  return {
    id: leg.tripId,
    tripId: leg.tripId,
    number: leg.tripShortName || entry?.number || "",
    category: "FL5",
    categoryName: "Lazio",
    routeId,
    from: stationDisplayName(leg.from),
    to: stationDisplayName(leg.to),
    origin: stationDisplayName(leg.from),
    destination: stationDisplayName(leg.to),
    departure,
    scheduledDeparture,
    arrival,
    status: tripStatus(leg, entry, now),
    delayMin: entry
      ? entry.delayMin
      : delayMinutes(departure, scheduledDeparture),
    hasRealtime,
    progress,
    stops,
    nextStop: nextStopName(stops, progress),
    updatedAt: new Date().toISOString(),
    detailsLoaded: true,
    serviceType: leg.routeLongName ?? "Regionale",
  };
}

export async function fetchFl5Trip(tripId, { signal } = {}) {
  const url = new URL(`${API_BASE}/trip`);
  url.searchParams.set("tripId", tripId);
  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Transitous HTTP ${response.status}`);
  }
  const payload = await response.json();
  return payload.legs?.[0] ?? null;
}

/**
 * Vista del treno per un tabellone di stazione: la partenza mostrata è quella
 * dalla stazione selezionata, mentre l'arrivo è quello finale del viaggio.
 */
export function toBoardTrain(train, entry, station) {
  return {
    ...train,
    from: station.name,
    departure: entry.departure,
    scheduledDeparture: entry.scheduledDeparture,
    delayMin: entry.delayMin,
    hasRealtime: entry.hasRealtime,
    status: entry.cancelled ? "soppresso" : train.status,
    boardStationId: station.queryId,
    boardStationName: station.name,
    boardScheduledDeparture: entry.scheduledDeparture,
    boardDeparture: entry.departure,
    originalFrom: train.from,
  };
}
