export const FL5_LINE = {
  id: "fl5-lazio",
  label: "FL5 Lazio",
  shortLabel: "FL5",
  category: "FL5",
  categoryName: "Lazio",
};

export const FL5_ROUTE = {
  id: "fl5-lazio",
  label: "FL5 Lazio",
  shortLabel: "FL5",
  from: "Roma Termini",
  to: "Civitavecchia",
  category: "FL5",
  categoryName: "Lazio",
};

export const TRIP_DETAILS_VERSION = 2;

const ROMA_PISA_ROUTE = {
  id: "roma-pisa",
  label: "Roma–Pisa",
  shortLabel: "Pisa",
  from: "Roma Termini",
  to: "Pisa Centrale",
  category: "REG",
  categoryName: "Roma–Pisa",
};

const ROMA_GROSSETO_ROUTE = {
  id: "roma-grosseto",
  label: "Roma–Grosseto",
  shortLabel: "Grosseto",
  from: "Roma Termini",
  to: "Grosseto",
  category: "REG",
  categoryName: "Roma–Grosseto",
};

export const RAIL_LINES = [
  FL5_ROUTE,
  ROMA_PISA_ROUTE,
  ROMA_GROSSETO_ROUTE,
];

const RAIL_LINE_BY_ID = new Map(
  RAIL_LINES.map((line) => [line.id, line]),
);

export const FL5_STATIONS = [
  {
    code: "08409",
    queryId: "it-trenitalia_08409:station",
    name: "Roma Termini",
  },
  {
    code: "08217",
    queryId: "it-trenitalia_08217:station",
    name: "Roma Tiburtina",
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
  {
    code: "06500",
    queryId: "it-trenitalia_06500:station",
    name: "Pisa Centrale",
  },
  {
    code: "06039",
    queryId: "it-trenitalia_06039:station",
    name: "Grosseto",
  },
];

export const DEFAULT_STATION_ID = FL5_STATIONS[0].queryId;

const STATION_BY_QUERY_ID = new Map(
  FL5_STATIONS.map((station) => [station.queryId, station]),
);
const STATION_BY_CODE = new Map(
  FL5_STATIONS.map((station) => [station.code, station]),
);
const ROMAN_ENDPOINTS = new Set([
  "ROMA TERMINI",
  "ROMA TIBURTINA",
  "ROMA TUSCOLANA",
]);
const FL5_LOCAL_ENDPOINTS = new Set([
  "CIVITAVECCHIA",
  "LADISPOLI-CERVETERI",
]);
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

function endpointName(value) {
  if (typeof value === "string") return value.trim().toUpperCase();
  return String(value?.name ?? "").trim().toUpperCase();
}

function isFl5Pair(from, to) {
  return (
    (FL5_LOCAL_ENDPOINTS.has(from) && ROMAN_ENDPOINTS.has(to)) ||
    (ROMAN_ENDPOINTS.has(from) && FL5_LOCAL_ENDPOINTS.has(to))
  );
}

/**
 * Riconosce le linee regionali che servono Ladispoli-Cerveteri: FL5 (incluse
 * le corse che terminano a Tiburtina/Tuscolana) e i regionali Roma–Pisa e
 * Roma–Grosseto.
 */
export function getRailLineForNames(fromValue, toValue) {
  const from = endpointName(fromValue);
  const to = endpointName(toValue);
  if (!from || !to || from === to) return null;
  if (isFl5Pair(from, to)) return FL5_ROUTE;
  if (
    (from === "PISA CENTRALE" && ROMAN_ENDPOINTS.has(to)) ||
    (ROMAN_ENDPOINTS.has(from) && to === "PISA CENTRALE")
  ) {
    return ROMA_PISA_ROUTE;
  }
  if (
    (from === "GROSSETO" && ROMAN_ENDPOINTS.has(to)) ||
    (ROMAN_ENDPOINTS.has(from) && to === "GROSSETO")
  ) {
    return ROMA_GROSSETO_ROUTE;
  }
  return null;
}

function getRailLineForStopTime(stopTime) {
  if (!stopTime || stopTime.mode !== "REGIONAL_RAIL") return null;
  return getRailLineForNames(stopTime.tripFrom, stopTime.tripTo);
}

function getRailLineForLeg(leg) {
  if (!leg) return null;
  return (
    getRailLineForNames(leg.from, leg.to) ??
    getRailLineForNames(leg.tripFrom, leg.tripTo)
  );
}

export function isSupportedStopTime(stopTime) {
  return Boolean(getRailLineForStopTime(stopTime));
}

export function isFl5StopTime(stopTime) {
  return getRailLineForStopTime(stopTime)?.id === FL5_LINE.id;
}

export function isSupportedTripLeg(leg) {
  return Boolean(getRailLineForLeg(leg));
}

export function isFl5TripLeg(leg) {
  return getRailLineForLeg(leg)?.id === FL5_LINE.id;
}

export function delayMinutes(actual, scheduled) {
  const actualTime = new Date(actual).getTime();
  const scheduledTime = new Date(scheduled).getTime();
  if (!Number.isFinite(actualTime) || !Number.isFinite(scheduledTime)) return 0;
  return Math.max(0, Math.round((actualTime - scheduledTime) / 60_000));
}

function arrivalHasRealtimeData(reason, actual, scheduled) {
  if (reason && reason !== "NO_RT_DATA") return true;
  if (!actual || !scheduled) return false;
  return new Date(actual).getTime() !== new Date(scheduled).getTime();
}

function normalizeBoardEntry(stopTime, station) {
  const line = getRailLineForStopTime(stopTime);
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
    lineId: line?.id ?? null,
    boardStationId: station.queryId,
    boardStationName: station.name,
    scheduledDeparture,
    departure,
    hasRealtime,
    cancelled,
    delayMin: delayMinutes(departure, scheduledDeparture),
    sortTime: new Date(departure ?? scheduledDeparture).getTime() || 0,
    realtimeSource: stopTime.place?.departureTimestampReason ?? null,
  };
}

/**
 * Legge il tabellone Transitous di una stazione e restituisce le corse
 * regionali supportate (FL5 e regionali Roma–Pisa/Roma–Grosseto), ordinate
 * per partenza.
 */
export async function fetchFl5Board(
  stationId,
  { signal, limit = 16, time = null } = {},
) {
  const station = getFl5Station(stationId) ?? getFl5Station(DEFAULT_STATION_ID);
  const url = new URL(`${API_BASE}/stoptimes`);
  url.searchParams.set("stopId", station.queryId);
  url.searchParams.set("n", "100");
  if (time) {
    url.searchParams.set("time", new Date(time).toISOString());
  }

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
    if (!isSupportedStopTime(stopTime) || byTrip.has(stopTime.tripId)) continue;
    byTrip.set(stopTime.tripId, normalizeBoardEntry(stopTime, station));
  }

  const entries = [...byTrip.values()].sort(
    (a, b) => a.sortTime - b.sortTime,
  );
  if (entries.length <= limit) return entries;

  // Transitous risolve il parametro `time` al minuto: per non ripetere
  // l'ultima corsa nella pagina successiva, il taglio avviene sempre a fine
  // minuto (tutte le corse dello stesso minuto restano nella stessa pagina).
  const page = entries.slice(0, limit);
  const boundaryMinute = Math.floor(page[page.length - 1].sortTime / 60_000);
  let end = limit;
  while (
    end < entries.length &&
    Math.floor(entries[end].sortTime / 60_000) === boundaryMinute
  ) {
    end += 1;
  }
  return entries.slice(0, end);
}

export const BOARD_HISTORY_LOOKBACK_MS = 6 * 60 * 60 * 1000;
const BOARD_HISTORY_N = 300;

/**
 * Legge le corse già partite dalla stazione nell'ultima finestra utile.
 * L'API non espone l'arrivo finale, quindi il filtro "ancora in viaggio"
 * viene applicato dopo il caricamento dei dettagli del viaggio.
 */
export async function fetchFl5BoardHistory(
  stationId,
  {
    signal,
    reference = Date.now(),
    lookbackMs = BOARD_HISTORY_LOOKBACK_MS,
  } = {},
) {
  const station = getFl5Station(stationId) ?? getFl5Station(DEFAULT_STATION_ID);
  const referenceTime = new Date(reference).getTime();
  if (!Number.isFinite(referenceTime)) return [];
  const startTime = referenceTime - lookbackMs;

  const url = new URL(`${API_BASE}/stoptimes`);
  url.searchParams.set("stopId", station.queryId);
  url.searchParams.set("n", String(BOARD_HISTORY_N));
  url.searchParams.set("time", new Date(startTime).toISOString());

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
    if (!isSupportedStopTime(stopTime)) continue;
    const departureValue =
      stopTime.place?.departure ?? stopTime.place?.scheduledDeparture ?? null;
    const departureTime = new Date(departureValue ?? 0).getTime();
    if (
      !Number.isFinite(departureTime) ||
      departureTime < startTime ||
      departureTime >= referenceTime ||
      byTrip.has(stopTime.tripId)
    ) {
      continue;
    }
    byTrip.set(stopTime.tripId, normalizeBoardEntry(stopTime, station));
  }

  return [...byTrip.values()].sort((a, b) => a.sortTime - b.sortTime);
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
    const arrival = stop?.arrival ?? null;
    const scheduledArrival = stop?.scheduledArrival ?? null;
    const departure = stop?.departure ?? null;
    const scheduledDeparture = stop?.scheduledDeparture ?? null;
    return {
      name: stationDisplayName(stop),
      stopId: stop.stopId ?? null,
      time,
      arrival,
      scheduledArrival,
      departure,
      scheduledDeparture,
      arrivalHasRealtime: arrivalHasRealtimeData(
        stop?.arrivalTimestampReason,
        arrival,
        scheduledArrival,
      ),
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
  const line =
    getRailLineForLeg(leg) ??
    RAIL_LINE_BY_ID.get(entry?.lineId) ??
    RAIL_LINE_BY_ID.get(routeId) ??
    FL5_ROUTE;
  const stops = buildStops(leg);
  const progress = tripProgress(leg, entry, now);
  const departure =
    leg.from?.departure ?? leg.from?.scheduledDeparture ?? entry?.departure;
  const scheduledDeparture =
    leg.from?.scheduledDeparture ?? entry?.scheduledDeparture;
  const arrival = leg.to?.arrival ?? leg.to?.scheduledArrival ?? null;
  const scheduledArrival = leg.to?.scheduledArrival ?? null;
  const status = tripStatus(leg, entry, now);
  const departureHasRealtime =
    Boolean(leg.realTime) ||
    Boolean(entry?.hasRealtime) ||
    (leg.from?.departureTimestampReason &&
      leg.from.departureTimestampReason !== "NO_RT_DATA");
  const arrivalHasRealtime = arrivalHasRealtimeData(
    leg.to?.arrivalTimestampReason,
    leg.to?.arrival,
    scheduledArrival,
  );
  const hasRealtime =
    status === "arrivato" ? arrivalHasRealtime : departureHasRealtime;
  const departureDelayMin = entry
    ? entry.delayMin
    : delayMinutes(departure, scheduledDeparture);
  const arrivalDelayMin = delayMinutes(leg.to?.arrival, scheduledArrival);
  const delayMin =
    status === "arrivato" ? arrivalDelayMin : departureDelayMin;

  return {
    id: leg.tripId,
    tripId: leg.tripId,
    number: leg.tripShortName || entry?.number || "",
    category: line.category,
    categoryName: line.categoryName,
    routeId: line.id,
    from: stationDisplayName(leg.from),
    to: stationDisplayName(leg.to),
    origin: stationDisplayName(leg.from),
    destination: stationDisplayName(leg.to),
    departure,
    scheduledDeparture,
    arrival,
    scheduledArrival,
    status,
    delayMin,
    arrivalDelayMin,
    arrivalHasRealtime,
    hasRealtime,
    progress,
    stops,
    nextStop: nextStopName(stops, progress),
    updatedAt: new Date().toISOString(),
    detailsVersion: TRIP_DETAILS_VERSION,
    detailsUpdatedAt: new Date(now).toISOString(),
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

function arrivalDelayOf(train) {
  const delay = Number(train?.arrivalDelayMin);
  return Number.isFinite(delay) ? delay : train?.delayMin ?? 0;
}

/**
 * Vista del treno per un tabellone di stazione: la partenza mostrata è quella
 * dalla stazione selezionata, mentre l'arrivo è quello finale del viaggio.
 * Per i treni già arrivati il ritardo è quello di arrivo al capolinea.
 */
export function toBoardTrain(train, entry, station) {
  const status = entry.cancelled ? "soppresso" : train.status;
  return {
    ...train,
    from: station.name,
    departure: entry.departure,
    scheduledDeparture: entry.scheduledDeparture,
    delayMin: status === "arrivato" ? arrivalDelayOf(train) : entry.delayMin,
    hasRealtime:
      status === "arrivato"
        ? Boolean(train.arrivalHasRealtime)
        : entry.hasRealtime,
    status,
    boardStationId: station.queryId,
    boardStationName: station.name,
    boardScheduledDeparture: entry.scheduledDeparture,
    boardDeparture: entry.departure,
    originalFrom: train.from,
  };
}
