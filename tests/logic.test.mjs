import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { containsOffensiveLanguage } from "../src/lib/moderation.js";
import {
  latestConductor,
  sortComments,
  sortTrainsForBoard,
  stopNamesAfterDeparture,
  statusKey,
  trainWithDestination,
} from "../src/lib/thread.js";
import {
  SEED_CONTENT_VERSION,
  SAMPLE_USERS,
  STATE_KEY,
  createInitialState,
  loadState,
  mergeLiveTrains,
} from "../src/lib/seed.js";
import {
  FREE_TEXT_MIN_LEVEL,
  LEVEL_TITLE_KEYS,
  XP_RULES,
  canWriteFreeText,
  getLevelInfo,
  levelForXp,
  titleKeyForLevel,
  xpRequiredForLevel,
} from "../src/lib/levels.js";
import {
  calculateXpFromContributions,
  findUserRecord,
  getAllComments,
  getAllQuickReports,
  getProfileStats,
  getRecentReportsForUser,
  getUserStats,
} from "../src/lib/profile.js";
import {
  QUICK_REPORTS,
  QUICK_REPORT_TYPES,
  countReportsByType,
  getQuickReport,
  getQuickReportType,
  hasUsedQuickReportType,
  isReportActive,
  replaceActiveReportsOfType,
} from "../src/lib/quickReports.js";
import {
  getRailLineForNames,
  isFl5StopTime,
  isFl5TripLeg,
  isSupportedStopTime,
  isSupportedTripLeg,
  normalizeFl5Trip,
  toBoardTrain,
} from "../src/lib/fl5.js";
import {
  formatDateTimeLocal,
  formatDateTimePicker,
  formatRelativeDay,
  formatTime,
  parseDateTimeLocal,
} from "../src/lib/format.js";
import {
  PRESET_MESSAGES,
  getPresetMessage,
} from "../src/lib/presetMessages.js";
import {
  SPAM_REPORT_THRESHOLD,
  cooldownRemaining,
  detectSpamContent,
  hasRecentDuplicateComment,
  isCommentHidden,
  normalizeForDuplicate,
} from "../src/lib/spam.js";

const localeFiles = ["it", "en"];
const locales = Object.fromEntries(
  localeFiles.map((code) => [
    code,
    JSON.parse(
      fs.readFileSync(
        new URL(`../src/i18n/locales/${code}.json`, import.meta.url),
        "utf8",
      ),
    ),
  ]),
);

function getByPath(object, path) {
  return path.split(".").reduce((value, part) => value?.[part], object);
}

function flattenKeys(object, prefix = "") {
  return Object.entries(object).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return flattenKeys(value, fullKey);
    }
    return [fullKey];
  });
}

function makeLiveTrain(id, { index = 0, status = "in-partenza", delayMin = 0 } = {}) {
  const departure = new Date(Date.UTC(2026, 11, 19, 10 + index * 0.5, 0)).toISOString();
  const arrival = new Date(Date.UTC(2026, 11, 19, 11 + index * 0.5, 0)).toISOString();
  return {
    id,
    tripId: id,
    number: String(12500 + index),
    category: "FL5",
    categoryName: "Lazio",
    routeId: "fl5-lazio",
    from: "Roma Termini",
    to: "Civitavecchia",
    origin: "Roma Termini",
    destination: "Civitavecchia",
    departure,
    arrival,
    status,
    delayMin,
    hasRealtime: delayMin > 0,
    progress: 0,
    stops: [
      { name: "Roma Termini", time: departure, fraction: 0 },
      { name: "Civitavecchia", time: arrival, fraction: 1 },
    ],
    nextStop: "Civitavecchia",
    updatedAt: departure,
    detailsLoaded: true,
  };
}

function makeLiveState() {
  return mergeLiveTrains(createInitialState(), [
    makeLiveTrain("trip-a", { index: 0 }),
    makeLiveTrain("trip-b", { index: 1, delayMin: 5 }),
    makeLiveTrain("trip-c", { index: 2 }),
    makeLiveTrain("trip-d", { index: 3, status: "soppresso" }),
  ]);
}

test("moderazione: rileva parolacce, insulti e frasi intere", () => {
  assert.equal(containsOffensiveLanguage("Che cazzo, questo treno non parte"), true);
  assert.equal(containsOffensiveLanguage("PORCO DIO, che giornata"), true);
  assert.equal(containsOffensiveLanguage("Sei un idiota"), true);
  assert.equal(containsOffensiveLanguage("What the fuck is happening"), true);
});

test("moderazione: non segnala testo pulito", () => {
  assert.equal(containsOffensiveLanguage("C'è molto traffico ma il treno è in orario."), false);
  assert.equal(containsOffensiveLanguage("Il capotreno ha annunciato un ritardo di 8 minuti."), false);
});

test("moderazione: blocca le bestemmie", () => {
  for (const text of [
    "Dio cane",
    "DIO CANE!",
    "dio maiale",
    "Dio bastardo",
    "Dio ladro",
    "Dio infame",
    "Madonna cane",
    "Madonna ladra",
    "Cristo cane",
    "Cristo porco",
    "Gesù cane",
    "Gesù bastardo",
    "porco dio",
    "porca madonna",
    "porcodio",
    "diocane",
    "diocan",
    "Dio can",
    "Dio-cane",
    "dio porc",
    "Dio maial",
    "Dio ladr",
    "Madonn cane",
    "Porca madò",
    "PORCA MADÒ",
    "porca mado",
    "madò cane",
    "Porca mad",
    "Dio bo",
    "Dio bestia",
    "Dio merd",
    "Dio puttan",
    "Dio stron",
    "Dio cazzon",
    "Crist cane",
    "santiddio cane",
    "porc dio",
    "dio fa",
    "Dio mondo",
    "Dio canaglia",
    "Diu cani",
    "Diu porcu",
    "Maronna cane",
    "Porca maronna",
    "Cristu cane",
    "Zio cane",
    "Maremma cane",
    "Pota de Cristo",
    "Mannaggia a Cristo",
    "Mannaggia Maronna",
    "Dio capra",
    "Dio vacca",
    "Dio scimmia",
    "Dio maiale",
    "Dio porcu",
    "Porco giuda",
  ]) {
    assert.equal(
      containsOffensiveLanguage(text),
      true,
      `bestemmia non bloccata: ${text}`,
    );
  }
});

test("moderazione: blocca insulti dialettali e regionali", () => {
  for (const text of [
    "Sei un curnutu",
    "Che strunzu",
    "Cugghiuni",
    "Minchiuni",
    "Sei un cafone",
    "Terrone",
    "Terun",
    "Bischero",
    "Pirla",
    "Ciula",
    "Cagacazzo",
    "Scassacazzo",
    "Leccaculo",
    "Vastasu",
    "Fitusu",
    "Tappinara",
    "Trimone",
    "Sfaccimma",
    "Piciu",
    "Cuinnutu",
    "Babbasuni",
    "Mignotta",
    "Buttana",
    "Belin",
    "Cazzu",
    "Minghia",
    "Cacacàzze",
    "Caiòddu",
    "Fregnone",
    "Mammalucco",
    "Pampasciuni",
    "Pelandrone",
    "Fottuto",
    "Scimunito",
    "Tontolone",
    "Zuccone",
    "Sfaticato",
    "Fannullone",
    "Scroccone",
    "Pezzente",
    "Stronzolo",
    "Cazzaro",
    "Merdaiolo",
    "Ricchiona",
    "Cafonaccio",
    "Burino",
    "Buzzurro",
    "Tamarro",
    "Zarro",
    "Coatto",
    "Truzzo",
    "Pariolino",
    "Crucco",
    "Zingaro",
  ]) {
    assert.equal(
      containsOffensiveLanguage(text),
      true,
      `termine dialettale non bloccato: ${text}`,
    );
  }
});

test("moderazione: non blocca i riferimenti religiosi non bestemmiatori", () => {
  for (const text of [
    "Dio è amore.",
    "Dio mio, che spavento.",
    "La Madonna di Loreto è in chiesa.",
    "Gesù Cristo è una figura storica.",
    "Dio padre nella tradizione cristiana.",
    "Il cane abbaia in stazione.",
    "La Madonna e il cane.",
    "Dio canta.",
    "La Madonna canta.",
    "Dio porta la pace.",
    "Dio del cielo.",
    "Porca miseria, che ritardo.",
    "Mannaggia, che ritardo.",
    "Mio zio ha un cane.",
    "La vacca pascola nel campo.",
  ]) {
    assert.equal(
      containsOffensiveLanguage(text),
      false,
      `falso positivo: ${text}`,
    );
  }
});

test("anti-spam: rileva link, promozioni, maiuscole, ripetizioni e punteggiatura", () => {
  assert.equal(detectSpamContent("Visita https://promo.example per un'offerta").isSpam, true);
  assert.equal(detectSpamContent("Scrivimi su WhatsApp per guadagnare").isSpam, true);
  assert.equal(detectSpamContent("GRANDE OFFERTA, COMPRA ORA").isSpam, true);
  assert.equal(detectSpamContent("Ciao ciao ciao ciao").isSpam, true);
  assert.equal(detectSpamContent("Aaaaaaaaaaaaa").isSpam, true);
  assert.equal(detectSpamContent("Che bello!!!!!!!!").isSpam, true);
});

test("anti-spam: non segnala contenuti normali", () => {
  const result = detectSpamContent(
    "Sono fermo fuori Bologna da dieci minuti, il ritardo è salito a 15.",
  );
  assert.deepEqual(result, { isSpam: false, reasons: [] });
});

test("anti-spam: soglia delle segnalazioni e cooldown", () => {
  assert.equal(isCommentHidden({ spamReports: SPAM_REPORT_THRESHOLD - 1 }), false);
  assert.equal(isCommentHidden({ spamReports: SPAM_REPORT_THRESHOLD }), true);
  const now = Date.parse("2026-01-01T10:00:00.000Z");
  assert.equal(
    cooldownRemaining(new Date(now).toISOString(), now + 2_000, 8_000),
    6_000,
  );
  assert.equal(
    cooldownRemaining(new Date(now).toISOString(), now + 9_000, 8_000),
    0,
  );
});

test("anti-spam: normalizzazione dei duplicati", () => {
  assert.equal(
    normalizeForDuplicate("  C'è  MOLTO   affollamento!! "),
    "c e molto affollamento",
  );
});

test("anti-spam: un messaggio identico recente viene riconosciuto come duplicato", () => {
  const now = Date.parse("2026-01-01T10:00:00.000Z");
  const comments = [
    {
      content: "Tutto regolare, nessun ritardo.",
      createdAt: new Date(now - 120_000).toISOString(),
    },
  ];
  assert.equal(
    hasRecentDuplicateComment(comments, "  TUTTO REGOLARE, nessun ritardo!! ", now),
    true,
  );
  assert.equal(
    hasRecentDuplicateComment(comments, "C'è molto affollamento.", now),
    false,
  );
});

test("ordinamento: i messaggi seguono l'ordine di invio", () => {
  const comments = [
    {
      id: "nuovo",
      authorId: "a",
      authorLevel: 2,
      isConductor: false,
      upvotes: 0,
      downvotes: 0,
      createdAt: "2026-01-01T11:00:00.000Z",
    },
    {
      id: "vecchio",
      authorId: "b",
      authorLevel: 1,
      isConductor: false,
      upvotes: 100,
      downvotes: 0,
      createdAt: "2026-01-01T09:00:00.000Z",
    },
    {
      id: "mezzo",
      authorId: "c",
      authorLevel: 8,
      isConductor: false,
      upvotes: 30,
      downvotes: 0,
      createdAt: "2026-01-01T10:00:00.000Z",
    },
  ];

  assert.deepEqual(
    sortComments(comments).map((comment) => comment.id),
    ["vecchio", "mezzo", "nuovo"],
  );
});

test("ordinamento: ruolo, punteggio e livello non cambiano l'ordine", () => {
  const comments = [
    {
      id: "passeggero-vecchio",
      authorId: "a",
      authorLevel: 1,
      isConductor: false,
      upvotes: 0,
      downvotes: 0,
      createdAt: "2026-01-01T10:00:00.000Z",
    },
    {
      id: "capotreno-nuovo",
      authorId: "b",
      authorLevel: 8,
      isConductor: true,
      upvotes: 500,
      downvotes: 0,
      createdAt: "2026-01-01T11:00:00.000Z",
    },
  ];

  assert.deepEqual(
    sortComments(comments).map((comment) => comment.id),
    ["passeggero-vecchio", "capotreno-nuovo"],
  );
  assert.equal(latestConductor(comments).id, "capotreno-nuovo");
});

test("tra più capotreno vince il più recente", () => {
  const comments = [
    {
      id: "crew-vecchio",
      authorId: "a",
      authorName: "M. Ferri",
      authorLevel: 8,
      isConductor: true,
      upvotes: 100,
      downvotes: 0,
      createdAt: "2026-01-01T10:00:00.000Z",
    },
    {
      id: "crew-nuovo",
      authorId: "b",
      authorName: "L. Basso",
      authorLevel: 7,
      isConductor: true,
      upvotes: 0,
      downvotes: 0,
      createdAt: "2026-01-01T12:00:00.000Z",
    },
    {
      id: "passeggero",
      authorId: "c",
      authorLevel: 3,
      isConductor: false,
      upvotes: 500,
      downvotes: 0,
      createdAt: "2026-01-01T13:00:00.000Z",
    },
  ];

  assert.deepEqual(
    sortComments(comments).map((comment) => comment.id),
    ["crew-vecchio", "crew-nuovo", "passeggero"],
  );
  assert.equal(latestConductor(comments).id, "crew-nuovo");
});

test("tabellone: ordinato per orario di partenza", () => {
  const trains = [
    { id: "soppresso", status: "soppresso", delayMin: 0, departure: "2026-01-01T11:00:00.000Z" },
    { id: "parte", status: "in-partenza", delayMin: 0, departure: "2026-01-01T10:00:00.000Z" },
    { id: "viaggio", status: "in-viaggio", delayMin: 0, departure: "2026-01-01T09:00:00.000Z" },
    { id: "ritardo", status: "in-viaggio", delayMin: 10, departure: "2026-01-01T08:00:00.000Z" },
  ];

  assert.deepEqual(
    sortTrainsForBoard(trains).map((train) => train.id),
    ["ritardo", "viaggio", "parte", "soppresso"],
  );
});

test("tabellone: anche gli arrivati seguono l'orario di partenza", () => {
  const trains = [
    {
      id: "arrivato-vecchio",
      status: "arrivato",
      delayMin: 0,
      departure: "2026-01-01T08:00:00.000Z",
    },
    {
      id: "parte",
      status: "in-partenza",
      delayMin: 0,
      departure: "2026-01-01T10:00:00.000Z",
    },
    {
      id: "arrivato-recente",
      status: "arrivato",
      delayMin: 0,
      departure: "2026-01-01T09:00:00.000Z",
    },
  ];

  assert.deepEqual(
    sortTrainsForBoard(trains).map((train) => train.id),
    ["arrivato-vecchio", "arrivato-recente", "parte"],
  );
});

test("arrivi: il filtro considera solo le fermate dopo la partenza", () => {
  const train = {
    departure: "2026-01-01T10:00:00.000Z",
    stops: [
      { name: "Roma Termini", time: "2026-01-01T09:50:00.000Z" },
      { name: "Roma Tuscolana", time: "2026-01-01T10:00:00.000Z" },
      { name: "Roma Ostiense", time: "2026-01-01T10:08:00.000Z" },
      { name: "Pisa Centrale", time: "2026-01-01T13:20:00.000Z" },
    ],
  };

  assert.deepEqual(stopNamesAfterDeparture(train), [
    "Roma Ostiense",
    "Pisa Centrale",
  ]);
});

test("arrivi: usa l'orario della destinazione scelta, non del capolinea", () => {
  const train = {
    id: "trip-x",
    from: "Roma Termini",
    to: "Civitavecchia",
    departure: "2026-01-01T10:00:00.000Z",
    arrival: "2026-01-01T11:00:00.000Z",
    status: "in-viaggio",
    progress: 0.5,
    stops: [
      {
        name: "Roma Termini",
        time: "2026-01-01T09:55:00.000Z",
        departure: "2026-01-01T10:00:00.000Z",
      },
      {
        name: "Ladispoli-Cerveteri",
        time: "2026-01-01T10:30:00.000Z",
        arrival: "2026-01-01T10:28:00.000Z",
        scheduledArrival: "2026-01-01T10:25:00.000Z",
        arrivalHasRealtime: true,
        departure: "2026-01-01T10:30:00.000Z",
      },
      {
        name: "Civitavecchia",
        time: "2026-01-01T11:00:00.000Z",
        arrival: "2026-01-01T11:00:00.000Z",
      },
    ],
  };

  const view = trainWithDestination(
    train,
    "Ladispoli-Cerveteri",
    Date.parse("2026-01-01T10:10:00.000Z"),
  );
  assert.equal(view.to, "Ladispoli-Cerveteri");
  assert.equal(view.arrival, "2026-01-01T10:28:00.000Z");
  assert.equal(view.status, "in-viaggio");
  assert.ok(Math.abs(view.progress - 10 / 28) < 0.000001);
  const arrived = trainWithDestination(
    train,
    "Ladispoli-Cerveteri",
    Date.parse("2026-01-01T10:29:00.000Z"),
  );
  assert.equal(arrived.status, "arrivato");
  assert.equal(arrived.delayMin, 3);
  assert.equal(arrived.arrivalDelayMin, 3);
  assert.equal(arrived.scheduledArrival, "2026-01-01T10:25:00.000Z");
  assert.equal(arrived.hasRealtime, true);
  assert.equal(trainWithDestination(train, "Civitavecchia"), train);
});

test("arrivi: il treno arrivato mostra il ritardo di arrivo, non quello di partenza", () => {
  const train = normalizeFl5Trip(
    {
      tripId: "trip-z",
      from: {
        name: "Roma Termini",
        departure: "2026-12-19T06:00:00.000Z",
        scheduledDeparture: "2026-12-19T06:00:00.000Z",
      },
      to: {
        name: "Civitavecchia",
        arrival: "2026-12-19T07:00:00.000Z",
        scheduledArrival: "2026-12-19T06:50:00.000Z",
        arrivalTimestampReason: "PREDICTED",
      },
    },
    { delayMin: 0, hasRealtime: false },
    { now: Date.parse("2026-12-19T07:05:00.000Z") },
  );

  assert.equal(train.status, "arrivato");
  assert.equal(train.delayMin, 10);
  assert.equal(train.arrivalDelayMin, 10);
  assert.equal(train.scheduledArrival, "2026-12-19T06:50:00.000Z");
  assert.equal(train.hasRealtime, true);

  const boardTrain = toBoardTrain(
    train,
    {
      departure: "2026-12-19T06:00:00.000Z",
      scheduledDeparture: "2026-12-19T06:00:00.000Z",
      delayMin: 0,
      hasRealtime: false,
    },
    { name: "Roma Termini", queryId: "it-trenitalia_08409:station" },
  );
  assert.equal(boardTrain.delayMin, 10);
  assert.equal(boardTrain.hasRealtime, true);

  const scheduledOnly = normalizeFl5Trip(
    {
      tripId: "trip-no-rt",
      from: {
        name: "Roma Termini",
        departure: "2026-12-19T06:00:00.000Z",
        scheduledDeparture: "2026-12-19T06:00:00.000Z",
      },
      to: {
        name: "Civitavecchia",
        arrival: "2026-12-19T07:00:00.000Z",
        scheduledArrival: "2026-12-19T07:00:00.000Z",
        arrivalTimestampReason: "NO_RT_DATA",
      },
    },
    { delayMin: 5, hasRealtime: true },
    { now: Date.parse("2026-12-19T07:05:00.000Z") },
  );
  assert.equal(scheduledOnly.status, "arrivato");
  assert.equal(scheduledOnly.delayMin, 0);
  assert.equal(scheduledOnly.hasRealtime, false);
});

test("arrivi: conserva arrivo e partenza reali delle fermate intermedie", () => {
  const train = normalizeFl5Trip(
    {
      tripId: "trip-y",
      from: {
        name: "Roma Termini",
        departure: "2026-12-19T06:00:00.000Z",
      },
      intermediateStops: [
        {
          name: "Ladispoli-Cerveteri",
          arrival: "2026-12-19T06:28:00.000Z",
          scheduledArrival: "2026-12-19T06:30:00.000Z",
          departure: "2026-12-19T06:30:00.000Z",
          scheduledDeparture: "2026-12-19T06:31:00.000Z",
        },
      ],
      to: {
        name: "Civitavecchia",
        arrival: "2026-12-19T07:00:00.000Z",
      },
    },
    null,
    { now: Date.parse("2026-12-19T06:10:00.000Z") },
  );

  assert.equal(train.stops[1].arrival, "2026-12-19T06:28:00.000Z");
  assert.equal(
    train.stops[1].scheduledArrival,
    "2026-12-19T06:30:00.000Z",
  );
  assert.equal(train.stops[1].departure, "2026-12-19T06:30:00.000Z");
});

test("quick report: 16 opzioni in 5 tipi, ritardo generico e sostituzione", () => {
  assert.equal(QUICK_REPORT_TYPES.length, 5);
  assert.equal(QUICK_REPORTS.length, 16);
  assert.equal(new Set(QUICK_REPORTS.map((report) => report.id)).size, 16);
  assert.deepEqual(
    new Set(QUICK_REPORT_TYPES.map((type) => type.id)),
    new Set(["crowding", "punctuality", "platform", "announcements", "services"]),
  );
  for (const type of QUICK_REPORT_TYPES) {
    assert.ok(QUICK_REPORTS.some((report) => report.type === type.id));
  }
  for (const report of QUICK_REPORTS) {
    for (const locale of Object.values(locales)) {
      assert.equal(typeof getByPath(locale, report.labelKey), "string");
    }
  }
  assert.equal(getQuickReport("crowded").labelKey, "quickReports.crowded");
  assert.equal(getQuickReport("delay").type, "punctuality");
  assert.equal(getQuickReportType("delay").id, "punctuality");
  assert.equal(getQuickReportType("toilet_ok").id, "services");
  assert.equal(getQuickReport("good_ride"), null);
  assert.equal(getQuickReport("delay_10"), null);
  assert.equal(getQuickReport("rain"), null);
  assert.equal(getQuickReport("wifi_ok"), null);
  assert.equal(getQuickReport("displays_ok"), null);
  assert.equal(getQuickReport("sconosciuto"), null);

  const reports = [
    {
      id: "r1",
      reportType: "crowded",
      authorId: "me",
      createdAt: "2026-01-01T10:00:00.000Z",
    },
    {
      id: "r2",
      reportType: "seats",
      authorId: "me",
      createdAt: "2026-01-01T09:00:00.000Z",
      removedAt: "2026-01-01T09:30:00.000Z",
      replacedBy: "r1",
    },
    {
      id: "r3",
      reportType: "delay",
      authorId: "me",
      createdAt: "2026-01-01T10:05:00.000Z",
    },
    {
      id: "r4",
      reportType: "crowded",
      authorId: "other",
      createdAt: "2026-01-01T10:10:00.000Z",
    },
    {
      id: "r5",
      reportType: "toilet_ok",
      authorId: "me",
      createdAt: "2026-01-01T10:15:00.000Z",
    },
  ];

  const counts = countReportsByType(reports);
  assert.equal(counts.crowded, 2);
  assert.equal(counts.seats, 0);
  assert.equal(counts.delay, 1);
  assert.equal(counts.toilet_ok, 1);
  assert.equal(Object.keys(counts).length, QUICK_REPORTS.length);
  assert.equal(isReportActive(reports[0]), true);
  assert.equal(isReportActive(reports[1]), false);
  assert.equal(hasUsedQuickReportType(reports, "crowding", "me"), true);
  assert.equal(hasUsedQuickReportType(reports, "punctuality", "me"), true);
  assert.equal(hasUsedQuickReportType(reports, "services", "me"), true);
  assert.equal(hasUsedQuickReportType(reports, "platform", "me"), false);

  const replaced = replaceActiveReportsOfType(
    reports,
    "crowding",
    "me",
    "new-id",
    "2026-01-01T11:00:00.000Z",
  );
  assert.equal(replaced.find((item) => item.id === "r1").removedAt, "2026-01-01T11:00:00.000Z");
  assert.equal(replaced.find((item) => item.id === "r1").replacedBy, "new-id");
  assert.equal(replaced.find((item) => item.id === "r2").replacedBy, "r1");
  assert.equal(replaced.find((item) => item.id === "r3").removedAt, undefined);
  assert.equal(replaced.find((item) => item.id === "r4").removedAt, undefined);
  assert.equal(replaced.find((item) => item.id === "r5").removedAt, undefined);
});

test("messaggi rapidi: quindici preimpostati e nessun testo bloccato", () => {
  assert.equal(PRESET_MESSAGES.length, 15);
  assert.equal(new Set(PRESET_MESSAGES.map((preset) => preset.id)).size, 15);
  assert.equal(
    getPresetMessage("tutto-regolare").messageKey,
    "presets.allRegular.message",
  );
  for (const preset of PRESET_MESSAGES) {
    for (const locale of Object.values(locales)) {
      const message = getByPath(locale, preset.messageKey);
      assert.equal(typeof message, "string");
      assert.equal(containsOffensiveLanguage(message), false);
      assert.equal(detectSpamContent(message).isSpam, false);
    }
  }
});

test("livelli: soglie XP e blocco del testo libero", () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(99), 1);
  assert.equal(levelForXp(100), 2);
  assert.equal(levelForXp(249), 2);
  assert.equal(levelForXp(250), 3);
  assert.equal(levelForXp(450), 4);
  assert.equal(xpRequiredForLevel(1), 0);
  assert.equal(xpRequiredForLevel(2), 100);
  assert.equal(xpRequiredForLevel(3), 250);
  assert.equal(xpRequiredForLevel(4), 450);
  assert.equal(getLevelInfo(186).xpToNextLevel, 64);
  assert.equal(titleKeyForLevel(1), LEVEL_TITLE_KEYS[0]);
  assert.equal(titleKeyForLevel(8), LEVEL_TITLE_KEYS.at(-1));

  assert.equal(FREE_TEXT_MIN_LEVEL, 4);
  assert.equal(canWriteFreeText(3, "passenger", false), false);
  assert.equal(canWriteFreeText(4, "passenger", false), true);
  assert.equal(canWriteFreeText(2, "passenger", true), false);
  assert.equal(canWriteFreeText(2, "conductor", false), false);
  assert.equal(canWriteFreeText(2, "conductor", true), true);
});

test("status: etichette tradotte per ogni stato del treno", () => {
  assert.equal(statusKey({ status: "in-viaggio" }), "status.inTransit");
  assert.equal(statusKey({ status: "in-partenza" }), "status.departing");
  assert.equal(statusKey({ status: "soppresso" }), "status.cancelled");
  assert.equal(statusKey({ status: "arrivato" }), "status.arrived");
});

test("community FL5: seed iniziale, statistiche e report sostituiti", () => {
  const state = makeLiveState();
  const stats = getProfileStats(state);
  const comments = getAllComments(state);
  const reports = getAllQuickReports(state);

  assert.equal(state.routes.length, 3);
  assert.equal(state.routes[0].id, "fl5-lazio");
  assert.ok(state.routes.some((route) => route.id === "roma-pisa"));
  assert.ok(state.routes.some((route) => route.id === "roma-grosseto"));
  assert.equal(state.seed.own, true);
  assert.equal(stats.textComments, 3);
  assert.equal(stats.quickReports, 3);
  assert.equal(stats.upvotesReceived, 69);
  assert.equal(stats.upvotesGiven, 3);
  assert.equal(state.profile.xp, 441);
  assert.equal(calculateXpFromContributions(stats), 441);
  assert.equal(levelForXp(state.profile.xp), 3);
  assert.equal(getLevelInfo(state.profile.xp).xpToNextLevel, 9);
  assert.equal(state.profile.rewardedUpvotes.length, 3);

  assert.ok(comments.some((comment) => comment.isConductor));
  assert.ok(comments.some((comment) => comment.authorId === "me"));
  assert.ok(comments.every((comment) => comment.authorId));
  assert.ok(state.trains.every((train) => train.comments.length > 0));
  assert.ok(state.trains.every((train) => train.reports.length > 0));
  assert.ok(state.trains.some((train) => train.status === "soppresso"));
  assert.ok(state.routeComments["fl5-lazio"].length > 0);
  assert.ok(state.routeReports["fl5-lazio"].length > 0);
  assert.ok(state.routeComments["roma-pisa"].length > 0);
  assert.ok(state.routeReports["roma-pisa"].length > 0);
  assert.ok(state.routeComments["roma-grosseto"].length > 0);
  assert.ok(state.routeReports["roma-grosseto"].length > 0);
  assert.ok(reports.every((report) => getQuickReport(report.reportType)));
  assert.ok(reports.some((report) => report.removedAt && report.replacedBy));
  assert.ok(
    reports.filter((report) => report.authorId === "me").length === 3,
    "il profilo iniziale deve avere tre azioni rapide",
  );

  const ownTypes = new Set(
    state.trains
      .flatMap((train) => train.reports)
      .filter((report) => report.authorId === "me")
      .map((report) => getQuickReportType(report.reportType)?.id),
  );
  assert.equal(ownTypes.size, 3);
});

test("community FL5: profili pubblici con storico e segnalazioni sostituite", () => {
  const state = makeLiveState();
  const authorIds = new Set(
    getAllComments(state).map((comment) => comment.authorId),
  );

  for (const authorId of authorIds) {
    const user = findUserRecord(state, authorId);
    assert.ok(user, `profilo mancante per ${authorId}`);
    const reports = getRecentReportsForUser(state, authorId, 50);
    assert.ok(reports.length > 0, `nessuna segnalazione per ${authorId}`);
    assert.ok(reports.every((report) => report.scopeLabel));
    assert.ok(getUserStats(state, authorId).comments > 0);
  }

  const passengerIds = [...authorIds].filter((id) => {
    const user = findUserRecord(state, id);
    return !user?.isConductor;
  });
  assert.ok(
    passengerIds.some((id) =>
      getRecentReportsForUser(state, id, 50).some(
        (report) => report.removedAt && report.replacedBy,
      ),
    ),
    "deve esserci almeno una segnalazione sostituita visibile nel profilo",
  );

  const sampleUser = findUserRecord(state, passengerIds.find((id) => id !== "me"));
  assert.ok(sampleUser?.name);
  assert.ok(sampleUser?.level >= 1);
  assert.ok(sampleUser?.id);
});

test("community FL5: contenuti di esempio puliti e report validi", () => {
  const state = makeLiveState();
  for (const comment of getAllComments(state)) {
    assert.equal(
      containsOffensiveLanguage(comment.content),
      false,
      `contenuto non consentito in ${comment.id}`,
    );
    assert.equal(
      detectSpamContent(comment.content).isSpam,
      false,
      `spam rilevato in ${comment.id}`,
    );
  }
  for (const report of getAllQuickReports(state)) {
    assert.ok(report.authorId);
    assert.ok(getQuickReport(report.reportType));
  }
});

test("community FL5: sotto il livello 4 si usano solo messaggi preimpostati", () => {
  const state = makeLiveState();
  const presetMessages = new Set(
    Object.values(locales.it.presets).map((preset) => preset.message),
  );
  const lowLevelComments = getAllComments(state).filter(
    (comment) => comment.authorLevel < FREE_TEXT_MIN_LEVEL,
  );

  assert.ok(lowLevelComments.length > 0);
  assert.ok(
    lowLevelComments.some((comment) => comment.authorId !== "me"),
  );
  for (const comment of lowLevelComments) {
    assert.ok(
      presetMessages.has(comment.content),
      `commento non preimpostato per ${comment.authorId}: ${comment.content}`,
    );
  }
});

test("community FL5: utenti e capotreni sono più diversificati", () => {
  assert.ok(SAMPLE_USERS.length >= 30);
  assert.ok(SAMPLE_USERS.some((user) => user.level < FREE_TEXT_MIN_LEVEL));
  assert.ok(SAMPLE_USERS.some((user) => user.level >= FREE_TEXT_MIN_LEVEL));
  assert.ok(SAMPLE_USERS.filter((user) => user.isConductor).length >= 6);

  const state = makeLiveState();
  const comments = getAllComments(state);
  const conductors = new Set(
    comments
      .filter((comment) => comment.isConductor)
      .map((comment) => comment.authorId),
  );
  const authors = new Set(comments.map((comment) => comment.authorId));
  assert.ok(conductors.size >= 4);
  assert.ok(authors.size >= 10);
});

test("community FL5: il merge non duplica contenuti e aggiorna i dati live", () => {
  const state = makeLiveState();
  const beforeComments = getAllComments(state).length;
  const beforeReports = getAllQuickReports(state).length;
  const updated = mergeLiveTrains(state, [
    makeLiveTrain("trip-a", { delayMin: 12 }),
  ]);

  assert.equal(updated.trains.length, state.trains.length);
  assert.equal(getAllComments(updated).length, beforeComments);
  assert.equal(getAllQuickReports(updated).length, beforeReports);
  assert.equal(updated.trains.find((train) => train.id === "trip-a").delayMin, 12);

  const extended = mergeLiveTrains(state, [makeLiveTrain("trip-e", { index: 4 })]);
  assert.equal(extended.trains.length, state.trains.length + 1);
  assert.ok(extended.trains.at(-1).comments.length > 0);
  assert.ok(extended.trains.at(-1).reports.length > 0);
  assert.equal(getProfileStats(extended).textComments, 3);
});

test("community: la migrazione aggiorna i dati demo senza perdere il profilo", () => {
  const state = makeLiveState();
  const favorite = state.trains[0].id;
  state.profile.name = "Profilo QA";
  state.profile.xp = 186;
  state.favorites = [favorite];
  state.users = state.users.slice(0, 20);
  state.seed.contentVersion = 0;

  const ownComment = state.trains
    .flatMap((train) => train.comments)
    .find(
      (comment) =>
        comment.authorId === "me" && comment.id.endsWith("-me-c1"),
    );
  ownComment.content = "Si viaggia bene, ci sono posti a sedere.";
  ownComment.upvotes = 6;

  const lowLevelComment = state.trains
    .flatMap((train) => train.comments)
    .find(
      (comment) =>
        comment.authorId !== "me" &&
        comment.authorLevel < FREE_TEXT_MIN_LEVEL,
    );
  lowLevelComment.content = "Testo libero non valido";

  state.trains[0].comments.push({
    id: "qa-user-comment",
    authorId: "me",
    authorName: null,
    authorLevel: 3,
    isConductor: false,
    scope: "train",
    content: "Mio commento personale",
    createdAt: new Date().toISOString(),
    upvotes: 0,
    downvotes: 0,
    userVote: 0,
    spamReports: 0,
  });

  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => (key === STATE_KEY ? JSON.stringify(state) : null),
    setItem: () => {},
  };
  try {
    const loaded = loadState();
    const comments = getAllComments(loaded);
    const presetMessages = new Set(
      Object.values(locales.it.presets).map((preset) => preset.message),
    );
    const migratedOwn = comments.find(
      (comment) =>
        comment.authorId === "me" && comment.id.endsWith("-me-c1"),
    );

    assert.equal(loaded.profile.name, "Profilo QA");
    assert.equal(loaded.profile.xp, 441);
    assert.deepEqual(loaded.favorites, [favorite]);
    assert.equal(loaded.seed.contentVersion, SEED_CONTENT_VERSION);
    assert.equal(loaded.users.length, 38);
    assert.ok(loaded.users.some((user) => user.id === "seed-l-chen"));
    assert.ok(presetMessages.has(migratedOwn.content));
    assert.equal(migratedOwn.upvotes, 23);
    assert.ok(
      comments.some(
        (comment) =>
          comment.id === "qa-user-comment" &&
          comment.content === "Mio commento personale",
      ),
    );
    assert.equal(
      comments.some(
        (comment) => comment.content === "Testo libero non valido",
      ),
      false,
    );
  } finally {
    globalThis.localStorage = previousStorage;
  }
});

test("linee: vengono accettate FL5 e regionali Roma–Pisa/Roma–Grosseto", () => {
  const regional = {
    mode: "REGIONAL_RAIL",
    tripFrom: { name: "CIVITAVECCHIA" },
    tripTo: { name: "ROMA TERMINI" },
  };
  assert.equal(isFl5StopTime(regional), true);
  assert.equal(isFl5StopTime({ ...regional, mode: "HIGHSPEED_RAIL" }), false);
  assert.equal(
    isFl5StopTime({ ...regional, tripTo: { name: "MILANO CENTRALE" } }),
    false,
  );
  const pisa = {
    mode: "REGIONAL_RAIL",
    tripFrom: { name: "PISA CENTRALE" },
    tripTo: { name: "ROMA TERMINI" },
  };
  const grosseto = {
    mode: "REGIONAL_RAIL",
    tripFrom: { name: "GROSSETO" },
    tripTo: { name: "ROMA TERMINI" },
  };
  assert.equal(isFl5StopTime(pisa), false);
  assert.equal(isSupportedStopTime(pisa), true);
  assert.equal(isSupportedStopTime(grosseto), true);
  assert.equal(getRailLineForNames("PISA CENTRALE", "ROMA TERMINI").id, "roma-pisa");
  assert.equal(getRailLineForNames("GROSSETO", "ROMA TERMINI").id, "roma-grosseto");
  assert.equal(getRailLineForNames("ROMA TERMINI", "PISA CENTRALE").id, "roma-pisa");
  assert.equal(
    isSupportedTripLeg({
      from: { name: "PISA CENTRALE" },
      to: { name: "ROMA TERMINI" },
    }),
    true,
  );
  assert.equal(
    isSupportedTripLeg({
      from: { name: "MILANO CENTRALE" },
      to: { name: "LECCE" },
    }),
    false,
  );
  assert.equal(
    isFl5TripLeg({ from: { name: "ROMA TERMINI" }, to: { name: "CIVITAVECCHIA" } }),
    true,
  );
  assert.equal(
    isFl5TripLeg({ from: { name: "MILANO CENTRALE" }, to: { name: "LECCE" } }),
    false,
  );
  assert.equal(
    isFl5TripLeg({ from: { name: "CIVITAVECCHIA" }, to: { name: "CIVITAVECCHIA" } }),
    false,
  );
});

test("orari: ora italiana e giorno relativo", () => {
  assert.equal(formatTime("2026-12-19T05:42:00.000Z", "it"), "06:42");
  assert.equal(formatTime("2026-12-19T05:42:00.000Z", "en"), "06:42");
  const now = Date.parse("2026-12-19T04:00:00.000Z");
  assert.equal(formatRelativeDay("2026-12-19T05:42:00.000Z", "it", now), "");
  assert.equal(
    formatRelativeDay("2026-12-20T05:42:00.000Z", "it", now),
    "domani",
  );
  assert.equal(
    formatRelativeDay("2026-12-20T05:42:00.000Z", "en", now),
    "tomorrow",
  );
});

test("orari: data e ora locale italiana convertita in UTC", () => {
  assert.equal(
    formatDateTimeLocal("2026-12-19T05:42:00.000Z"),
    "2026-12-19T06:42",
  );
  assert.equal(
    parseDateTimeLocal("2026-12-19T06:42"),
    "2026-12-19T05:42:00.000Z",
  );
  assert.equal(
    parseDateTimeLocal("2026-07-19T06:42"),
    "2026-07-19T04:42:00.000Z",
  );
  assert.equal(parseDateTimeLocal("non valida"), null);
});

test("orari: data e ora per il selettore personalizzato", () => {
  const formatted = formatDateTimePicker("2026-12-19T06:42", "it");
  assert.match(formatted, /19 dic 2026/);
  assert.match(formatted, /06:42/);
  assert.equal(formatDateTimePicker("non valida", "it"), "");
});

test("XP: valori delle azioni", () => {
  assert.equal(XP_RULES.comment, 10);
  assert.equal(XP_RULES.quickReport, 20);
  assert.equal(XP_RULES.upvoteGiven, 2);
  assert.equal(XP_RULES.upvoteReceived, 5);
});

test("commenti nascosti: esclusi dalle statistiche e dal conteggio", () => {
  const state = makeLiveState();
  const before = getAllComments(state).length;
  state.trains[0].comments[0].spamReports = SPAM_REPORT_THRESHOLD;
  assert.equal(getAllComments(state).length, before - 1);
});

test("i18n: le lingue hanno le stesse chiavi e gli stessi segnaposto", () => {
  const itKeys = flattenKeys(locales.it);
  const enKeys = flattenKeys(locales.en);
  assert.deepEqual([...itKeys].sort(), [...enKeys].sort());

  for (const key of itKeys) {
    const itValue = getByPath(locales.it, key);
    const enValue = getByPath(locales.en, key);
    assert.equal(typeof itValue, "string", `testo mancante in it: ${key}`);
    assert.equal(typeof enValue, "string", `testo mancante in en: ${key}`);
    assert.ok(itValue.trim(), `testo vuoto in it: ${key}`);
    assert.ok(enValue.trim(), `testo vuoto in en: ${key}`);
    const placeholders = (value) =>
      [...value.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)]
        .map((match) => match[1].trim())
        .sort();
    assert.deepEqual(
      placeholders(itValue),
      placeholders(enValue),
      `segnaposto diversi per ${key}`,
    );
  }
});

test("i18n: tutte le chiavi usate nel codice esistono in entrambe le lingue", () => {
  const keys = new Set();
  const attrPattern =
    /(?:titleKey|textKey|labelKey|messageKey|nameKey):\s*"([^"]+)"/g;

  function collectFiles(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const fullPath = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, dir);
      if (entry.isDirectory()) return collectFiles(fullPath);
      return /\.(jsx?|mjs)$/.test(entry.name) ? [fullPath] : [];
    });
  }

  for (const file of collectFiles(new URL("../src/", import.meta.url))) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(/\bt\(\s*["']([^"']+)["']/g)) {
      keys.add(match[1]);
    }
    for (const match of source.matchAll(attrPattern)) {
      keys.add(match[1]);
    }
  }
  for (const key of LEVEL_TITLE_KEYS) keys.add(key);
  for (const status of ["in-viaggio", "in-partenza", "soppresso", "arrivato"]) {
    keys.add(statusKey({ status }));
  }

  for (const locale of Object.values(locales)) {
    for (const key of keys) {
      const pluralValues = ["one", "other"].map((suffix) =>
        getByPath(locale, `${key}_${suffix}`),
      );
      const hasMessage =
        typeof getByPath(locale, key) === "string" ||
        pluralValues.every((value) => typeof value === "string");
      assert.equal(
        hasMessage,
        true,
        `chiave i18n mancante: ${key}`,
      );
    }
  }
});

test("i18n: i motivi anti-spam sono testi tradotti", () => {
  const result = detectSpamContent(
    "Visita https://promo.example per un'offerta GRATIS",
  );
  assert.ok(result.isSpam);
  assert.ok(result.reasons.length > 0);
  for (const reason of result.reasons) {
    for (const locale of Object.values(locales)) {
      assert.equal(typeof getByPath(locale, reason), "string");
    }
  }
});
