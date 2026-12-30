import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { CONDUCTOR_CODE } from "./lib/config";
import { formatDateTimeLocal, parseDateTimeLocal } from "./lib/format";
import {
  BOARD_HISTORY_LOOKBACK_MS,
  DEFAULT_STATION_ID,
  RAIL_LINES,
  TRIP_DETAILS_VERSION,
  fetchFl5Board,
  fetchFl5BoardHistory,
  fetchFl5Trip,
  getFl5Station,
  isSupportedTripLeg,
  normalizeFl5Trip,
  toBoardTrain,
} from "./lib/fl5";
import {
  XP_RULES,
  canWriteFreeText,
  getLevelInfo,
} from "./lib/levels";
import { containsOffensiveLanguage } from "./lib/moderation";
import { getPresetMessage } from "./lib/presetMessages";
import {
  findUserRecord,
  getAllComments,
  getAllQuickReports,
} from "./lib/profile";
import {
  getQuickReport,
  hasUsedQuickReportType,
  isReportActive,
  replaceActiveReportsOfType,
} from "./lib/quickReports";
import { loadState, mergeLiveTrains, saveState } from "./lib/seed";
import {
  COMMENT_DUPLICATE_WINDOW_MS,
  COMMENT_RATE_LIMIT_MS,
  QUICK_REPORT_RATE_LIMIT_MS,
  SPAM_REPORT_THRESHOLD,
  cooldownRemaining,
  detectSpamContent,
  hasRecentDuplicateComment,
} from "./lib/spam";
import BottomNav from "./components/BottomNav";
import FavoritesView from "./components/FavoritesView";
import HomeView from "./components/HomeView";
import InfoSheet from "./components/InfoSheet";
import NotFoundView from "./components/NotFoundView";
import PageLoadingOverlay from "./components/PageLoadingOverlay";
import ProfileView from "./components/ProfileView";
import RouteView from "./components/RouteView";
import Toast from "./components/Toast";
import TrainView from "./components/TrainView";
import UserProfileView from "./components/UserProfileView";

const THEME_KEY = "cotreno:theme";
const CONDUCTOR_SESSION_KEY = "cotreno:conductor";
const STATION_KEY = "cotreno:station";
const PREVIOUS_BATCH_SIZE = 10;

function readRoute() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const path = raw.split("?")[0];
  const parts = path.split("/").filter(Boolean);

  if (parts[0] === "treno" && parts[1]) {
    let id = parts[1];
    try {
      id = decodeURIComponent(parts[1]);
    } catch {
      // Un hash malformato non deve bloccare l'app: lo trattiamo come id letterale.
    }
    return { name: "train", id };
  }
  if (parts[0] === "tratta" && parts[1]) {
    let id = parts[1];
    try {
      id = decodeURIComponent(parts[1]);
    } catch {
      // Usiamo l'id letterale se il fragment non è decodificabile.
    }
    return { name: "route", id };
  }
  if (parts[0] === "seguiti") return { name: "favorites" };
  if (parts[0] === "profilo") return { name: "profile" };
  if (parts[0] === "utente" && parts[1]) {
    let id = parts[1];
    try {
      id = decodeURIComponent(parts[1]);
    } catch {
      // Usiamo l'id letterale se il fragment non è decodificabile.
    }
    return { name: "user", id };
  }
  return { name: "home" };
}

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `c-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeCode(value) {
  return String(value ?? "").trim().toUpperCase();
}

function readTheme() {
  try {
    if (typeof localStorage === "undefined") return "dark";
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function writeTheme(theme) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(THEME_KEY, theme);
    }
  } catch {
    // La preferenza resta in memoria anche se lo storage non è disponibile.
  }
}

function readStationId() {
  try {
    if (typeof localStorage === "undefined") return DEFAULT_STATION_ID;
    const saved = localStorage.getItem(STATION_KEY);
    return getFl5Station(saved) ? saved : DEFAULT_STATION_ID;
  } catch {
    return DEFAULT_STATION_ID;
  }
}

function writeStationId(stationId) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STATION_KEY, stationId);
    }
  } catch {
    // La stazione selezionata resta in memoria per la sessione.
  }
}

function readConductorUnlocked() {
  try {
    if (typeof sessionStorage === "undefined") return false;
    return sessionStorage.getItem(CONDUCTOR_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function writeConductorUnlocked(unlocked) {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (unlocked) {
      sessionStorage.setItem(CONDUCTOR_SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(CONDUCTOR_SESSION_KEY);
    }
  } catch {
    // L'accesso resta valido per la sessione corrente.
  }
}

function knownTrainStatus(known, entry, now) {
  if (entry.cancelled) return "soppresso";
  if (known.status === "soppresso") return "soppresso";
  const departure = new Date(known.departure ?? 0).getTime();
  const arrival = new Date(known.arrival ?? 0).getTime();
  if (Number.isFinite(departure) && now < departure) return "in-partenza";
  if (Number.isFinite(arrival) && now < arrival) return "in-viaggio";
  if (Number.isFinite(arrival)) return "arrivato";
  return known.status;
}

function needsTripDetailsRefresh(known, status, now) {
  if ((Number(known.detailsVersion) || 0) < TRIP_DETAILS_VERSION) return true;
  if (status === "soppresso") return false;
  const arrival = new Date(known.arrival ?? 0).getTime();
  const detailsAt = new Date(known.detailsUpdatedAt ?? 0).getTime();
  if (
    status === "arrivato" &&
    Number.isFinite(arrival) &&
    detailsAt < arrival
  ) {
    return true;
  }
  return false;
}

function knownTrainView(known, entry, status) {
  const arrived = status === "arrivato";
  const arrivalDelay = Number(known.arrivalDelayMin);
  return {
    ...known,
    hasRealtime: arrived
      ? Boolean(known.arrivalHasRealtime)
      : entry.hasRealtime,
    delayMin: arrived
      ? Number.isFinite(arrivalDelay)
        ? arrivalDelay
        : known.delayMin
      : entry.delayMin,
    status,
    updatedAt: new Date().toISOString(),
  };
}

async function resolveBoardTrains(entries, knownTrains, signal) {
  const knownById = new Map(knownTrains.map((train) => [train.id, train]));

  const resolved = await Promise.all(
    entries.map(async (entry) => {
      const known = knownById.get(entry.tripId);
      const now = Date.now();
      if (known?.detailsLoaded) {
        const status = knownTrainStatus(known, entry, now);
        if (!needsTripDetailsRefresh(known, status, now)) {
          return knownTrainView(known, entry, status);
        }
        try {
          const leg = await fetchFl5Trip(entry.tripId, { signal });
          if (leg && isSupportedTripLeg(leg)) {
            return normalizeFl5Trip(leg, entry, { now });
          }
        } catch (error) {
          if (error?.name === "AbortError") throw error;
        }
        return knownTrainView(known, entry, status);
      }

      try {
        const leg = await fetchFl5Trip(entry.tripId, { signal });
        return leg && isSupportedTripLeg(leg)
          ? normalizeFl5Trip(leg, entry, { now })
          : null;
      } catch (error) {
        if (error?.name === "AbortError") throw error;
        return null;
      }
    }),
  );

  return resolved.filter(Boolean);
}

function nextBoardStart(entries) {
  const lastEntry = entries[entries.length - 1];
  const lastDeparture =
    lastEntry?.departure ?? lastEntry?.scheduledDeparture ?? null;
  const lastDepartureTime = lastDeparture
    ? new Date(lastDeparture).getTime()
    : Number.NaN;
  return Number.isFinite(lastDepartureTime)
    ? new Date(
        Math.floor(lastDepartureTime / 60_000) * 60_000 + 60_000,
      ).toISOString()
    : null;
}

function commentsForScope(state, scope, ownerId) {
  if (scope === "train") {
    return state.trains.find((train) => train.id === ownerId)?.comments ?? [];
  }
  return state.routeComments[ownerId] ?? [];
}

function reportsForScope(state, scope, ownerId) {
  if (scope === "train") {
    return state.trains.find((train) => train.id === ownerId)?.reports ?? [];
  }
  return state.routeReports[ownerId] ?? [];
}

function findComment(state, source, ownerId, commentId) {
  return commentsForScope(state, source, ownerId).find(
    (comment) => comment.id === commentId,
  );
}

function mapComment(state, source, ownerId, commentId, updater) {
  if (source === "train") {
    return {
      ...state,
      trains: state.trains.map((train) =>
        train.id === ownerId
          ? {
              ...train,
              comments: train.comments.map((comment) =>
                comment.id === commentId ? updater(comment) : comment,
              ),
            }
          : train,
      ),
    };
  }

  const current = state.routeComments[ownerId] ?? [];
  return {
    ...state,
    routeComments: {
      ...state.routeComments,
      [ownerId]: current.map((comment) =>
        comment.id === commentId ? updater(comment) : comment,
      ),
    },
  };
}

function appendComment(state, scope, ownerId, comment) {
  if (scope === "train") {
    return {
      ...state,
      trains: state.trains.map((train) =>
        train.id === ownerId
          ? {
              ...train,
              comments: [...train.comments, comment],
              updatedAt: comment.createdAt,
            }
          : train,
      ),
    };
  }

  return {
    ...state,
    routeComments: {
      ...state.routeComments,
      [ownerId]: [...(state.routeComments[ownerId] ?? []), comment],
    },
  };
}

function appendReport(state, scope, ownerId, report) {
  if (scope === "train") {
    return {
      ...state,
      trains: state.trains.map((train) =>
        train.id === ownerId
          ? { ...train, reports: [...(train.reports ?? []), report] }
          : train,
      ),
    };
  }

  return {
    ...state,
    routeReports: {
      ...state.routeReports,
      [ownerId]: [...(state.routeReports[ownerId] ?? []), report],
    },
  };
}

function mapReports(state, scope, ownerId, updater) {
  if (scope === "train") {
    return {
      ...state,
      trains: state.trains.map((train) =>
        train.id === ownerId
          ? { ...train, reports: updater(train.reports ?? []) }
          : train,
      ),
    };
  }

  return {
    ...state,
    routeReports: {
      ...state.routeReports,
      [ownerId]: updater(state.routeReports[ownerId] ?? []),
    },
  };
}

function addXp(state, amount) {
  return {
    ...state,
    profile: {
      ...state.profile,
      xp: Math.max(0, state.profile.xp + amount),
    },
  };
}

function latestTimestamp(items) {
  return items.reduce((latest, item) => {
    const timestamp = new Date(item.createdAt).getTime();
    return Number.isFinite(timestamp) ? Math.max(latest, timestamp) : latest;
  }, 0);
}

function checkCommentAntiSpam(state, content) {
  const ownComments = getAllComments(state).filter(
    (comment) => comment.authorId === "me",
  );
  const now = Date.now();
  const latest = latestTimestamp(ownComments);
  const remaining = cooldownRemaining(
    latest ? new Date(latest).toISOString() : null,
    now,
    COMMENT_RATE_LIMIT_MS,
  );

  if (remaining > 0) {
    return {
      ok: false,
      rateLimited: true,
      retryAfterSeconds: Math.ceil(remaining / 1000),
    };
  }

  const duplicate = hasRecentDuplicateComment(
    ownComments,
    content,
    now,
    COMMENT_DUPLICATE_WINDOW_MS,
  );

  if (duplicate) {
    return {
      ok: false,
      duplicate: true,
    };
  }

  return null;
}

function createOwnComment({ content, role, level, scope }) {
  return {
    id: makeId(),
    authorId: "me",
    authorName: null,
    authorLevel: level,
    isConductor: role === "conductor",
    scope,
    content,
    createdAt: new Date().toISOString(),
    upvotes: 0,
    downvotes: 0,
    userVote: 0,
    spamReports: 0,
  };
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState(loadState);
  const [route, setRoute] = useState(readRoute);
  const [theme, setTheme] = useState(readTheme);
  const [conductorUnlocked, setConductorUnlocked] = useState(
    readConductorUnlocked,
  );
  const [toast, setToast] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [stationId, setStationId] = useState(readStationId);
  const [refreshTick, setRefreshTick] = useState(0);
  const [pageStarts, setPageStarts] = useState([null]);
  const [pageIndex, setPageIndex] = useState(0);
  const [board, setBoard] = useState({
    stationId: readStationId(),
    pageStart: null,
    status: "loading",
    entries: [],
    nextStart: null,
    error: null,
    updatedAt: null,
  });
  const [history, setHistory] = useState({
    stationId: readStationId(),
    reference: null,
    status: "idle",
    entries: [],
    cursor: null,
  });
  const [previousEntries, setPreviousEntries] = useState([]);
  const [previousLoading, setPreviousLoading] = useState(false);
  const [pageJumpLoading, setPageJumpLoading] = useState(false);
  const [trainLookup, setTrainLookup] = useState({
    id: null,
    status: "idle",
  });
  const [routeExiting, setRouteExiting] = useState(false);
  const [routeWaiting, setRouteWaiting] = useState(false);
  const routeRef = useRef(route);
  const routeExitingRef = useRef(false);
  const routeWaitingRef = useRef(false);
  const pendingRouteRef = useRef(null);
  const routeTimerRef = useRef(null);
  const spinnerTimerRef = useRef(null);
  const anchorStart = pageStarts[0] ?? null;
  const currentStart = pageStarts[pageIndex] ?? null;
  const toastTimer = useRef(null);
  const stateRef = useRef(state);
  const previousLoadingRef = useRef(false);
  const pageJumpRef = useRef(false);
  const loadContextRef = useRef({ stationId, anchorStart });
  const levelInfo = useMemo(
    () => getLevelInfo(state.profile.xp),
    [state.profile.xp],
  );
  const previousLevelRef = useRef(levelInfo.level);
  const transitHistoryEntries = useMemo(() => {
    if (anchorStart || history.reference === null) return [];
    const knownTrains = new Map(
      state.trains.map((train) => [train.id, train]),
    );
    return history.entries.filter((entry) => {
      const train = knownTrains.get(entry.tripId);
      if (!train) return false;
      const arrival = train.arrival ? new Date(train.arrival).getTime() : NaN;
      if (!Number.isFinite(arrival)) return train.status !== "arrivato";
      return arrival > history.reference;
    });
  }, [
    anchorStart,
    history.entries,
    history.reference,
    state.trains,
  ]);
  const visibleHistoryEntries = useMemo(() => {
    if (anchorStart || pageIndex > 0) return [];
    const entries = new Map();
    for (const entry of transitHistoryEntries) {
      entries.set(entry.tripId, entry);
    }
    for (const entry of previousEntries) {
      entries.set(entry.tripId, entry);
    }
    return [...entries.values()];
  }, [anchorStart, pageIndex, previousEntries, transitHistoryEntries]);
  const boardEntries = useMemo(() => {
    const entries = new Map();
    for (const entry of visibleHistoryEntries) {
      entries.set(entry.tripId, entry);
    }
    for (const entry of board.entries) {
      entries.set(entry.tripId, entry);
    }
    return [...entries.values()];
  }, [board.entries, visibleHistoryEntries]);
  const boardTrains = useMemo(
    () =>
      boardEntries
        .map((entry) => {
          const train = state.trains.find((item) => item.id === entry.tripId);
          const station = getFl5Station(entry.boardStationId);
          if (!train || !station) return null;
          return toBoardTrain(train, entry, station);
        })
        .filter(Boolean),
    [boardEntries, state.trains],
  );
  const boardState = useMemo(
    () => ({ ...state, trains: boardTrains }),
    [boardTrains, state],
  );

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    loadContextRef.current = { stationId, anchorStart };
  }, [anchorStart, stationId]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeTheme(theme);
  }, [theme]);

  useEffect(() => {
    writeStationId(stationId);
  }, [stationId]);

  useEffect(() => {
    const startRouteExit = () => {
      if (routeExitingRef.current || routeWaitingRef.current) return;
      if (!pendingRouteRef.current) return;
      routeExitingRef.current = true;
      setRouteExiting(true);
      routeTimerRef.current = window.setTimeout(() => {
        const pending = pendingRouteRef.current;
        pendingRouteRef.current = null;
        routeExitingRef.current = false;
        setRouteExiting(false);
        if (!pending) return;
        routeRef.current = pending;
        setRoute(pending);
        routeWaitingRef.current = true;
        setRouteWaiting(true);
        spinnerTimerRef.current = window.setTimeout(() => {
          routeWaitingRef.current = false;
          setRouteWaiting(false);
          if (pendingRouteRef.current) startRouteExit();
        }, 280);
      }, 180);
    };

    const handleHashChange = () => {
      const next = readRoute();
      const current = routeRef.current;
      const sameRoute =
        next.name === current.name && (next.id ?? "") === (current.id ?? "");
      if (sameRoute) {
        pendingRouteRef.current = null;
        return;
      }
      pendingRouteRef.current = next;
      startRouteExit();
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.clearTimeout(routeTimerRef.current);
      window.clearTimeout(spinnerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, route.id]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setBoard((previous) =>
      previous.stationId === stationId && previous.pageStart === currentStart
        ? {
            ...previous,
            status: previous.entries.length > 0 ? "refreshing" : "loading",
            error: null,
          }
        : {
            stationId,
            pageStart: currentStart,
            status: "loading",
            entries: [],
            nextStart: null,
            error: null,
            updatedAt: null,
          },
    );

    (async () => {
      try {
        const entries = await fetchFl5Board(stationId, {
          signal: controller.signal,
          time: currentStart,
        });
        if (!active) return;
        const nextStart = nextBoardStart(entries);
        const incoming = await resolveBoardTrains(
          entries,
          stateRef.current.trains,
          controller.signal,
        );
        if (!active) return;
        setState((previous) => mergeLiveTrains(previous, incoming));
        setBoard({
          stationId,
          pageStart: currentStart,
          status: "ready",
          entries,
          nextStart,
          error:
            entries.length > 0 && incoming.length === 0
              ? "trip-details-unavailable"
              : null,
          updatedAt: new Date().toISOString(),
        });
      } catch (error) {
        if (error?.name === "AbortError") return;
        if (!active) return;
        setBoard((previous) => {
          if (
            previous.stationId === stationId &&
            previous.pageStart === currentStart &&
            previous.entries.length > 0
          ) {
            return {
              ...previous,
              status: "ready",
              error: error?.message || "load-error",
            };
          }
          return {
            stationId,
            pageStart: currentStart,
            status: "error",
            entries: [],
            nextStart: null,
            error: error?.message || "load-error",
            updatedAt: null,
          };
        });
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [currentStart, refreshTick, stationId]);

  useEffect(() => {
    if (anchorStart) {
      setHistory((previous) =>
        previous.status === "idle" &&
        previous.stationId === stationId &&
        previous.reference === null &&
        previous.entries.length === 0 &&
        previous.cursor === null
          ? previous
          : {
              stationId,
              reference: null,
              status: "idle",
              entries: [],
              cursor: null,
            },
      );
      setPreviousEntries((entries) => (entries.length === 0 ? entries : []));
      setPreviousLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const reference = Date.now();
    const windowStart = reference - BOARD_HISTORY_LOOKBACK_MS;
    let active = true;

    setHistory((previous) => {
      const sameStation = previous.stationId === stationId;
      return {
        ...previous,
        stationId,
        reference,
        status:
          sameStation && previous.entries.length > 0
            ? "refreshing"
            : "loading",
        entries: sameStation ? previous.entries : [],
        cursor: sameStation ? previous.cursor : null,
      };
    });

    (async () => {
      try {
        const entries = await fetchFl5BoardHistory(stationId, {
          reference,
          signal: controller.signal,
        });
        if (!active) return;
        const incoming = await resolveBoardTrains(
          entries,
          stateRef.current.trains,
          controller.signal,
        );
        if (!active) return;
        setState((previous) => mergeLiveTrains(previous, incoming));
        setHistory((previous) => {
          const sameStation = previous.stationId === stationId;
          const merged = new Map(
            (sameStation ? previous.entries : []).map((entry) => [
              entry.tripId,
              entry,
            ]),
          );
          for (const entry of entries) {
            merged.set(entry.tripId, entry);
          }
          return {
            ...previous,
            stationId,
            reference,
            status: "ready",
            entries: [...merged.values()],
            cursor:
              sameStation && previous.cursor !== null
                ? previous.cursor
                : windowStart,
          };
        });
      } catch (error) {
        if (error?.name === "AbortError" || !active) return;
        setHistory((previous) => ({
          ...previous,
          stationId,
          reference,
          status: "error",
          entries: previous.stationId === stationId ? previous.entries : [],
          cursor: previous.stationId === stationId ? previous.cursor : null,
        }));
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [anchorStart, refreshTick, stationId]);

  useEffect(() => {
    if (route.name !== "home") return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setRefreshTick((value) => value + 1);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [route.name]);

  useEffect(() => {
    if (route.name !== "train") return undefined;
    const cached = stateRef.current.trains.find(
      (train) => train.id === route.id,
    );
    if (
      cached?.detailsLoaded &&
      (Number(cached.detailsVersion) || 0) >= TRIP_DETAILS_VERSION
    ) {
      setTrainLookup({ id: route.id, status: "done" });
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    setTrainLookup({ id: route.id, status: "loading" });

    (async () => {
      try {
        const leg = await fetchFl5Trip(route.id, {
          signal: controller.signal,
        });
        if (!active) return;
        if (!isSupportedTripLeg(leg)) {
          setTrainLookup({ id: route.id, status: "not-found" });
          return;
        }
        const incoming = normalizeFl5Trip(leg, null);
        setState((previous) => mergeLiveTrains(previous, [incoming]));
        setTrainLookup({ id: route.id, status: "done" });
      } catch (error) {
        if (error?.name === "AbortError") return;
        if (active) {
          setTrainLookup({ id: route.id, status: "not-found" });
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [route.name, route.id]);

  useEffect(() => {
    let title = t("meta.title.home");
    let description = t("meta.description.home");
    if (route.name === "train") {
      const train = state.trains.find((item) => item.id === route.id);
      if (train) {
        title = t("meta.title.train", {
          category: train.category || train.categoryName,
          number: train.number,
        });
        description = t("meta.description.train", {
          category: train.category || train.categoryName,
          number: train.number,
          from: train.from,
          to: train.to,
        });
      } else {
        title = t("meta.title.trainNotFound");
        description = t("meta.description.notFound");
      }
    } else if (route.name === "favorites") {
      title = t("meta.title.favorites");
      description = t("meta.description.favorites");
    } else if (route.name === "route") {
      const line = RAIL_LINES.find((item) => item.id === route.id);
      if (line) {
        title = t("meta.title.route", { route: line.label });
        description = t("meta.description.route", {
          route: line.label,
          from: line.from,
          to: line.to,
        });
      } else {
        title = t("meta.title.routeNotFound");
        description = t("meta.description.notFound");
      }
    } else if (route.name === "profile") {
      title = t("meta.title.profile");
      description = t("meta.description.profile");
    } else if (route.name === "user") {
      const user = findUserRecord(state, route.id);
      if (user) {
        title = t("meta.title.user", { name: user.name });
        description = t("meta.description.user", { name: user.name });
      } else {
        title = t("meta.title.userNotFound");
        description = t("meta.description.notFound");
      }
    }
    document.title = title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", description);
  }, [
    route.name,
    route.id,
    state.trains,
    state.users,
    state.profile.name,
    t,
    i18n.language,
  ]);

  useEffect(() => {
    return () => window.clearTimeout(toastTimer.current);
  }, []);

  const notify = useCallback((message, tone = "success") => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    if (levelInfo.level > previousLevelRef.current) {
      notify(
        t("toasts.levelUp", {
          level: levelInfo.level,
          title: t(levelInfo.titleKey),
        }),
        "success",
      );
    }
    previousLevelRef.current = levelInfo.level;
  }, [levelInfo.level, levelInfo.titleKey, notify, t]);

  const handleToggleFavorite = useCallback(
    (trainId) => {
      const wasFavorite = state.favorites.includes(trainId);
      setState((previous) => {
        const isFavorite = previous.favorites.includes(trainId);
        return {
          ...previous,
          favorites: isFavorite
            ? previous.favorites.filter((id) => id !== trainId)
            : [...previous.favorites, trainId],
        };
      });
      notify(
        wasFavorite
          ? t("toasts.favoriteRemoved")
          : t("toasts.favoriteAdded"),
        wasFavorite ? "info" : "success",
      );
    },
    [notify, state.favorites, t],
  );

  const handleVote = useCallback(
    (source, ownerId, commentId, direction) => {
      if (direction !== 1 && direction !== -1) return;

      const target = findComment(state, source, ownerId, commentId);
      if (!target) return;
      if (target.authorId === "me") {
        notify(t("toasts.ownVote"), "info");
        return;
      }

      setState((previous) => {
        let next = mapComment(previous, source, ownerId, commentId, (comment) => {
          const previousVote = [1, -1].includes(comment.userVote)
            ? comment.userVote
            : 0;
          let upvotes = comment.upvotes;
          let downvotes = comment.downvotes;

          if (previousVote === 1) upvotes -= 1;
          if (previousVote === -1) downvotes -= 1;

          const nextVote = previousVote === direction ? 0 : direction;
          if (nextVote === 1) upvotes += 1;
          if (nextVote === -1) downvotes += 1;

          return {
            ...comment,
            upvotes: Math.max(0, upvotes),
            downvotes: Math.max(0, downvotes),
            userVote: nextVote,
          };
        });

        if (
          direction === 1 &&
          !previous.profile.rewardedUpvotes.includes(commentId)
        ) {
          next = {
            ...next,
            profile: {
              ...next.profile,
              xp: next.profile.xp + XP_RULES.upvoteGiven,
              rewardedUpvotes: [
                ...previous.profile.rewardedUpvotes,
                commentId,
              ],
            },
          };
        }

        return next;
      });
    },
    [notify, state, t],
  );

  const handleAddComment = useCallback(
    (scope, ownerId, rawText, role) => {
      const trimmed = String(rawText ?? "").trim().slice(0, 280);
      if (!trimmed) return { ok: false, empty: true };

      if (role === "conductor" && !conductorUnlocked) {
        notify(t("toasts.authRequired"), "warning");
        return { ok: false, auth: true };
      }

      if (!canWriteFreeText(levelInfo.level, role, conductorUnlocked)) {
        notify(t("toasts.freeTextLocked"), "warning");
        return { ok: false, locked: true };
      }

      if (containsOffensiveLanguage(trimmed)) {
        notify(t("toasts.profanityBlocked"), "warning");
        return { ok: false, blocked: true };
      }

      const spam = detectSpamContent(trimmed);
      if (spam.isSpam) {
        notify(
          t("toasts.spamBlocked", {
            reasons: spam.reasons.map((reason) => t(reason)).join(", "),
          }),
          "warning",
        );
        return { ok: false, spam: true };
      }

      const antiSpam = checkCommentAntiSpam(state, trimmed);
      if (antiSpam) {
        notify(
          antiSpam.rateLimited
            ? t("toasts.commentRateLimited", {
                count: antiSpam.retryAfterSeconds,
              })
            : t("toasts.commentDuplicate"),
          "info",
        );
        return antiSpam;
      }

      const comment = createOwnComment({
        content: trimmed,
        role,
        level: levelInfo.level,
        scope,
      });
      const firstComment = !commentsForScope(state, scope, ownerId).some(
        (item) => item.authorId === "me",
      );

      setState((previous) => {
        const next = appendComment(previous, scope, ownerId, comment);
        return firstComment ? addXp(next, XP_RULES.comment) : next;
      });

      notify(
        role === "conductor"
          ? firstComment
            ? t("toasts.conductorCommentPublished", {
                xp: XP_RULES.comment,
              })
            : t("toasts.conductorCommentPublishedNoXp")
          : firstComment
            ? t("toasts.commentPublished", { xp: XP_RULES.comment })
            : t("toasts.commentPublishedNoXp"),
        "success",
      );
      return { ok: true, comment };
    },
    [conductorUnlocked, levelInfo.level, notify, state, t],
  );

  const handleAddPresetComment = useCallback(
    (scope, ownerId, presetId, role) => {
      const preset = getPresetMessage(presetId);
      if (!preset) return { ok: false, invalid: true };
      const message = t(preset.messageKey);

      if (role === "conductor" && !conductorUnlocked) {
        notify(t("toasts.authRequired"), "warning");
        return { ok: false, auth: true };
      }

      const antiSpam = checkCommentAntiSpam(state, message);
      if (antiSpam) {
        notify(
          antiSpam.rateLimited
            ? t("toasts.commentRateLimited", {
                count: antiSpam.retryAfterSeconds,
              })
            : t("toasts.commentDuplicate"),
          "info",
        );
        return antiSpam;
      }

      const comment = createOwnComment({
        content: message,
        role,
        level: levelInfo.level,
        scope,
      });
      const firstComment = !commentsForScope(state, scope, ownerId).some(
        (item) => item.authorId === "me",
      );

      setState((previous) => {
        const next = appendComment(previous, scope, ownerId, comment);
        return firstComment ? addXp(next, XP_RULES.comment) : next;
      });

      notify(
        role === "conductor"
          ? firstComment
            ? t("toasts.conductorPresetPublished", {
                xp: XP_RULES.comment,
              })
            : t("toasts.conductorPresetPublishedNoXp")
          : firstComment
            ? t("toasts.presetPublished", { xp: XP_RULES.comment })
            : t("toasts.presetPublishedNoXp"),
        "success",
      );
      return { ok: true, comment };
    },
    [conductorUnlocked, levelInfo.level, notify, state, t],
  );

  const handleAddQuickReport = useCallback(
    (scope, ownerId, reportType) => {
      const report = getQuickReport(reportType);
      if (!report) return { ok: false, invalid: true };

      const now = Date.now();
      const scopedReports = reportsForScope(state, scope, ownerId);
      const ownActiveReports = scopedReports.filter(
        (item) => item.authorId === "me" && isReportActive(item),
      );
      const alreadyActiveOption = ownActiveReports.some(
        (item) => item.reportType === report.id,
      );
      if (alreadyActiveOption) {
        notify(
          t("toasts.quickReportAlreadyActive", {
            label: t(report.labelKey),
          }),
          "info",
        );
        return { ok: false, duplicate: true };
      }

      const ownReports = getAllQuickReports(state).filter(
        (item) => item.authorId === "me",
      );
      const latestReport = latestTimestamp(ownReports);
      const remaining = cooldownRemaining(
        latestReport ? new Date(latestReport).toISOString() : null,
        now,
        QUICK_REPORT_RATE_LIMIT_MS,
      );
      if (remaining > 0) {
        notify(
          t("toasts.quickReportRateLimited", {
            count: Math.ceil(remaining / 1000),
          }),
          "info",
        );
        return { ok: false, rateLimited: true };
      }

      const firstOfType = !hasUsedQuickReportType(
        scopedReports,
        report.type,
        "me",
      );

      const entry = {
        id: makeId(),
        reportType: report.id,
        authorId: "me",
        authorName: null,
        authorLevel: levelInfo.level,
        createdAt: new Date(now).toISOString(),
        removedAt: null,
        replacedBy: null,
      };

      setState((previous) => {
        let next = mapReports(previous, scope, ownerId, (reports) =>
          replaceActiveReportsOfType(
            reports,
            report.type,
            "me",
            entry.id,
            entry.createdAt,
          ),
        );
        next = appendReport(next, scope, ownerId, entry);
        return firstOfType
          ? addXp(next, XP_RULES.quickReport)
          : next;
      });

      notify(
        firstOfType
          ? t("toasts.quickReportPublished", {
              label: t(report.labelKey),
              xp: XP_RULES.quickReport,
            })
          : t("toasts.quickReportPublishedNoXp", {
              label: t(report.labelKey),
            }),
        "success",
      );
      return { ok: true, report: entry, xpAwarded: firstOfType };
    },
    [levelInfo.level, notify, state, t],
  );

  const handleReportSpam = useCallback(
    (source, ownerId, commentId) => {
      const target = findComment(state, source, ownerId, commentId);
      if (!target) return;
      if (target.authorId === "me") {
        notify(t("toasts.ownSpamReport"), "info");
        return;
      }

      const nextCount = (Number(target.spamReports) || 0) + 1;
      setState((previous) =>
        mapComment(previous, source, ownerId, commentId, (comment) => ({
          ...comment,
          spamReports: (Number(comment.spamReports) || 0) + 1,
        })),
      );

      if (nextCount >= SPAM_REPORT_THRESHOLD) {
        notify(t("toasts.spamHidden"), "warning");
      } else {
        notify(
          t("toasts.spamReported", {
            count: nextCount,
            threshold: SPAM_REPORT_THRESHOLD,
          }),
          "info",
        );
      }
    },
    [notify, state, t],
  );

  const handleRename = useCallback(
    (nextName) => {
      const clean = String(nextName ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 24);
      if (!clean) return false;

      setState((previous) =>
        clean === previous.profile.name
          ? previous
          : { ...previous, profile: { ...previous.profile, name: clean } },
      );
      notify(t("toasts.nameUpdated"));
      return true;
    },
    [notify, t],
  );

  const handleUnlockConductor = useCallback(
    (code) => {
      if (normalizeCode(code) !== CONDUCTOR_CODE) return false;
      setConductorUnlocked(true);
      writeConductorUnlocked(true);
      notify(t("toasts.conductorUnlocked"), "success");
      return true;
    },
    [notify, t],
  );

  const handleLockConductor = useCallback(() => {
    setConductorUnlocked(false);
    writeConductorUnlocked(false);
    notify(t("toasts.conductorLocked"), "info");
  }, [notify, t]);

  const handleToggleTheme = useCallback(() => {
    setTheme((previous) => (previous === "dark" ? "light" : "dark"));
  }, []);

  const handleStationChange = useCallback(
    (nextStationId) => {
      const station = getFl5Station(nextStationId);
      if (!station) return;
      if (station.queryId === stationId) {
        setRefreshTick((value) => value + 1);
        return;
      }
      setStationId(station.queryId);
      setPageStarts([anchorStart]);
      setPageIndex(0);
      setPreviousEntries([]);
      setPreviousLoading(false);
      setHistory({
        stationId: station.queryId,
        reference: null,
        status: "idle",
        entries: [],
        cursor: null,
      });
      setBoard({
        stationId: station.queryId,
        pageStart: anchorStart,
        status: "loading",
        entries: [],
        nextStart: null,
        error: null,
        updatedAt: null,
      });
    },
    [anchorStart, stationId],
  );

  const handleRefreshBoard = useCallback(() => {
    setRefreshTick((value) => value + 1);
  }, []);

  const handleDepartureTimeChange = useCallback((value) => {
    if (!value) {
      setPageStarts([null]);
      setPageIndex(0);
      return;
    }
    const iso = parseDateTimeLocal(value);
    if (!iso) return;
    setPageStarts([iso]);
    setPageIndex(0);
  }, []);

  const handleNow = useCallback(() => {
    setPageStarts([null]);
    setPageIndex(0);
  }, []);

  const handleLoadPrevious = useCallback(async () => {
    if (
      anchorStart ||
      previousLoadingRef.current ||
      history.reference === null ||
      history.cursor === null
    ) {
      return;
    }

    previousLoadingRef.current = true;
    setPreviousLoading(true);
    const requestStation = stationId;
    const controller = new AbortController();
    const reference = history.reference;
    const shownIds = new Set(
      previousEntries.map((entry) => entry.tripId),
    );
    const archive = new Map(
      history.entries.map((entry) => [entry.tripId, entry]),
    );
    const knownTrains = new Map(
      stateRef.current.trains.map((train) => [train.id, train]),
    );
    let cursor = history.cursor;
    let incoming = [];
    let attempts = 0;

    const stillCurrent = () =>
      loadContextRef.current.stationId === requestStation &&
      !loadContextRef.current.anchorStart;

    const isArrived = (entry) => {
      const train = knownTrains.get(entry.tripId);
      if (!train) return false;
      const arrival = train.arrival ? new Date(train.arrival).getTime() : NaN;
      if (Number.isFinite(arrival)) return arrival <= reference;
      return train.status === "arrivato";
    };

    const candidates = () =>
      [...archive.values()]
        .filter(
          (entry) => !shownIds.has(entry.tripId) && isArrived(entry),
        )
        .sort((a, b) => b.sortTime - a.sortTime);

    try {
      while (
        candidates().length < PREVIOUS_BATCH_SIZE &&
        attempts < 4
      ) {
        attempts += 1;
        const olderEntries = await fetchFl5BoardHistory(stationId, {
          reference: cursor,
          signal: controller.signal,
        });
        if (!stillCurrent()) return;
        cursor -= BOARD_HISTORY_LOOKBACK_MS;
        if (olderEntries.length === 0) continue;
        const olderIncoming = await resolveBoardTrains(
          olderEntries,
          stateRef.current.trains,
          controller.signal,
        );
        if (!stillCurrent()) return;
        incoming = [...incoming, ...olderIncoming];
        for (const entry of olderEntries) {
          archive.set(entry.tripId, entry);
        }
        for (const train of olderIncoming) {
          knownTrains.set(train.id, train);
        }
      }

      const toAdd = candidates().slice(0, PREVIOUS_BATCH_SIZE);
      setState((previous) => mergeLiveTrains(previous, incoming));
      setHistory((previous) => {
        const merged = new Map(
          previous.entries.map((entry) => [entry.tripId, entry]),
        );
        for (const entry of archive.values()) {
          merged.set(entry.tripId, entry);
        }
        return {
          ...previous,
          entries: [...merged.values()],
          cursor,
        };
      });
      if (toAdd.length > 0) {
        setPreviousEntries((previous) => [...previous, ...toAdd]);
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        // Lo storico non disponibile non deve bloccare il tabellone.
      }
    } finally {
      previousLoadingRef.current = false;
      setPreviousLoading(false);
    }
  }, [
    anchorStart,
    history.cursor,
    history.entries,
    history.reference,
    previousEntries,
    stationId,
  ]);

  const handleNextPage = useCallback(() => {
    if (pageIndex + 1 < pageStarts.length) {
      setPageIndex(pageIndex + 1);
      return;
    }
    if (!board.nextStart || board.status !== "ready") return;
    setPageStarts((previous) => [...previous, board.nextStart]);
    setPageIndex((index) => index + 1);
  }, [board.nextStart, board.status, pageIndex, pageStarts.length]);

  const handlePreviousPage = useCallback(() => {
    if (pageIndex > 0) {
      setPageIndex((index) => Math.max(0, index - 1));
    }
  }, [pageIndex]);

  const handleSelectPage = useCallback(
    async (nextPageIndex) => {
      if (nextPageIndex < 0) return;
      if (nextPageIndex < pageStarts.length) {
        setPageIndex(nextPageIndex);
        return;
      }
      if (pageJumpRef.current) return;

      pageJumpRef.current = true;
      setPageJumpLoading(true);
      const requestStation = stationId;
      const requestAnchor = anchorStart;
      const starts = [...pageStarts];

      const contextStillCurrent = () =>
        loadContextRef.current.stationId === requestStation &&
        loadContextRef.current.anchorStart === requestAnchor;

      try {
        let nextStart = null;
        if (
          pageIndex === starts.length - 1 &&
          board.status === "ready" &&
          board.nextStart
        ) {
          nextStart = board.nextStart;
        } else {
          const entries = await fetchFl5Board(stationId, {
            time: starts[starts.length - 1],
          });
          if (!contextStillCurrent()) return;
          nextStart = nextBoardStart(entries);
        }

        while (nextStart && starts.length <= nextPageIndex) {
          starts.push(nextStart);
          if (starts.length <= nextPageIndex) {
            const entries = await fetchFl5Board(stationId, {
              time: nextStart,
            });
            if (!contextStillCurrent()) return;
            nextStart = nextBoardStart(entries);
          }
        }

        if (!contextStillCurrent()) return;
        if (starts.length > nextPageIndex) {
          setPageStarts(starts);
          setPageIndex(nextPageIndex);
        }
      } catch {
        // Se i cursori non sono disponibili, restiamo sulla pagina corrente.
      } finally {
        pageJumpRef.current = false;
        setPageJumpLoading(false);
      }
    },
    [
      anchorStart,
      board.nextStart,
      board.status,
      pageIndex,
      pageStarts,
      stationId,
    ],
  );

  const openInfo = useCallback(() => setInfoOpen(true), []);
  const closeInfo = useCallback(() => setInfoOpen(false), []);

  const currentTab =
    route.name === "home" || route.name === "favorites" || route.name === "profile"
      ? route.name
      : null;
  const routeTrain =
    route.name === "train"
      ? state.trains.find((item) => item.id === route.id)
      : null;
  const routeLookupFinished =
    route.name === "train" &&
    trainLookup.id === route.id &&
    (trainLookup.status === "not-found" || trainLookup.status === "done");
  const routeLoading =
    routeWaiting ||
    (route.name === "train" && !routeTrain && !routeLookupFinished);

  let content;
  if (route.name === "train") {
    const train = routeTrain;
    const trainRoute = train
      ? state.routes.find((item) => item.id === train.routeId)
      : null;
    const boardContext = train
      ? boardTrains.find((item) => item.id === train.id) ?? null
      : null;
    const lookupFinished = routeLookupFinished;
    content = train ? (
      <TrainView
        key={train.id}
        train={train}
        route={trainRoute}
        boardContext={boardContext}
        routeComments={state.routeComments[train.routeId] ?? []}
        routeReports={state.routeReports[train.routeId] ?? []}
        profile={state.profile}
        levelInfo={levelInfo}
        isFavorite={state.favorites.includes(train.id)}
        conductorUnlocked={conductorUnlocked}
        onToggleFavorite={handleToggleFavorite}
        onVote={handleVote}
        onAddComment={handleAddComment}
        onAddPresetComment={handleAddPresetComment}
        onAddQuickReport={handleAddQuickReport}
        onReportSpam={handleReportSpam}
        onUnlockConductor={handleUnlockConductor}
        notify={notify}
        onOpenInfo={openInfo}
      />
    ) : lookupFinished ? (
      <NotFoundView />
    ) : null;
  } else if (route.name === "favorites") {
    content = (
      <FavoritesView
        state={state}
        onToggleFavorite={handleToggleFavorite}
      />
    );
  } else if (route.name === "route") {
    const line = RAIL_LINES.find((item) => item.id === route.id);
    content = line ? (
      <RouteView
        key={line.id}
        route={line}
        routeComments={state.routeComments[line.id] ?? []}
        routeReports={state.routeReports[line.id] ?? []}
        profile={state.profile}
        levelInfo={levelInfo}
        conductorUnlocked={conductorUnlocked}
        onVote={handleVote}
        onAddComment={handleAddComment}
        onAddPresetComment={handleAddPresetComment}
        onAddQuickReport={handleAddQuickReport}
        onReportSpam={handleReportSpam}
        onUnlockConductor={handleUnlockConductor}
        onOpenInfo={openInfo}
      />
    ) : (
      <NotFoundView />
    );
  } else if (route.name === "profile") {
    content = (
      <ProfileView
        state={state}
        levelInfo={levelInfo}
        theme={theme}
        conductorUnlocked={conductorUnlocked}
        onRename={handleRename}
        onToggleTheme={handleToggleTheme}
        onLockConductor={handleLockConductor}
        onOpenInfo={openInfo}
      />
    );
  } else if (route.name === "user") {
    content = (
      <UserProfileView
        state={state}
        user={findUserRecord(state, route.id)}
        levelInfo={levelInfo}
      />
    );
  } else {
    content = (
      <HomeView
        state={boardState}
        levelInfo={levelInfo}
        onToggleFavorite={handleToggleFavorite}
        stationId={stationId}
        onStationChange={handleStationChange}
        boardStatus={board.status}
        boardError={board.error}
        boardUpdatedAt={board.updatedAt}
        onRefreshBoard={handleRefreshBoard}
        departureValue={formatDateTimeLocal(anchorStart ?? Date.now())}
        onDepartureChange={handleDepartureTimeChange}
        onNow={handleNow}
        pageNumber={pageIndex + 1}
        pageJumpLoading={pageJumpLoading}
        canNext={
          pageIndex + 1 < pageStarts.length ||
          (board.status === "ready" && Boolean(board.nextStart))
        }
        canPrevious={pageIndex > 0}
        onNextPage={handleNextPage}
        onPreviousPage={handlePreviousPage}
        onSelectPage={handleSelectPage}
        onShowPrevious={handleLoadPrevious}
        previousLoading={previousLoading || history.status === "loading"}
        previousBatchSize={PREVIOUS_BATCH_SIZE}
        canShowPrevious={anchorStart === null && pageIndex === 0}
        routeWaiting={routeWaiting}
      />
    );
  }

  return (
    <div className="app-shell">
      <div
        className={`route-stage ${
          routeExiting ? "is-exiting" : ""
        } ${routeWaiting ? "is-waiting" : ""}`}
      >
        {content}
      </div>
      {routeLoading && <PageLoadingOverlay />}
      {currentTab && <BottomNav active={currentTab} />}
      <Toast key={toast?.id ?? "empty"} toast={toast} withNav={Boolean(currentTab)} />
      <InfoSheet open={infoOpen} onClose={closeInfo} />
    </div>
  );
}
