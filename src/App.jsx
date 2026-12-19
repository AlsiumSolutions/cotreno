import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONDUCTOR_CODE, QUICK_REPORT_COOLDOWN_MS } from "./lib/config";
import {
  XP_RULES,
  canWriteFreeText,
  getLevelInfo,
} from "./lib/levels";
import { containsOffensiveLanguage } from "./lib/moderation";
import { getPresetMessage } from "./lib/presetMessages";
import { getAllComments, getAllQuickReports } from "./lib/profile";
import { getQuickReport } from "./lib/quickReports";
import { loadState, saveState } from "./lib/seed";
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
import ProfileView from "./components/ProfileView";
import Toast from "./components/Toast";
import TrainView from "./components/TrainView";

const THEME_KEY = "cotreno:theme";
const CONDUCTOR_SESSION_KEY = "cotreno:conductor";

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
  if (parts[0] === "seguiti") return { name: "favorites" };
  if (parts[0] === "profilo") return { name: "profile" };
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
      message: `Aspetta ${Math.ceil(remaining / 1000)} secondi prima di pubblicare un altro commento.`,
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
      message: "Hai già pubblicato questo messaggio da poco.",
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
  const [state, setState] = useState(loadState);
  const [route, setRoute] = useState(readRoute);
  const [theme, setTheme] = useState(readTheme);
  const [conductorUnlocked, setConductorUnlocked] = useState(
    readConductorUnlocked,
  );
  const [toast, setToast] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const toastTimer = useRef(null);
  const levelInfo = useMemo(
    () => getLevelInfo(state.profile.xp),
    [state.profile.xp],
  );
  const previousLevelRef = useRef(levelInfo.level);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeTheme(theme);
  }, [theme]);

  useEffect(() => {
    const handleHashChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, route.id]);

  useEffect(() => {
    let title = "CoTreno — Il tuo treno, in tempo reale";
    if (route.name === "train") {
      const train = state.trains.find((item) => item.id === route.id);
      title = train
        ? `${train.categoryName} ${train.number} · CoTreno`
        : "Treno non trovato · CoTreno";
    } else if (route.name === "favorites") {
      title = "Treni seguiti · CoTreno";
    } else if (route.name === "profile") {
      title = "Profilo · CoTreno";
    }
    document.title = title;
  }, [route.name, route.id, state.trains]);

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
      notify(`Livello ${levelInfo.level} raggiunto! ${levelInfo.title}`, "success");
    }
    previousLevelRef.current = levelInfo.level;
  }, [levelInfo.level, levelInfo.title, notify]);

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
        wasFavorite ? "Treno rimosso dai seguiti" : "Treno aggiunto ai seguiti",
        wasFavorite ? "info" : "success",
      );
    },
    [notify, state.favorites],
  );

  const handleVote = useCallback(
    (source, ownerId, commentId, direction) => {
      if (direction !== 1 && direction !== -1) return;

      const target = findComment(state, source, ownerId, commentId);
      if (!target) return;
      if (target.authorId === "me") {
        notify("Non puoi votare un tuo commento", "info");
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
    [notify, state],
  );

  const handleAddComment = useCallback(
    (scope, ownerId, rawText, role) => {
      const trimmed = String(rawText ?? "").trim().slice(0, 280);
      if (!trimmed) return { ok: false, empty: true };

      if (role === "conductor" && !conductorUnlocked) {
        notify("Accesso capotreno richiesto", "warning");
        return { ok: false, auth: true };
      }

      if (!canWriteFreeText(levelInfo.level, role, conductorUnlocked)) {
        notify(
          "I commenti liberi si sbloccano al livello 4. Usa i messaggi rapidi, i quick report o l'accesso capotreno.",
          "warning",
        );
        return { ok: false, locked: true };
      }

      if (containsOffensiveLanguage(trimmed)) {
        notify(
          "Commento bloccato: linguaggio non consentito. Modificalo e riprova.",
          "warning",
        );
        return { ok: false, blocked: true };
      }

      const spam = detectSpamContent(trimmed);
      if (spam.isSpam) {
        notify(
          `Commento bloccato come spam: ${spam.reasons.join(", ")}.`,
          "warning",
        );
        return { ok: false, spam: true };
      }

      const antiSpam = checkCommentAntiSpam(state, trimmed);
      if (antiSpam) {
        notify(antiSpam.message, "info");
        return antiSpam;
      }

      const comment = createOwnComment({
        content: trimmed,
        role,
        level: levelInfo.level,
        scope,
      });

      setState((previous) =>
        addXp(
          appendComment(previous, scope, ownerId, comment),
          XP_RULES.comment,
        ),
      );

      notify(
        role === "conductor"
          ? "Pubblicato come capotreno · +10 XP"
          : "Commento pubblicato · +10 XP",
        "success",
      );
      return { ok: true, comment };
    },
    [conductorUnlocked, levelInfo.level, notify, state],
  );

  const handleAddPresetComment = useCallback(
    (scope, ownerId, presetId, role) => {
      const preset = getPresetMessage(presetId);
      if (!preset) return { ok: false, invalid: true };

      if (role === "conductor" && !conductorUnlocked) {
        notify("Accesso capotreno richiesto", "warning");
        return { ok: false, auth: true };
      }

      const antiSpam = checkCommentAntiSpam(state, preset.message);
      if (antiSpam) {
        notify(antiSpam.message, "info");
        return antiSpam;
      }

      const comment = createOwnComment({
        content: preset.message,
        role,
        level: levelInfo.level,
        scope,
      });

      setState((previous) =>
        addXp(
          appendComment(previous, scope, ownerId, comment),
          XP_RULES.comment,
        ),
      );

      notify(
        role === "conductor"
          ? "Messaggio rapido pubblicato come capotreno · +10 XP"
          : "Messaggio rapido pubblicato · +10 XP",
        "success",
      );
      return { ok: true, comment };
    },
    [conductorUnlocked, levelInfo.level, notify, state],
  );

  const handleAddQuickReport = useCallback(
    (scope, ownerId, reportType) => {
      const report = getQuickReport(reportType);
      if (!report) return { ok: false, invalid: true };

      const now = Date.now();
      const alreadySent = reportsForScope(state, scope, ownerId).some(
        (item) =>
          item.authorId === "me" &&
          item.reportType === report.id &&
          now - new Date(item.createdAt).getTime() <
            QUICK_REPORT_COOLDOWN_MS,
      );
      if (alreadySent) {
        notify("Hai già inviato questo quick report da poco", "info");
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
          `Aspetta ${Math.ceil(remaining / 1000)} secondi prima di inviare un altro quick report.`,
          "info",
        );
        return { ok: false, rateLimited: true };
      }

      const entry = {
        id: makeId(),
        reportType: report.id,
        authorId: "me",
        createdAt: new Date(now).toISOString(),
      };

      setState((previous) =>
        addXp(
          appendReport(previous, scope, ownerId, entry),
          XP_RULES.quickReport,
        ),
      );

      notify(`Quick report: ${report.label} · +20 XP`, "success");
      return { ok: true, report: entry };
    },
    [notify, state],
  );

  const handleReportSpam = useCallback(
    (source, ownerId, commentId) => {
      const target = findComment(state, source, ownerId, commentId);
      if (!target) return;
      if (target.authorId === "me") {
        notify("Non puoi segnalare un tuo commento", "info");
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
        notify("Commento nascosto per spam", "warning");
      } else {
        notify(
          `Segnalazione spam inviata (${nextCount}/${SPAM_REPORT_THRESHOLD})`,
          "info",
        );
      }
    },
    [notify, state],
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
      notify("Nome aggiornato");
      return true;
    },
    [notify],
  );

  const handleUnlockConductor = useCallback(
    (code) => {
      if (normalizeCode(code) !== CONDUCTOR_CODE) return false;
      setConductorUnlocked(true);
      writeConductorUnlocked(true);
      notify("Accesso capotreno attivo", "success");
      return true;
    },
    [notify],
  );

  const handleLockConductor = useCallback(() => {
    setConductorUnlocked(false);
    writeConductorUnlocked(false);
    notify("Accesso capotreno disattivato", "info");
  }, [notify]);

  const handleToggleTheme = useCallback(() => {
    setTheme((previous) => (previous === "dark" ? "light" : "dark"));
  }, []);

  const openInfo = useCallback(() => setInfoOpen(true), []);
  const closeInfo = useCallback(() => setInfoOpen(false), []);

  const currentTab =
    route.name === "home" || route.name === "favorites" || route.name === "profile"
      ? route.name
      : null;

  let content;
  if (route.name === "train") {
    const train = state.trains.find((item) => item.id === route.id);
    const trainRoute = train
      ? state.routes.find((item) => item.id === train.routeId)
      : null;
    content = train ? (
      <TrainView
        key={train.id}
        train={train}
        route={trainRoute}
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
    ) : (
      <NotFoundView />
    );
  } else if (route.name === "favorites") {
    content = (
      <FavoritesView
        state={state}
        onToggleFavorite={handleToggleFavorite}
      />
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
  } else {
    content = (
      <HomeView
        state={state}
        levelInfo={levelInfo}
        onToggleFavorite={handleToggleFavorite}
      />
    );
  }

  return (
    <div className="app-shell">
      {content}
      {currentTab && <BottomNav active={currentTab} />}
      <Toast key={toast?.id ?? "empty"} toast={toast} withNav={Boolean(currentTab)} />
      <InfoSheet open={infoOpen} onClose={closeInfo} />
    </div>
  );
}
