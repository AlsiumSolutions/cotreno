import { FREE_TEXT_MIN_LEVEL, getLevelInfo } from "./levels.js";
import {
  getQuickReport,
  isReportActive,
  optionsForType,
} from "./quickReports.js";
import { FL5_ROUTE, RAIL_LINES, getRailLineForNames } from "./fl5.js";

export const STATE_VERSION = 4;
export const STATE_KEY = "cotreno:v4";
const LEGACY_STATE_KEY = "cotreno:v3";
export const SEED_CONTENT_VERSION = 2;
export const DEFAULT_PROFILE_NAME = "Marta Ricci";
/** Profilo demo: livello 3, a 9 XP dal livello 4. */
export const INITIAL_PROFILE_XP = 441;

export const SAMPLE_USERS = [
  { id: "seed-m-ferri", name: "M. Ferri", level: 8, isConductor: true },
  { id: "seed-l-basso", name: "L. Basso", level: 7, isConductor: true },
  { id: "seed-giulia-r", name: "Giulia R.", level: 3 },
  { id: "seed-marco-b", name: "Marco B.", level: 2 },
  { id: "seed-federica-d", name: "Federica D.", level: 4 },
  { id: "seed-alessandro-p", name: "Alessandro P.", level: 3 },
  { id: "seed-noemi-l", name: "Noemi L.", level: 2 },
  { id: "seed-roberto-c", name: "Roberto C.", level: 4 },
  { id: "seed-camilla-s", name: "Camilla S.", level: 3 },
  { id: "seed-francesca-t", name: "Francesca T.", level: 5 },
  { id: "seed-tommaso-e", name: "Tommaso E.", level: 2 },
  { id: "seed-arianna-b", name: "Arianna B.", level: 3 },
  { id: "seed-stefano-c", name: "Stefano C.", level: 4 },
  { id: "seed-rosa-m", name: "Rosa M.", level: 2 },
  { id: "seed-pietro-g", name: "Pietro G.", level: 1 },
  { id: "seed-valentina-b", name: "Valentina B.", level: 3 },
  { id: "seed-simone-a", name: "Simone A.", level: 2 },
  { id: "seed-elena-c", name: "Elena C.", level: 3 },
  { id: "seed-davide-l", name: "Davide L.", level: 2 },
  { id: "seed-chiara-v", name: "Chiara V.", level: 4 },
  { id: "seed-s-moretti", name: "S. Moretti", level: 6, isConductor: true },
  { id: "seed-c-greco", name: "C. Greco", level: 7, isConductor: true },
  { id: "seed-a-rinaldi", name: "A. Rinaldi", level: 6, isConductor: true },
  { id: "seed-d-esposito", name: "D. Esposito", level: 5, isConductor: true },
  { id: "seed-m-gallo", name: "M. Gallo", level: 2 },
  { id: "seed-e-rizzo", name: "E. Rizzo", level: 3 },
  { id: "seed-a-haddad", name: "A. Haddad", level: 2 },
  { id: "seed-l-chen", name: "L. Chen", level: 3 },
  { id: "seed-k-okafor", name: "K. Okafor", level: 2 },
  { id: "seed-p-singh", name: "P. Singh", level: 3 },
  { id: "seed-g-esposito", name: "G. Esposito", level: 5 },
  { id: "seed-i-romano", name: "I. Romano", level: 4 },
  { id: "seed-n-vitale", name: "N. Vitale", level: 5 },
  { id: "seed-p-lombardi", name: "P. Lombardi", level: 4 },
  { id: "seed-s-marchetti", name: "S. Marchetti", level: 5 },
  { id: "seed-t-ferrara", name: "T. Ferrara", level: 4 },
  { id: "seed-v-pellegrini", name: "V. Pellegrini", level: 5 },
  { id: "seed-z-caruso", name: "Z. Caruso", level: 4 },
];

const CONDUCTORS = SAMPLE_USERS.filter((user) => user.isConductor);
const PASSENGERS = SAMPLE_USERS.filter((user) => !user.isConductor);
const SAMPLE_USER_IDS = new Set(SAMPLE_USERS.map((user) => user.id));

const NORMAL_COMMENTS = [
  "C'è molta gente in banchina, conviene arrivare con un po' di anticipo.",
  "Ci sono posti liberi e la carrozza è tranquilla.",
  "Aria condizionata un po' forte, meglio portare una giacca.",
  "Treno quasi vuoto, ottimo.",
  "In carrozza 3 c'è molto caldo, spostatevi se potete.",
  "Il personale è gentile e gli annunci si sentono bene.",
  "Tutto regolare, si parte.",
  "Controllate il binario, a volte cambia all'ultimo.",
  "C'è un po' di confusione in stazione ma il treno è confermato.",
  "Confermo, oggi il treno è puntuale.",
  "Poco affollamento, si trova posto facilmente.",
  "Le porte si aprono solo sul lato giusto, fate attenzione.",
];

const DELAYED_COMMENTS = [
  "Confermo il ritardo, il display non è ancora aggiornato.",
  "Speriamo di recuperare per strada.",
  "C'è molta gente in banchina e il treno è in ritardo.",
  "Il capotreno ha appena avvisato del ritardo.",
];

const CANCELLED_COMMENTS = [
  "Peccato, la corsa è stata cancellata.",
  "Speriamo in una soluzione alternativa.",
  "Il display segnala la soppressione, controllate le informazioni.",
];

const OWN_COMMENTS = [
  "Sono in banchina, il treno è confermato.",
  "Tutto regolare, attendo la partenza.",
  "C'è posto a sedere e il treno è tranquillo.",
];

const OWN_COMMENT_UPVOTES = 23;

// Testi dei messaggi rapidi (stessi del dropdown dei preset).
// I profili sotto il livello 4 possono usare solo questi contenuti.
const PRESET_COMMENTS_NORMAL = [
  "Tutto regolare, nessun ritardo.",
  "Ci sono posti liberi.",
  "C'è molto affollamento.",
  "C'è molta gente, si viaggia in piedi.",
  "Gli annunci in stazione sono chiari.",
  "Non ci sono annunci in stazione.",
  "Il binario è confermato.",
  "Attenzione: binario cambiato.",
  "I bagni a bordo funzionano.",
  "I bagni a bordo non funzionano.",
  "L'aria condizionata è accesa.",
  "L'aria condizionata non funziona.",
];

const PRESET_COMMENTS_DELAYED = [
  "Confermo il ritardo segnalato.",
  "Il treno è in ritardo.",
  "C'è molto affollamento.",
  "C'è molta gente, si viaggia in piedi.",
  "Gli annunci in stazione sono chiari.",
  "Non ci sono annunci in stazione.",
  "Il binario è confermato.",
  "Attenzione: binario cambiato.",
  "I bagni a bordo funzionano.",
  "I bagni a bordo non funzionano.",
];

const PRESET_COMMENTS_CANCELLED = [
  "Il treno è stato soppresso.",
  "Non ci sono annunci in stazione.",
  "Gli annunci in stazione sono chiari.",
  "Il binario è confermato.",
];

function presetPoolForTrain(train) {
  if (train?.status === "soppresso") return PRESET_COMMENTS_CANCELLED;
  if ((Number(train?.delayMin) || 0) > 0) return PRESET_COMMENTS_DELAYED;
  return PRESET_COMMENTS_NORMAL;
}

function presetPoolForRoute() {
  return PRESET_COMMENTS_NORMAL;
}

function commentContentForUser(user, freePool, presetPool, seed, offset) {
  const pool =
    Number(user?.level) >= FREE_TEXT_MIN_LEVEL ? freePool : presetPool;
  return pick(pool, seed, offset);
}

function ownCommentContent(train, level, seed, offset = 0) {
  const pool =
    Number(level) >= FREE_TEXT_MIN_LEVEL
      ? OWN_COMMENTS
      : presetPoolForTrain(train);
  return pick(pool, seed, offset);
}

function stableHash(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 1_000_003;
  }
  return hash;
}

function pick(list, seed, offset = 0) {
  return list[Math.abs(seed + offset) % list.length];
}

function pickDistinct(list, seed, count) {
  const chosen = [];
  let offset = 0;
  while (chosen.length < count && offset < list.length * 2) {
    const candidate = list[Math.abs(seed + offset * 7) % list.length];
    if (!chosen.some((item) => item.id === candidate.id)) {
      chosen.push(candidate);
    }
    offset += 1;
  }
  return chosen;
}

function minutesAgo(minutes, now = Date.now()) {
  return new Date(now - minutes * 60_000).toISOString();
}

function makeComment({
  id,
  authorId,
  authorName = null,
  authorLevel,
  isConductor = false,
  scope = "train",
  content,
  createdAt,
  upvotes = 0,
  downvotes = 0,
  userVote = 0,
}) {
  return {
    id,
    authorId,
    authorName,
    authorLevel,
    isConductor,
    scope,
    content,
    createdAt,
    upvotes,
    downvotes,
    userVote,
    spamReports: 0,
  };
}

function makeReport({
  id,
  reportType,
  authorId,
  authorName = null,
  authorLevel,
  createdAt,
  removedAt = null,
  replacedBy = null,
}) {
  return {
    id,
    reportType,
    authorId,
    authorName,
    authorLevel,
    createdAt,
    removedAt,
    replacedBy,
  };
}

function punctualityOption(train) {
  if (train.status === "soppresso") return "cancelled";
  const delay = Math.max(0, Number(train.delayMin) || 0);
  if (delay > 0) return "delay";
  return "on_time";
}

function randomOptionForType(typeId, seed) {
  const options = optionsForType(typeId);
  return pick(options, seed).id;
}

function differentOptionForType(typeId, currentOptionId, seed) {
  const options = optionsForType(typeId);
  if (options.length < 2) return currentOptionId;
  const currentIndex = options.findIndex((option) => option.id === currentOptionId);
  if (currentIndex < 0) return pick(options, seed).id;
  const offset = 1 + (Math.abs(seed) % (options.length - 1));
  return options[(currentIndex + offset) % options.length].id;
}

function seedTrainContent(train) {
  const seed = stableHash(train.id);
  const now = Date.now();
  const conductor = pick(CONDUCTORS, seed);
  const passengers = pickDistinct(PASSENGERS, seed, 3);
  const presetPool = presetPoolForTrain(train);
  const comments = [];
  const reports = [];

  let conductorText = "Treno confermato, partenza regolare. Seguite i display per il binario.";
  if (train.status === "soppresso") {
    conductorText =
      "La corsa è soppressa per un guasto alla linea. Seguite i display per le alternative.";
  } else if (train.status === "in-viaggio") {
    conductorText = "Viaggiamo regolari, prossime fermate secondo orario.";
  } else if ((Number(train.delayMin) || 0) > 0) {
    conductorText = `Siamo in partenza con circa ${train.delayMin} minuti di ritardo. Vi aggiorno durante il viaggio.`;
  } else if (train.status === "arrivato") {
    conductorText = "Corsa conclusa, viaggio regolare.";
  }
  if (conductor.level < FREE_TEXT_MIN_LEVEL) {
    conductorText = pick(presetPool, seed, 1);
  }

  comments.push(
    makeComment({
      id: `${train.id}-seed-c0`,
      authorId: conductor.id,
      authorName: conductor.name,
      authorLevel: conductor.level,
      isConductor: true,
      content: conductorText,
      createdAt: minutesAgo(2 + (seed % 12), now),
      upvotes: 8 + (seed % 12),
      downvotes: seed % 3 === 0 ? 1 : 0,
    }),
  );

  const commentPool =
    train.status === "soppresso"
      ? CANCELLED_COMMENTS
      : (Number(train.delayMin) || 0) > 0
        ? DELAYED_COMMENTS
        : NORMAL_COMMENTS;

  passengers.forEach((passenger, index) => {
    const pool = index === 2 ? NORMAL_COMMENTS : commentPool;
    comments.push(
      makeComment({
        id: `${train.id}-seed-c${index + 1}`,
        authorId: passenger.id,
        authorName: passenger.name,
        authorLevel: passenger.level,
        content: commentContentForUser(
          passenger,
          pool,
          presetPool,
          seed,
          index + 2,
        ),
        createdAt: minutesAgo(3 + ((seed + index * 11) % 35), now),
        upvotes: (seed + index * 3) % 9,
        downvotes: (seed + index) % 7 === 0 ? 1 : 0,
      }),
    );
  });

  const [userA, userB, userC] = passengers;
  const activeCreatedAt = minutesAgo(2 + (seed % 9), now);

  if (train.status === "soppresso") {
    const activePunctuality = `${train.id}-seed-r-punctuality`;
    const previousPunctuality = `${activePunctuality}-old`;
    reports.push(
      makeReport({
        id: previousPunctuality,
        reportType: "on_time",
        authorId: userA.id,
        authorName: userA.name,
        authorLevel: userA.level,
        createdAt: minutesAgo(28 + (seed % 30), now),
        removedAt: minutesAgo(1 + (seed % 5), now),
        replacedBy: activePunctuality,
      }),
      makeReport({
        id: activePunctuality,
        reportType: "cancelled",
        authorId: userA.id,
        authorName: userA.name,
        authorLevel: userA.level,
        createdAt: activeCreatedAt,
      }),
      makeReport({
        id: `${train.id}-seed-r-platform`,
        reportType: randomOptionForType("platform", seed + 7),
        authorId: userB.id,
        authorName: userB.name,
        authorLevel: userB.level,
        createdAt: minutesAgo(4 + (seed % 11), now),
      }),
      makeReport({
        id: `${train.id}-seed-r-services`,
        reportType: randomOptionForType("services", seed + 13),
        authorId: userC.id,
        authorName: userC.name,
        authorLevel: userC.level,
        createdAt: minutesAgo(5 + (seed % 14), now),
      }),
    );
  } else {
    const crowdingActive = randomOptionForType("crowding", seed);
    const crowdingPrevious = differentOptionForType(
      "crowding",
      crowdingActive,
      seed + 3,
    );
    const crowdingActiveId = `${train.id}-seed-r-crowding`;
    const crowdingPreviousId = `${crowdingActiveId}-old`;
    const punctualityActive = punctualityOption(train);
    const punctualityPrevious =
      punctualityActive === "on_time" ? "delay" : "on_time";
    const punctualityId = `${train.id}-seed-r-punctuality`;
    const punctualityPreviousId = `${punctualityId}-old`;
    const thirdType = pick(["platform", "announcements", "services"], seed);
    const thirdTypeOption = randomOptionForType(thirdType, seed + 17);

    reports.push(
      makeReport({
        id: crowdingPreviousId,
        reportType: crowdingPrevious,
        authorId: userA.id,
        authorName: userA.name,
        authorLevel: userA.level,
        createdAt: minutesAgo(32 + (seed % 25), now),
        removedAt: minutesAgo(2 + (seed % 4), now),
        replacedBy: crowdingActiveId,
      }),
      makeReport({
        id: crowdingActiveId,
        reportType: crowdingActive,
        authorId: userA.id,
        authorName: userA.name,
        authorLevel: userA.level,
        createdAt: activeCreatedAt,
      }),
      makeReport({
        id: punctualityPreviousId,
        reportType: punctualityPrevious,
        authorId: userB.id,
        authorName: userB.name,
        authorLevel: userB.level,
        createdAt: minutesAgo(25 + (seed % 20), now),
        removedAt: minutesAgo(2 + (seed % 4), now),
        replacedBy: punctualityId,
      }),
      makeReport({
        id: punctualityId,
        reportType: punctualityActive,
        authorId: userB.id,
        authorName: userB.name,
        authorLevel: userB.level,
        createdAt: minutesAgo(3 + (seed % 8), now),
      }),
      makeReport({
        id: `${train.id}-seed-r-${thirdType}`,
        reportType: thirdTypeOption,
        authorId: userC.id,
        authorName: userC.name,
        authorLevel: userC.level,
        createdAt: minutesAgo(6 + (seed % 15), now),
      }),
    );
  }

  reports.push(
    makeReport({
      id: `${train.id}-seed-r-conductor`,
      reportType: randomOptionForType("announcements", seed + 31),
      authorId: conductor.id,
      authorName: conductor.name,
      authorLevel: conductor.level,
      createdAt: minutesAgo(7 + (seed % 18), now),
    }),
  );

  return { comments, reports };
}

function seedRouteContent(line = FL5_ROUTE) {
  const seed = stableHash(line.id);
  const now = Date.now();
  const conductor = pick(CONDUCTORS, seed + 5);
  const passengers = pickDistinct(PASSENGERS, seed + 9, 2);
  const presetPool = presetPoolForRoute();
  const conductorContent =
    conductor.level < FREE_TEXT_MIN_LEVEL
      ? pick(presetPool, seed, 1)
      : `Circolazione regolare sulla linea ${line.label}. Seguite i display in stazione per eventuali aggiornamenti.`;
  const firstPassengerContent =
    passengers[0].level < FREE_TEXT_MIN_LEVEL
      ? pick(presetPool, seed, 2)
      : `Oggi la linea ${line.label} è abbastanza puntuale.`;
  const secondPassengerContent =
    passengers[1].level < FREE_TEXT_MIN_LEVEL
      ? pick(presetPool, seed, 3)
      : "Ricordatevi che in alcuni orari i treni sono più affollati.";
  const comments = [
    makeComment({
      id: `${line.id}-route-seed-c0`,
      authorId: conductor.id,
      authorName: conductor.name,
      authorLevel: conductor.level,
      isConductor: true,
      scope: "route",
      content: conductorContent,
      createdAt: minutesAgo(9, now),
      upvotes: 13,
      downvotes: 1,
    }),
    makeComment({
      id: `${line.id}-route-seed-c1`,
      authorId: passengers[0].id,
      authorName: passengers[0].name,
      authorLevel: passengers[0].level,
      scope: "route",
      content: firstPassengerContent,
      createdAt: minutesAgo(14, now),
      upvotes: 6,
    }),
    makeComment({
      id: `${line.id}-route-seed-c2`,
      authorId: passengers[1].id,
      authorName: passengers[1].name,
      authorLevel: passengers[1].level,
      scope: "route",
      content: secondPassengerContent,
      createdAt: minutesAgo(21, now),
      upvotes: 4,
    }),
  ];

  const crowdingOption = "crowded";
  const crowdingPrevious = "seats";
  return {
    comments,
    reports: [
      makeReport({
        id: `${line.id}-route-seed-r-crowding-old`,
        reportType: crowdingPrevious,
        authorId: passengers[0].id,
        authorName: passengers[0].name,
        authorLevel: passengers[0].level,
        createdAt: minutesAgo(38, now),
        removedAt: minutesAgo(8, now),
        replacedBy: `${line.id}-route-seed-r-crowding`,
      }),
      makeReport({
        id: `${line.id}-route-seed-r-crowding`,
        reportType: crowdingOption,
        authorId: passengers[0].id,
        authorName: passengers[0].name,
        authorLevel: passengers[0].level,
        createdAt: minutesAgo(7, now),
      }),
      makeReport({
        id: `${line.id}-route-seed-r-platform`,
        reportType: "platform_confirmed",
        authorId: passengers[1].id,
        authorName: passengers[1].name,
        authorLevel: passengers[1].level,
        createdAt: minutesAgo(11, now),
      }),
      makeReport({
        id: `${line.id}-route-seed-r-conductor`,
        reportType: "announcements_ok",
        authorId: conductor.id,
        authorName: conductor.name,
        authorLevel: conductor.level,
        createdAt: minutesAgo(6, now),
      }),
    ],
  };
}

function mergeSampleComments(existingComments, generatedComments) {
  const oldById = new Map(
    existingComments
      .filter((comment) => SAMPLE_USER_IDS.has(comment.authorId))
      .map((comment) => [comment.id, comment]),
  );
  const preserved = existingComments.filter(
    (comment) => !SAMPLE_USER_IDS.has(comment.authorId),
  );
  const generated = generatedComments.map((comment) => {
    const old = oldById.get(comment.id);
    if (!old) return comment;
    return {
      ...comment,
      upvotes: old.upvotes,
      downvotes: old.downvotes,
      userVote: old.userVote,
      spamReports: old.spamReports,
    };
  });
  return [...preserved, ...generated];
}

function mergeSampleReports(existingReports, generatedReports) {
  const preserved = existingReports.filter(
    (report) => !SAMPLE_USER_IDS.has(report.authorId),
  );
  return [...preserved, ...generatedReports];
}

/**
 * Aggiorna una sola volta i contenuti demo di community già salvati,
 * preservando commenti e segnalazioni del profilo locale.
 */
function refreshSampleCommunity(state) {
  if (state.seed?.contentVersion === SEED_CONTENT_VERSION) return state;

  const nextXp = Math.max(
    Number(state.profile?.xp) || 0,
    INITIAL_PROFILE_XP,
  );
  const ownLevel = getLevelInfo(nextXp).level;
  const trains = state.trains.map((train) => {
    if (!train.seeded) return train;
    const seed = seedTrainContent(train);
    const comments = mergeSampleComments(train.comments, seed.comments).map(
      (comment) => {
        if (comment.authorId !== "me" || comment.id !== `${train.id}-me-c1`) {
          return comment;
        }
        return {
          ...comment,
          authorLevel: ownLevel,
          content: ownCommentContent(train, ownLevel, stableHash(train.id)),
          upvotes: OWN_COMMENT_UPVOTES,
        };
      },
    );
    return {
      ...train,
      comments,
      reports: mergeSampleReports(train.reports, seed.reports),
    };
  });

  const routeComments = {};
  const routeReports = {};
  for (const line of RAIL_LINES) {
    const seed = seedRouteContent(line);
    routeComments[line.id] = mergeSampleComments(
      state.routeComments?.[line.id] ?? [],
      seed.comments,
    );
    routeReports[line.id] = mergeSampleReports(
      state.routeReports?.[line.id] ?? [],
      seed.reports,
    );
  }

  return {
    ...state,
    profile: { ...state.profile, xp: nextXp },
    trains,
    users: SAMPLE_USERS,
    routeComments,
    routeReports,
    seed: { ...state.seed, contentVersion: SEED_CONTENT_VERSION },
  };
}

function ensureRoutes(state) {
  const routes = RAIL_LINES.map((line) => ({ ...line }));
  const routeComments = {};
  const routeReports = {};
  let changed = !state.seed?.route;

  for (const line of RAIL_LINES) {
    const existingComments = Array.isArray(state.routeComments?.[line.id])
      ? state.routeComments[line.id].map(repairComment).filter(Boolean)
      : [];
    const existingReports = Array.isArray(state.routeReports?.[line.id])
      ? state.routeReports[line.id].map(repairReport).filter(Boolean)
      : [];

    if (existingComments.length > 0 || existingReports.length > 0) {
      routeComments[line.id] = existingComments;
      routeReports[line.id] = existingReports;
    } else {
      const seed = seedRouteContent(line);
      routeComments[line.id] = seed.comments;
      routeReports[line.id] = seed.reports;
      changed = true;
    }
  }

  const hasAllRoutes = RAIL_LINES.every((line) =>
    state.routes?.some((route) => route.id === line.id),
  );
  if (!changed && hasAllRoutes) return state;

  return {
    ...state,
    routes,
    routeComments,
    routeReports,
    seed: { ...state.seed, route: true },
  };
}

export function createInitialState({ profileName } = {}) {
  return ensureRoutes({
    version: STATE_VERSION,
    profile: {
      name: profileName || DEFAULT_PROFILE_NAME,
      xp: INITIAL_PROFILE_XP,
      rewardedUpvotes: [],
    },
    favorites: [],
    routes: [],
    routeComments: {},
    routeReports: {},
    trains: [],
    users: SAMPLE_USERS,
    seed: {
      own: false,
      route: false,
      contentVersion: SEED_CONTENT_VERSION,
    },
  });
}

function readLegacyProfileName() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(LEGACY_STATE_KEY);
    if (!raw) return null;
    const oldState = JSON.parse(raw);
    const name = oldState?.profile?.name;
    if (typeof name === "string" && name.trim()) {
      return name.trim().slice(0, 24);
    }
  } catch {
    // Lo stato precedente non è leggibile: partiamo dal profilo predefinito.
  }
  return null;
}

function repairComment(comment) {
  if (!comment || typeof comment.content !== "string") return null;
  const id = typeof comment.id === "string" ? comment.id : null;
  if (!id) return null;
  return {
    id,
    authorId: typeof comment.authorId === "string" ? comment.authorId : "seed",
    authorName:
      typeof comment.authorName === "string" ? comment.authorName : null,
    authorLevel: Math.max(1, Number(comment.authorLevel) || 1),
    isConductor: Boolean(comment.isConductor),
    scope: comment.scope === "route" ? "route" : "train",
    content: comment.content,
    createdAt:
      typeof comment.createdAt === "string"
        ? comment.createdAt
        : new Date().toISOString(),
    upvotes: Math.max(0, Number(comment.upvotes) || 0),
    downvotes: Math.max(0, Number(comment.downvotes) || 0),
    userVote: [1, -1].includes(comment.userVote) ? comment.userVote : 0,
    spamReports: Math.max(0, Number(comment.spamReports) || 0),
  };
}

function repairReport(report) {
  if (!report || typeof report.id !== "string") return null;
  const config = getQuickReport(report.reportType);
  if (!config) return null;
  return {
    id: report.id,
    reportType: config.id,
    authorId:
      typeof report.authorId === "string" ? report.authorId : "seed-community",
    authorName:
      typeof report.authorName === "string" ? report.authorName : null,
    authorLevel: Math.max(1, Number(report.authorLevel) || 1),
    createdAt:
      typeof report.createdAt === "string"
        ? report.createdAt
        : new Date().toISOString(),
    removedAt:
      typeof report.removedAt === "string" ? report.removedAt : null,
    replacedBy:
      typeof report.replacedBy === "string" ? report.replacedBy : null,
  };
}

function repairState(state) {
  if (!state || state.version !== STATE_VERSION || !Array.isArray(state.trains)) {
    return null;
  }

  const users = Array.isArray(state.users) ? state.users : SAMPLE_USERS;
  const trains = state.trains
    .filter((train) => train && typeof train.id === "string")
    .filter(
      (train) =>
        !train.from ||
        !train.to ||
        String(train.from).trim().toUpperCase() !==
          String(train.to).trim().toUpperCase(),
    )
    .map((train) => {
      const line =
        getRailLineForNames(
          train.origin ?? train.from,
          train.destination ?? train.to,
        ) ??
        RAIL_LINES.find((item) => item.id === train.routeId) ??
        FL5_ROUTE;
      return {
        ...train,
        category: line.category,
        categoryName: line.categoryName,
        routeId: line.id,
        comments: Array.isArray(train.comments)
          ? train.comments.map(repairComment).filter(Boolean)
          : [],
        reports: Array.isArray(train.reports)
          ? train.reports.map(repairReport).filter(Boolean)
          : [],
        seeded: Boolean(train.seeded),
      };
    });

  const favorites = Array.isArray(state.favorites)
    ? state.favorites.filter((id) => typeof id === "string")
    : [];

  const repaired = ensureRoutes({
    version: STATE_VERSION,
    profile: {
      name:
        typeof state.profile?.name === "string" && state.profile.name.trim()
          ? state.profile.name.trim().slice(0, 24)
          : DEFAULT_PROFILE_NAME,
      xp: Math.max(0, Number(state.profile?.xp) || 0),
      rewardedUpvotes: Array.isArray(state.profile?.rewardedUpvotes)
        ? state.profile.rewardedUpvotes.filter((id) => typeof id === "string")
        : [],
    },
    favorites,
    routes: RAIL_LINES,
    routeComments: state.routeComments ?? {},
    routeReports: state.routeReports ?? {},
    trains,
    users,
    seed: {
      own: Boolean(state.seed?.own),
      route: Boolean(state.seed?.route),
      contentVersion: Number(state.seed?.contentVersion) || 0,
    },
  });
  return refreshSampleCommunity(repaired);
}

export function loadState() {
  try {
    if (typeof localStorage === "undefined") {
      return createInitialState({ profileName: null });
    }
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const repaired = repairState(saved);
      if (repaired) return repaired;
    }
  } catch {
    // Storage non disponibile o stato corrotto: ripartiamo da uno stato pulito.
  }
  return createInitialState({ profileName: readLegacyProfileName() });
}

export function saveState(state) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    }
  } catch {
    // Lo stato resta in memoria anche se lo storage non è disponibile.
  }
}

function addUniqueReports(existing, additions) {
  const ids = new Set(existing.map((report) => report.id));
  return [...existing, ...additions.filter((report) => !ids.has(report.id))];
}

function addUniqueComments(existing, additions) {
  const ids = new Set(existing.map((comment) => comment.id));
  return [...existing, ...additions.filter((comment) => !ids.has(comment.id))];
}

function seedOwnContent(state) {
  if (state.seed.own) return state;
  const candidates = [...state.trains]
    .sort(
      (a, b) =>
        new Date(a.departure ?? 0).getTime() -
        new Date(b.departure ?? 0).getTime(),
    )
    .slice(0, 3);
  if (candidates.length < 3) return state;

  const ownLevel = getLevelInfo(state.profile.xp).level;
  const now = Date.now();
  const nextTrains = state.trains.map((train) => {
    const index = candidates.findIndex((candidate) => candidate.id === train.id);
    if (index < 0) return train;

    const ownCommentId = `${train.id}-me-c1`;
    const ownReportTypeByScope = ["crowding", "services", "platform"][index];
    const ownReportOption = pick(
      optionsForType(ownReportTypeByScope),
      stableHash(`${train.id}-me`),
    ).id;
    const ownReportId = `${train.id}-me-r-${ownReportTypeByScope}`;

    const comment = makeComment({
      id: ownCommentId,
      authorId: "me",
      authorName: null,
      authorLevel: ownLevel,
      content: ownCommentContent(
        train,
        ownLevel,
        stableHash(train.id),
        index,
      ),
      createdAt: minutesAgo(2 + index * 3, now),
      upvotes: OWN_COMMENT_UPVOTES,
    });
    const report = makeReport({
      id: ownReportId,
      reportType: ownReportOption,
      authorId: "me",
      authorName: null,
      authorLevel: ownLevel,
      createdAt: minutesAgo(1 + index * 2, now),
    });

    return {
      ...train,
      comments: addUniqueComments(train.comments, [comment]),
      reports: addUniqueReports(train.reports, [report]),
    };
  });

  const rewardedIds = [];
  const trainsWithVotes = nextTrains.map((train) => {
    if (!candidates.some((candidate) => candidate.id === train.id)) return train;
    if (rewardedIds.length >= 3) return train;
    const conductorComment = train.comments.find(
      (comment) => comment.isConductor && comment.authorId !== "me",
    );
    if (!conductorComment) return train;
    rewardedIds.push(conductorComment.id);
    return {
      ...train,
      comments: train.comments.map((comment) =>
        comment.id === conductorComment.id
          ? {
              ...comment,
              userVote: 1,
              upvotes: Math.max(0, Number(comment.upvotes) || 0) + 1,
            }
          : comment,
      ),
    };
  });

  return {
    ...state,
    trains: trainsWithVotes,
    profile: {
      ...state.profile,
      rewardedUpvotes: [
        ...new Set([...state.profile.rewardedUpvotes, ...rewardedIds]),
      ],
    },
    seed: { ...state.seed, own: true },
  };
}

/**
 * Integra i treni reali scaricati nel stato, senza perdere commenti e
 * segnalazioni già presenti. I nuovi trip ricevono il contenuto community
 * di esempio; il profilo dell'utente corrente viene inizializzato una volta.
 */
export function mergeLiveTrains(state, incomingTrains) {
  const nextTrains = [...state.trains];
  let changed = false;

  for (const incoming of incomingTrains) {
    if (!incoming?.id) continue;
    const index = nextTrains.findIndex((train) => train.id === incoming.id);
    if (index >= 0) {
      const existing = nextTrains[index];
      nextTrains[index] = {
        ...existing,
        ...incoming,
        comments: existing.comments,
        reports: existing.reports,
        seeded: existing.seeded,
      };
      changed = true;
      continue;
    }

    const seed = seedTrainContent(incoming);
    nextTrains.push({
      ...incoming,
      comments: seed.comments,
      reports: seed.reports,
      seeded: true,
    });
    changed = true;
  }

  let next = changed ? { ...state, trains: nextTrains } : state;
  next = ensureRoutes(next);

  return seedOwnContent(next);
}

export function ensureInitialSeed(state) {
  return seedOwnContent(
    ensureRoutes({
      ...state,
      users: state.users ?? SAMPLE_USERS,
      seed: state.seed ?? { own: false, route: false },
    }),
  );
}

export function getSampleUser(userId) {
  if (!SAMPLE_USER_IDS.has(userId)) return null;
  return SAMPLE_USERS.find((user) => user.id === userId) ?? null;
}

/** Mantiene compatibilità con i test e gli strumenti che usano questo nome. */
export function createSeedState() {
  return createInitialState();
}

export { isReportActive };
