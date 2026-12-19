import { formatTime } from "./format.js";
import {
  calculateXpFromContributions,
  getAllComments,
  getProfileStats,
} from "./profile.js";
import { getQuickReport } from "./quickReports.js";

const MINUTE = 60_000;

export const STORAGE_KEY = "cotreno:v3";
export const STATE_VERSION = 3;
export const DEFAULT_PROFILE_NAME = "Marta Ricci";

/** Livelli della community per i profili che compaiono nei thread. */
const AUTHOR_LEVELS = {
  "M. Ferri": 8,
  "L. Basso": 7,
  "Giulia R.": 3,
  "Marco B.": 2,
  "Davide L.": 1,
  "Elena C.": 4,
  "Sara P.": 2,
  "Luca M.": 5,
  "Chiara V.": 1,
  "Andrea F.": 3,
  "Martina G.": 2,
  "Paolo D.": 4,
  "Francesca T.": 5,
  "Matteo S.": 2,
  "Ilaria N.": 3,
  "Roberto C.": 6,
  "Valentina B.": 3,
  "Simone A.": 2,
  "Giorgia P.": 4,
  "Antonio V.": 1,
  "Rosa M.": 2,
  "Federica D.": 4,
  "Alessandro P.": 6,
  "Camilla S.": 2,
  "Edoardo V.": 5,
  "Noemi L.": 1,
  "Riccardo T.": 3,
  "Beatrice F.": 7,
  "Gabriele M.": 2,
  "Stefano C.": 4,
  "Arianna B.": 1,
  "Tommaso E.": 3,
  "Nadia K.": 2,
  "Pietro G.": 5,
};

function createHelpers(now) {
  const iso = (offsetMinutes) =>
    new Date(now + offsetMinutes * MINUTE).toISOString();
  return {
    ago: (minutes) => iso(-minutes),
    at: iso,
  };
}

function buildStops(departure, arrival, definitions) {
  const departureMs = new Date(departure).getTime();
  const arrivalMs = new Date(arrival).getTime();
  const durationMinutes = Math.max(1, Math.round((arrivalMs - departureMs) / MINUTE));

  return definitions.map(([name, offsetMinutes]) => ({
    name,
    time: new Date(departureMs + offsetMinutes * MINUTE).toISOString(),
    fraction: Math.min(1, offsetMinutes / durationMinutes),
  }));
}

function nextStopFor(stops, progress) {
  return stops.find((stop) => stop.fraction > progress)?.name ?? null;
}

function stableHash(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 100003;
  }
  return hash;
}

function splitCommentsAndReports(entries) {
  const comments = [];
  const reports = [];

  for (const entry of entries) {
    if (entry.kind === "quick_report") {
      reports.push({
        id: entry.id,
        reportType: entry.reportType,
        authorId: entry.authorId,
        createdAt: entry.createdAt,
      });
      continue;
    }

    const { kind, reportType, ...comment } = entry;
    comments.push({ ...comment, spamReports: 0 });
  }

  return { comments, reports };
}

function buildComment({
  id,
  authorName = null,
  authorId,
  isConductor = false,
  content,
  agoMinutes,
  upvotes = 0,
  downvotes = 0,
  userVote = 0,
  kind = "comment",
  reportType = null,
  scope = "train",
  ago,
}) {
  const resolvedAuthorId = authorId ?? `seed-${id}`;
  const isOwn = resolvedAuthorId === "me";
  const quickReport = reportType ? getQuickReport(reportType) : null;

  return {
    id,
    authorId: resolvedAuthorId,
    authorName: isOwn ? null : authorName,
    authorLevel: isOwn ? 2 : (AUTHOR_LEVELS[authorName] ?? 1),
    isConductor,
    kind: kind === "quick_report" ? "quick_report" : "comment",
    reportType: quickReport?.id ?? null,
    scope,
    content: quickReport ? quickReport.description : content,
    createdAt: ago(agoMinutes),
    upvotes,
    downvotes,
    userVote: isOwn ? 0 : [1, -1].includes(userVote) ? userVote : 0,
    spamReports: 0,
  };
}

/**
 * Crea il tabellone e i thread della community. Le date sono relative al
 * momento di creazione, così orari e aggiornamenti restano coerenti.
 */
export function createSeedState() {
  const now = Date.now();
  const { ago, at } = createHelpers(now);

  const routes = [
    {
      id: "roma-milano",
      label: "Roma Termini – Milano Centrale",
      shortLabel: "Roma – Milano",
      from: "Roma Termini",
      to: "Milano Centrale",
    },
    {
      id: "torino-napoli",
      label: "Torino Porta Nuova – Napoli Centrale",
      shortLabel: "Torino – Napoli",
      from: "Torino Porta Nuova",
      to: "Napoli Centrale",
    },
    {
      id: "venezia-verona",
      label: "Venezia S. Lucia – Verona Porta Nuova",
      shortLabel: "Venezia – Verona",
      from: "Venezia S. Lucia",
      to: "Verona Porta Nuova",
    },
    {
      id: "roma-frascati",
      label: "Roma Tiburtina – Frascati",
      shortLabel: "Roma – Frascati",
      from: "Roma Tiburtina",
      to: "Frascati",
    },
    {
      id: "napoli-salerno",
      label: "Napoli Centrale – Salerno",
      shortLabel: "Napoli – Salerno",
      from: "Napoli Centrale",
      to: "Salerno",
    },
    {
      id: "milano-venezia",
      label: "Milano Centrale – Venezia S. Lucia",
      shortLabel: "Milano – Venezia",
      from: "Milano Centrale",
      to: "Venezia S. Lucia",
    },
    {
      id: "roma-napoli",
      label: "Roma Termini – Napoli Centrale",
      shortLabel: "Roma – Napoli",
      from: "Roma Termini",
      to: "Napoli Centrale",
    },
    {
      id: "bari-lecce",
      label: "Bari Centrale – Lecce",
      shortLabel: "Bari – Lecce",
      from: "Bari Centrale",
      to: "Lecce",
    },
  ];

  function makeTrain({
    id,
    routeId,
    category,
    categoryName,
    number,
    from,
    to,
    departure,
    arrival,
    delayMin = 0,
    platform,
    progress = 0,
    status,
    updatedAgo,
    stops,
  }) {
    const stopList = buildStops(departure, arrival, stops);
    return {
      id,
      routeId,
      category,
      categoryName,
      number,
      from,
      to,
      departure,
      arrival,
      delayMin,
      platform,
      progress,
      status,
      nextStop: status === "in-viaggio" ? nextStopFor(stopList, progress) : null,
      stops: stopList,
      updatedAt: ago(updatedAgo),
    };
  }

  const trains = [
    // Roma – Milano
    makeTrain({
      id: "fr-9608",
      routeId: "roma-milano",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9608",
      from: "Roma Termini",
      to: "Milano Centrale",
      departure: ago(95),
      arrival: at(143),
      delayMin: 8,
      platform: "12",
      progress: 0.4,
      status: "in-viaggio",
      updatedAgo: 2,
      stops: [
        ["Roma Termini", 0],
        ["Firenze S. M. Novella", 100],
        ["Bologna Centrale", 175],
        ["Milano Centrale", 238],
      ],
    }),
    makeTrain({
      id: "ic-590",
      routeId: "roma-milano",
      category: "IC",
      categoryName: "Intercity",
      number: "590",
      from: "Milano Centrale",
      to: "Roma Termini",
      departure: at(18),
      arrival: at(398),
      platform: "7",
      status: "in-partenza",
      updatedAgo: 6,
      stops: [
        ["Milano Centrale", 0],
        ["Bologna Centrale", 125],
        ["Firenze S. M. Novella", 220],
        ["Roma Tiburtina", 355],
        ["Roma Termini", 380],
      ],
    }),
    makeTrain({
      id: "fr-9610",
      routeId: "roma-milano",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9610",
      from: "Roma Termini",
      to: "Milano Centrale",
      departure: ago(64),
      arrival: at(174),
      delayMin: 3,
      platform: "11",
      progress: 0.27,
      status: "in-viaggio",
      updatedAgo: 3,
      stops: [
        ["Roma Termini", 0],
        ["Firenze S. M. Novella", 100],
        ["Bologna Centrale", 175],
        ["Milano Centrale", 238],
      ],
    }),

    // Torino – Napoli
    makeTrain({
      id: "fr-9532",
      routeId: "torino-napoli",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9532",
      from: "Torino Porta Nuova",
      to: "Napoli Centrale",
      departure: ago(116),
      arrival: at(270),
      delayMin: 15,
      platform: "18",
      progress: 0.3,
      status: "in-viaggio",
      updatedAgo: 4,
      stops: [
        ["Torino Porta Nuova", 0],
        ["Milano Rogoredo", 60],
        ["Bologna Centrale", 150],
        ["Firenze S. M. Novella", 245],
        ["Roma Termini", 315],
        ["Napoli Centrale", 386],
      ],
    }),
    makeTrain({
      id: "fr-9534",
      routeId: "torino-napoli",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9534",
      from: "Napoli Centrale",
      to: "Torino Porta Nuova",
      departure: at(42),
      arrival: at(428),
      platform: "19",
      status: "in-partenza",
      updatedAgo: 8,
      stops: [
        ["Napoli Centrale", 0],
        ["Roma Termini", 80],
        ["Firenze S. M. Novella", 220],
        ["Bologna Centrale", 285],
        ["Milano Rogoredo", 355],
        ["Torino Porta Nuova", 386],
      ],
    }),

    // Venezia – Verona
    makeTrain({
      id: "rv-3456",
      routeId: "venezia-verona",
      category: "RV",
      categoryName: "Regionale Veloce",
      number: "3456",
      from: "Venezia S. Lucia",
      to: "Verona Porta Nuova",
      departure: ago(28),
      arrival: at(78),
      platform: "6",
      progress: 0.26,
      status: "in-viaggio",
      updatedAgo: 1,
      stops: [
        ["Venezia S. Lucia", 0],
        ["Venezia Mestre", 13],
        ["Padova", 50],
        ["Verona Porta Nuova", 106],
      ],
    }),
    makeTrain({
      id: "rv-3458",
      routeId: "venezia-verona",
      category: "RV",
      categoryName: "Regionale Veloce",
      number: "3458",
      from: "Verona Porta Nuova",
      to: "Venezia S. Lucia",
      departure: at(25),
      arrival: at(131),
      delayMin: 5,
      platform: "2",
      status: "in-partenza",
      updatedAgo: 5,
      stops: [
        ["Verona Porta Nuova", 0],
        ["Padova", 56],
        ["Venezia Mestre", 93],
        ["Venezia S. Lucia", 106],
      ],
    }),

    // Roma – Frascati
    makeTrain({
      id: "r-2145",
      routeId: "roma-frascati",
      category: "R",
      categoryName: "Regionale",
      number: "2145",
      from: "Roma Tiburtina",
      to: "Frascati",
      departure: at(7),
      arrival: at(38),
      platform: "3",
      status: "in-partenza",
      updatedAgo: 11,
      stops: [
        ["Roma Tiburtina", 0],
        ["Ciampino", 12],
        ["Frascati", 31],
      ],
    }),
    makeTrain({
      id: "r-2147",
      routeId: "roma-frascati",
      category: "R",
      categoryName: "Regionale",
      number: "2147",
      from: "Frascati",
      to: "Roma Tiburtina",
      departure: ago(11),
      arrival: at(20),
      delayMin: 2,
      platform: "1",
      progress: 0.35,
      status: "in-viaggio",
      updatedAgo: 5,
      stops: [
        ["Frascati", 0],
        ["Ciampino", 19],
        ["Roma Tiburtina", 31],
      ],
    }),
    makeTrain({
      id: "r-2149",
      routeId: "roma-frascati",
      category: "R",
      categoryName: "Regionale",
      number: "2149",
      from: "Roma Tiburtina",
      to: "Frascati",
      departure: at(45),
      arrival: at(76),
      platform: "—",
      status: "soppresso",
      updatedAgo: 6,
      stops: [
        ["Roma Tiburtina", 0],
        ["Ciampino", 12],
        ["Frascati", 31],
      ],
    }),

    // Napoli – Salerno
    makeTrain({
      id: "r-4502",
      routeId: "napoli-salerno",
      category: "R",
      categoryName: "Regionale",
      number: "4502",
      from: "Napoli Centrale",
      to: "Salerno",
      departure: at(32),
      arrival: at(70),
      platform: "5",
      status: "in-partenza",
      updatedAgo: 15,
      stops: [
        ["Napoli Centrale", 0],
        ["Pompei", 20],
        ["Salerno", 38],
      ],
    }),
    makeTrain({
      id: "r-4504",
      routeId: "napoli-salerno",
      category: "R",
      categoryName: "Regionale",
      number: "4504",
      from: "Salerno",
      to: "Napoli Centrale",
      departure: ago(21),
      arrival: at(17),
      delayMin: 6,
      platform: "4",
      progress: 0.55,
      status: "in-viaggio",
      updatedAgo: 2,
      stops: [
        ["Salerno", 0],
        ["Pompei", 18],
        ["Napoli Centrale", 38],
      ],
    }),

    // Milano – Venezia
    makeTrain({
      id: "fr-9711",
      routeId: "milano-venezia",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9711",
      from: "Milano Centrale",
      to: "Venezia S. Lucia",
      departure: ago(52),
      arrival: at(98),
      delayMin: 10,
      platform: "9",
      progress: 0.35,
      status: "in-viaggio",
      updatedAgo: 4,
      stops: [
        ["Milano Centrale", 0],
        ["Brescia", 45],
        ["Verona Porta Nuova", 85],
        ["Padova", 125],
        ["Venezia S. Lucia", 150],
      ],
    }),
    makeTrain({
      id: "ic-612",
      routeId: "milano-venezia",
      category: "IC",
      categoryName: "Intercity",
      number: "612",
      from: "Venezia S. Lucia",
      to: "Milano Centrale",
      departure: at(55),
      arrival: at(235),
      platform: "8",
      status: "in-partenza",
      updatedAgo: 12,
      stops: [
        ["Venezia S. Lucia", 0],
        ["Venezia Mestre", 14],
        ["Padova", 52],
        ["Verona Porta Nuova", 108],
        ["Milano Centrale", 180],
      ],
    }),

    // Roma – Napoli
    makeTrain({
      id: "fr-9511",
      routeId: "roma-napoli",
      category: "FR",
      categoryName: "Frecciarossa",
      number: "9511",
      from: "Roma Termini",
      to: "Napoli Centrale",
      departure: at(50),
      arrival: at(122),
      platform: "22",
      status: "in-partenza",
      updatedAgo: 9,
      stops: [
        ["Roma Termini", 0],
        ["Napoli Centrale", 72],
      ],
    }),

    // Bari – Lecce
    makeTrain({
      id: "r-1602",
      routeId: "bari-lecce",
      category: "R",
      categoryName: "Regionale",
      number: "1602",
      from: "Bari Centrale",
      to: "Lecce",
      departure: ago(46),
      arrival: at(44),
      platform: "3",
      progress: 0.5,
      status: "in-viaggio",
      updatedAgo: 2,
      stops: [
        ["Bari Centrale", 0],
        ["Brindisi", 35],
        ["Lecce", 90],
      ],
    }),
  ];

  const routeComments = {
    "roma-milano": [
      buildComment({
        id: "rm-crew",
        authorName: "M. Ferri",
        isConductor: true,
        scope: "route",
        content:
          "Circolazione regolare sulla Roma–Milano. Possibili rallentamenti tra Firenze e Bologna per lavori notturni.",
        agoMinutes: 24,
        upvotes: 16,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "rm-1",
        authorName: "Federica D.",
        scope: "route",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 12,
        upvotes: 9,
        ago,
      }),
      buildComment({
        id: "rm-2",
        authorName: "Alessandro P.",
        scope: "route",
        content:
          "I Frecciarossa del pomeriggio viaggiano spesso pieni: se potete, prenotate con anticipo.",
        agoMinutes: 28,
        upvotes: 7,
        downvotes: 3,
        ago,
      }),
      buildComment({
        id: "me-rm-1",
        authorId: "me",
        scope: "route",
        content:
          "Oggi i Frecciarossa per Milano sono tutti piuttosto pieni, prenotate il prima possibile.",
        agoMinutes: 30,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "rm-3",
        authorName: "Noemi L.",
        scope: "route",
        kind: "quick_report",
        reportType: "platform_change",
        agoMinutes: 6,
        upvotes: 4,
        ago,
      }),
    ],
    "torino-napoli": [
      buildComment({
        id: "tn-1",
        authorName: "Roberto C.",
        scope: "route",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 4,
        upvotes: 12,
        ago,
      }),
      buildComment({
        id: "tn-2",
        authorName: "Edoardo V.",
        scope: "route",
        content:
          "Tra Bologna e Firenze si viaggia con qualche minuto di ritardo, il resto della linea è regolare.",
        agoMinutes: 18,
        upvotes: 6,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "tn-3",
        authorName: "Camilla S.",
        scope: "route",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 25,
        upvotes: 2,
        ago,
      }),
    ],
    "venezia-verona": [
      buildComment({
        id: "vv-1",
        authorName: "Francesca T.",
        scope: "route",
        content:
          "Linea Venezia–Verona sempre puntuale, solo qualche ritardo di 5 minuti sui treni verso Verona.",
        agoMinutes: 22,
        upvotes: 6,
        ago,
      }),
      buildComment({
        id: "me-vv-1",
        authorId: "me",
        scope: "route",
        kind: "quick_report",
        reportType: "on_time",
        agoMinutes: 35,
        upvotes: 1,
        ago,
      }),
      buildComment({
        id: "vv-2",
        authorName: "Tommaso E.",
        scope: "route",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 10,
        upvotes: 3,
        ago,
      }),
    ],
    "roma-frascati": [
      buildComment({
        id: "rf-1",
        authorName: "Arianna B.",
        scope: "route",
        kind: "quick_report",
        reportType: "cancelled",
        agoMinutes: 9,
        upvotes: 5,
        ago,
      }),
      buildComment({
        id: "rf-2",
        authorName: "Stefano C.",
        scope: "route",
        content:
          "Il regionale delle 18:10 per Frascati è soppresso, il prossimo parte tra un'ora.",
        agoMinutes: 11,
        upvotes: 8,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "rf-3",
        authorName: "Rosa M.",
        scope: "route",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 20,
        upvotes: 2,
        ago,
      }),
    ],
    "napoli-salerno": [
      buildComment({
        id: "me-ns-1",
        authorId: "me",
        scope: "route",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 40,
        upvotes: 2,
        ago,
      }),
      buildComment({
        id: "ns-1",
        authorName: "Pietro G.",
        scope: "route",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 15,
        upvotes: 6,
        ago,
      }),
      buildComment({
        id: "ns-2",
        authorName: "Antonio V.",
        scope: "route",
        content:
          "Tra Pompei e Salerno c'è stato un rallentamento, i treni circolano con 5 minuti di ritardo.",
        agoMinutes: 25,
        upvotes: 4,
        ago,
      }),
    ],
    "milano-venezia": [
      buildComment({
        id: "mv-1",
        authorName: "Gabriele M.",
        scope: "route",
        content:
          "Sulla Milano–Venezia i Frecciarossa viaggiano regolari, controllate i binari a Verona.",
        agoMinutes: 14,
        upvotes: 4,
        ago,
      }),
      buildComment({
        id: "mv-2",
        authorName: "Beatrice F.",
        scope: "route",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 8,
        upvotes: 9,
        ago,
      }),
      buildComment({
        id: "mv-3",
        authorName: "Luca M.",
        scope: "route",
        kind: "quick_report",
        reportType: "platform_change",
        agoMinutes: 18,
        upvotes: 3,
        ago,
      }),
    ],
    "roma-napoli": [
      buildComment({
        id: "rn-1",
        authorName: "Valentina B.",
        scope: "route",
        kind: "quick_report",
        reportType: "on_time",
        agoMinutes: 7,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "rn-2",
        authorName: "Simone A.",
        scope: "route",
        content:
          "Sulla Roma–Napoli oggi si viaggia bene, nessun ritardo segnalato.",
        agoMinutes: 16,
        upvotes: 2,
        ago,
      }),
    ],
    "bari-lecce": [
      buildComment({
        id: "bl-1",
        authorName: "Nadia K.",
        scope: "route",
        content:
          "Regionali Bari–Lecce puntuali, qualche posto libero nel primo pomeriggio.",
        agoMinutes: 12,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "bl-2",
        authorName: "Tommaso E.",
        scope: "route",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 6,
        upvotes: 2,
        ago,
      }),
    ],
  };

  const trainCommentEntries = {
    "fr-9608": [
      buildComment({
        id: "fr9608-crew",
        authorName: "M. Ferri",
        isConductor: true,
        content:
          "Buongiorno a tutti, siamo partiti con 8 minuti di ritardo e il viaggio procede regolare. A Firenze recuperiamo qualcosa; a Milano l'arrivo è previsto al binario 12.",
        agoMinutes: 5,
        upvotes: 47,
        downvotes: 2,
        ago,
      }),
      buildComment({
        id: "fr9608-1",
        authorName: "Giulia R.",
        content:
          "Confermo il ritardo: a Roma i display dicevano +10, poi è sceso a +8. In carrozza 7 c'è posto.",
        agoMinutes: 11,
        upvotes: 18,
        downvotes: 1,
        userVote: 1,
        ago,
      }),
      buildComment({
        id: "fr9608-2",
        authorName: "Marco B.",
        content:
          "L'aria condizionata in carrozza 9 non funziona, meglio spostarsi se potete.",
        agoMinutes: 19,
        upvotes: 12,
        ago,
      }),
      buildComment({
        id: "fr9608-3",
        authorName: "Davide L.",
        content:
          "I display del binario 12 sono fermi da mezz'ora, meno male che c'è questo thread.",
        agoMinutes: 26,
        upvotes: 6,
        downvotes: 3,
        ago,
      }),
      buildComment({
        id: "fr9608-4",
        authorName: "Elena C.",
        content:
          "Qualcuno sa se il bar è aperto? In carrozza 4 non c'è nessuno.",
        agoMinutes: 33,
        upvotes: 3,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "me-fr9608-1",
        authorId: "me",
        content:
          "Confermo, la carrozza 7 è piena ma in carrozza 5 c'è posto.",
        agoMinutes: 10,
        upvotes: 8,
        ago,
      }),
      buildComment({
        id: "fr9608-5",
        authorName: "Camilla S.",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 16,
        upvotes: 4,
        ago,
      }),
    ],
    "ic-590": [
      buildComment({
        id: "ic590-1",
        authorName: "Sara P.",
        content:
          "In partenza tra poco dal binario 7, il tabellone lo segna in orario.",
        agoMinutes: 8,
        upvotes: 9,
        ago,
      }),
      buildComment({
        id: "ic590-2",
        authorName: "Luca M.",
        content:
          "Attenzione: oggi c'è sciopero dei taxi davanti alla stazione, meglio la metro.",
        agoMinutes: 16,
        upvotes: 7,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "ic590-3",
        authorName: "Chiara V.",
        content: "Qualcuno sa se c'è il vagone ristorante? Grazie!",
        agoMinutes: 21,
        upvotes: 2,
        ago,
      }),
      buildComment({
        id: "ic590-4",
        authorName: "Andrea F.",
        kind: "quick_report",
        reportType: "on_time",
        agoMinutes: 4,
        upvotes: 3,
        ago,
      }),
    ],
    "fr-9610": [
      buildComment({
        id: "fr9610-1",
        authorName: "Valentina B.",
        content:
          "Siamo partiti da Roma con 3 minuti di ritardo, per ora tutto regolare.",
        agoMinutes: 9,
        upvotes: 5,
        ago,
      }),
      buildComment({
        id: "fr9610-2",
        authorName: "Luca M.",
        content:
          "Carrozza 3 molto silenziosa, ideale per lavorare.",
        agoMinutes: 17,
        upvotes: 4,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "fr9610-3",
        authorName: "Chiara V.",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 6,
        upvotes: 1,
        ago,
      }),
    ],
    "fr-9532": [
      buildComment({
        id: "fr9532-1",
        authorName: "Roberto C.",
        content:
          "Siamo fermi fuori Bologna da 10 minuti, il ritardo è salito a 15. Nessun annuncio per ora.",
        agoMinutes: 3,
        upvotes: 24,
        downvotes: 2,
        userVote: 1,
        ago,
      }),
      buildComment({
        id: "fr9532-2",
        authorName: "Valentina B.",
        content:
          "Confermo, anche noi fermi. Il personale dice che aspettiamo precedenza.",
        agoMinutes: 7,
        upvotes: 13,
        ago,
      }),
      buildComment({
        id: "fr9532-3",
        authorName: "Simone A.",
        content:
          "A Torino siamo partiti con 5 minuti di ritardo, ma qui il recupero non c'è stato.",
        agoMinutes: 15,
        upvotes: 8,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "fr9532-4",
        authorName: "Giorgia P.",
        content:
          "Se siete a Napoli, il binario 18 è lontano dall'uscita: calcolate 10 minuti a piedi.",
        agoMinutes: 25,
        upvotes: 7,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "me-fr9532-1",
        authorId: "me",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 6,
        upvotes: 5,
        ago,
      }),
      buildComment({
        id: "fr9532-5",
        authorName: "Noemi L.",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 12,
        upvotes: 2,
        ago,
      }),
    ],
    "fr-9534": [
      buildComment({
        id: "fr9534-1",
        authorName: "Camilla S.",
        content:
          "In partenza dal binario 19, il treno è già in testa.",
        agoMinutes: 7,
        upvotes: 4,
        ago,
      }),
      buildComment({
        id: "fr9534-2",
        authorName: "Rosa M.",
        content:
          "Qualcuno sa se c'è il servizio ristorante? Grazie.",
        agoMinutes: 14,
        upvotes: 2,
        ago,
      }),
      buildComment({
        id: "fr9534-3",
        authorName: "Antonio V.",
        kind: "quick_report",
        reportType: "on_time",
        agoMinutes: 4,
        upvotes: 1,
        ago,
      }),
    ],
    "rv-3456": [
      buildComment({
        id: "rv3456-crew",
        authorName: "L. Basso",
        isConductor: true,
        content: `Treno partito in orario. Siamo in viaggio verso Padova, arrivo previsto a Verona alle ${formatTime(
          at(78),
        )} sul binario 4. Massima puntualità.`,
        agoMinutes: 7,
        upvotes: 21,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "rv3456-1",
        authorName: "Francesca T.",
        content: "Confermo, tutto liscio. C'è posto in carrozza 3.",
        agoMinutes: 12,
        upvotes: 8,
        userVote: 1,
        ago,
      }),
      buildComment({
        id: "rv3456-2",
        authorName: "Matteo S.",
        content: "A Mestre salita lenta, ma siamo ripartiti subito.",
        agoMinutes: 20,
        upvotes: 4,
        ago,
      }),
      buildComment({
        id: "rv3456-3",
        authorName: "Ilaria N.",
        content: "Il wi-fi va e viene, per il resto tutto bene.",
        agoMinutes: 23,
        upvotes: 3,
        downvotes: 2,
        ago,
      }),
      buildComment({
        id: "me-rv3456-1",
        authorId: "me",
        content:
          "A Padova si scende dal lato sinistro, c'è poca fila.",
        agoMinutes: 15,
        upvotes: 7,
        ago,
      }),
      buildComment({
        id: "rv3456-4",
        authorName: "Camilla S.",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 9,
        upvotes: 2,
        ago,
      }),
    ],
    "rv-3458": [
      buildComment({
        id: "rv3458-1",
        authorName: "Andrea F.",
        content:
          "Partenza dal binario 2, il convoglio è già arrivato.",
        agoMinutes: 8,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "rv3458-2",
        authorName: "Giorgia P.",
        content:
          "Ho visto un ritardo di 5 minuti sul tabellone, niente di preoccupante.",
        agoMinutes: 20,
        upvotes: 2,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "rv3458-3",
        authorName: "Martina G.",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 6,
        upvotes: 1,
        ago,
      }),
    ],
    "r-2145": [
      buildComment({
        id: "r2145-1",
        authorName: "Andrea F.",
        content:
          "Il regionale è ancora in attesa al binario 3, ma i display lo danno in partenza.",
        agoMinutes: 6,
        upvotes: 5,
        ago,
      }),
      buildComment({
        id: "r2145-2",
        authorName: "Martina G.",
        content: "A Frascati piove, portate l'ombrello.",
        agoMinutes: 14,
        upvotes: 4,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "r2145-3",
        authorName: "Paolo D.",
        content: "Confermo il binario 3, si parte tra pochi minuti.",
        agoMinutes: 3,
        upvotes: 2,
        ago,
      }),
    ],
    "r-2147": [
      buildComment({
        id: "r2147-1",
        authorName: "Noemi L.",
        content:
          "Siamo partiti da Frascati con 2 minuti di ritardo, a Ciampino recuperiamo.",
        agoMinutes: 5,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "r2147-2",
        authorName: "Camilla S.",
        content: "C'è pochissima gente, si viaggia bene.",
        agoMinutes: 9,
        upvotes: 4,
        ago,
      }),
      buildComment({
        id: "r2147-3",
        authorName: "Andrea F.",
        kind: "quick_report",
        reportType: "seats",
        agoMinutes: 6,
        upvotes: 2,
        ago,
      }),
    ],
    "r-2149": [
      buildComment({
        id: "r2149-1",
        authorName: "Arianna B.",
        kind: "quick_report",
        reportType: "cancelled",
        agoMinutes: 9,
        upvotes: 5,
        ago,
      }),
      buildComment({
        id: "r2149-2",
        authorName: "Stefano C.",
        content:
          "Il regionale per Frascati è soppresso per un guasto al convoglio, il prossimo parte tra un'ora.",
        agoMinutes: 11,
        upvotes: 8,
        downvotes: 1,
        ago,
      }),
      buildComment({
        id: "r2149-3",
        authorName: "Rosa M.",
        content:
          "Confermo, il tabellone lo segna ancora come in partenza ma non si muove nulla.",
        agoMinutes: 16,
        upvotes: 3,
        ago,
      }),
    ],
    "r-4502": [
      buildComment({
        id: "r4502-1",
        authorName: "Antonio V.",
        content:
          "Regionale per Salerno in orario, binario 5. Si sale dal fondo.",
        agoMinutes: 10,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "r4502-2",
        authorName: "Rosa M.",
        content: "A Pompei c'è mercato oggi, il treno sarà pieno.",
        agoMinutes: 18,
        upvotes: 2,
        ago,
      }),
      buildComment({
        id: "r4502-3",
        authorName: "Martina G.",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 7,
        upvotes: 2,
        ago,
      }),
    ],
    "r-4504": [
      buildComment({
        id: "r4504-1",
        authorName: "Pietro G.",
        content:
          "Siamo in viaggio da Salerno con 6 minuti di ritardo, a Pompei c'è già gente sul binario.",
        agoMinutes: 4,
        upvotes: 7,
        ago,
      }),
      buildComment({
        id: "r4504-2",
        authorName: "Antonio V.",
        content:
          "Confermo il ritardo, il capotreno ha appena annunciato che recuperiamo a Napoli.",
        agoMinutes: 6,
        upvotes: 2,
        ago,
      }),
      buildComment({
        id: "r4504-3",
        authorName: "Noemi L.",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 3,
        upvotes: 3,
        ago,
      }),
    ],
    "fr-9711": [
      buildComment({
        id: "fr9711-1",
        authorName: "Edoardo V.",
        content:
          "Siamo partiti da Milano con 10 minuti di ritardo, a Brescia recuperiamo qualcosa.",
        agoMinutes: 5,
        upvotes: 11,
        ago,
      }),
      buildComment({
        id: "fr9711-2",
        authorName: "Beatrice F.",
        content:
          "Il treno è pieno in seconda classe, in prima c'è posto.",
        agoMinutes: 11,
        upvotes: 6,
        downvotes: 2,
        ago,
      }),
      buildComment({
        id: "fr9711-3",
        authorName: "Gabriele M.",
        kind: "quick_report",
        reportType: "crowded",
        agoMinutes: 8,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "fr9711-4",
        authorName: "Valentina B.",
        kind: "quick_report",
        reportType: "delay",
        agoMinutes: 4,
        upvotes: 2,
        ago,
      }),
    ],
    "ic-612": [
      buildComment({
        id: "ic612-1",
        authorName: "Sara P.",
        content:
          "In partenza dal binario 8 tra circa un'ora, il tabellone è già attivo.",
        agoMinutes: 12,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "ic612-2",
        authorName: "Chiara V.",
        content:
          "Qualcuno sa se la carrozza 5 è quella ristorante?",
        agoMinutes: 20,
        upvotes: 2,
        ago,
      }),
    ],
    "fr-9511": [
      buildComment({
        id: "fr9511-1",
        authorName: "Valentina B.",
        content:
          "Frecciarossa per Napoli in partenza tra poco dal binario 22, tutto in orario.",
        agoMinutes: 8,
        upvotes: 4,
        ago,
      }),
      buildComment({
        id: "fr9511-2",
        authorName: "Simone A.",
        kind: "quick_report",
        reportType: "on_time",
        agoMinutes: 5,
        upvotes: 2,
        ago,
      }),
    ],
    "r-1602": [
      buildComment({
        id: "r1602-1",
        authorName: "Nadia K.",
        content:
          "Regionale per Lecce in viaggio regolare, tanti posti liberi.",
        agoMinutes: 11,
        upvotes: 3,
        ago,
      }),
      buildComment({
        id: "r1602-2",
        authorName: "Tommaso E.",
        content:
          "A Brindisi si scende dal primo vagone, il secondo è chiuso.",
        agoMinutes: 18,
        upvotes: 2,
        ago,
      }),
    ],
  };

  const cleanRouteComments = {};
  const routeReports = {};

  for (const route of routes) {
    const split = splitCommentsAndReports(routeComments[route.id] ?? []);
    cleanRouteComments[route.id] = split.comments;

    const hash = stableHash(route.id);
    const generated = {
      crowded: 2 + (hash % 3),
      delay: 1 + (hash % 2),
      cancelled: route.id === "roma-frascati" ? 1 : 0,
      on_time: 1 + (hash % 2),
      seats: hash % 2,
      platform_change: hash % 3 === 0 ? 1 : 0,
    };

    routeReports[route.id] = [
      ...split.reports,
      ...Object.entries(generated).flatMap(([reportType, count]) =>
        Array.from({ length: count }, (_, index) => ({
          id: `agg-${route.id}-${reportType}-${index + 1}`,
          reportType,
          authorId: `community-${route.id}-${reportType}-${index + 1}`,
          createdAt: ago(4 + ((hash + index * 13) % 70)),
        })),
      ),
    ];
  }

  const trainsWithComments = trains.map((train) => {
    const split = splitCommentsAndReports(trainCommentEntries[train.id] ?? []);
    const hash = stableHash(train.id);
    const active = train.status !== "soppresso";
    const generated = {
      crowded: active ? 1 + (hash % 4) : 0,
      delay:
        active && train.delayMin > 0
          ? 1 + Math.min(4, Math.ceil(train.delayMin / 5)) + (hash % 2)
          : 0,
      cancelled: train.status === "soppresso" ? 2 + (hash % 2) : 0,
      on_time: active && train.delayMin === 0 ? 1 + (hash % 3) : 0,
      seats: active ? hash % 3 : 0,
      platform_change: active && hash % 4 === 0 ? 1 : 0,
    };

    return {
      ...train,
      comments: split.comments,
      reports: [
        ...split.reports,
        ...Object.entries(generated).flatMap(([reportType, count]) =>
          Array.from({ length: count }, (_, index) => ({
            id: `agg-${train.id}-${reportType}-${index + 1}`,
            reportType,
            authorId: `community-${train.id}-${reportType}-${index + 1}`,
            createdAt: ago(3 + ((hash + index * 9) % 60)),
          })),
        ),
      ],
    };
  });

  const state = {
    version: STATE_VERSION,
    profile: {
      name: DEFAULT_PROFILE_NAME,
      xp: 0,
      rewardedUpvotes: [],
    },
    favorites: ["fr-9608", "rv-3456", "fr-9532"],
    routes,
    routeComments: cleanRouteComments,
    routeReports,
    trains: trainsWithComments,
  };

  const stats = getProfileStats(state);
  state.profile.xp = calculateXpFromContributions(stats);
  state.profile.rewardedUpvotes = getAllComments(state)
    .filter((comment) => comment.userVote === 1)
    .map((comment) => comment.id);

  return state;
}

function repairComment(comment) {
  const { kind, reportType, ...rest } = comment;
  return {
    ...rest,
    authorLevel: Math.max(1, Number(comment.authorLevel) || 1),
    scope: comment.scope === "route" ? "route" : "train",
    upvotes: Number(comment.upvotes) || 0,
    downvotes: Number(comment.downvotes) || 0,
    userVote: [1, -1].includes(comment.userVote) ? comment.userVote : 0,
    isConductor: Boolean(comment.isConductor),
    spamReports: Math.max(0, Number(comment.spamReports) || 0),
  };
}

function repairReport(report) {
  if (!report || typeof report.id !== "string") return null;
  const quickReport = getQuickReport(report.reportType);
  if (!quickReport) return null;

  return {
    id: report.id,
    reportType: quickReport.id,
    authorId:
      typeof report.authorId === "string" ? report.authorId : "seed-community",
    createdAt:
      typeof report.createdAt === "string"
        ? report.createdAt
        : new Date().toISOString(),
  };
}

function repairState(state) {
  if (
    !state ||
    state.version !== STATE_VERSION ||
    !Array.isArray(state.trains) ||
    !Array.isArray(state.routes)
  ) {
    return null;
  }

  const trains = state.trains
    .filter((train) => train && typeof train.id === "string")
    .map((train) => ({
      ...train,
      comments: Array.isArray(train.comments)
        ? train.comments
            .filter((comment) => comment && typeof comment.content === "string")
            .map(repairComment)
        : [],
      reports: Array.isArray(train.reports)
        ? train.reports.map(repairReport).filter(Boolean)
        : [],
    }));

  if (trains.length === 0) return null;

  const routeComments = {};
  const routeReports = {};

  if (state.routeComments && typeof state.routeComments === "object") {
    for (const [routeId, comments] of Object.entries(state.routeComments)) {
      routeComments[routeId] = Array.isArray(comments)
        ? comments
            .filter((comment) => comment && typeof comment.content === "string")
            .map(repairComment)
        : [];
    }
  }

  if (state.routeReports && typeof state.routeReports === "object") {
    for (const [routeId, reports] of Object.entries(state.routeReports)) {
      routeReports[routeId] = Array.isArray(reports)
        ? reports.map(repairReport).filter(Boolean)
        : [];
    }
  }

  return {
    ...state,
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
    favorites: Array.isArray(state.favorites)
      ? state.favorites.filter((id) => typeof id === "string")
      : [],
    routes: state.routes.filter(
      (route) => route && typeof route.id === "string",
    ),
    routeComments,
    routeReports,
    trains,
  };
}

export function loadState() {
  try {
    if (typeof localStorage === "undefined") return createSeedState();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const repaired = repairState(JSON.parse(raw));
    return repaired ?? createSeedState();
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Lo stato resta in memoria anche se lo storage del browser non è disponibile.
  }
}
