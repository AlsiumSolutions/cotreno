import { DIALECT_INSULTS, DIALECT_INSULT_STEMS } from "./dialectLexicon.js";

const OFFENSIVE_TERMS = [
  // Italiano — parolacce, insulti e bestemmie
  "cazzo",
  "cazzi",
  "cazza",
  "cazzata",
  "cazzate",
  "cazzone",
  "cazzoni",
  "cazzona",
  "incazzato",
  "incazzata",
  "incazzati",
  "incazzate",
  "incazzare",
  "incazzatura",
  "scazzo",
  "scazzato",
  "scazzata",
  "scazzati",
  "scazzate",
  "merda",
  "merde",
  "merdoso",
  "merdosa",
  "merdosi",
  "merdose",
  "stronzo",
  "stronza",
  "stronzi",
  "stronze",
  "stronzata",
  "stronzate",
  "coglione",
  "cogliona",
  "coglioni",
  "minchia",
  "minchione",
  "minchiona",
  "minchioni",
  "minchiata",
  "minchiate",
  "vaffanculo",
  "affanculo",
  "fanculo",
  "puttana",
  "puttane",
  "puttanata",
  "puttanate",
  "troia",
  "troie",
  "zoccola",
  "zoccole",
  "culo",
  "culi",
  "culone",
  "culona",
  "bastardo",
  "bastarda",
  "bastardi",
  "bastarde",
  "cretino",
  "cretina",
  "cretini",
  "cretine",
  "deficiente",
  "deficienti",
  "imbecille",
  "imbecilli",
  "idiota",
  "idioti",
  "scemo",
  "scema",
  "scemi",
  "sceme",
  "figlio di puttana",
  "figlia di puttana",
  "figli di puttana",
  "figlio di troia",
  "figlia di troia",
  "porco dio",
  "porcoddio",
  "porca madonna",
  "dio cane",
  "dio porco",
  "frocio",
  "frocia",
  "froci",
  "frocie",
  "ricchione",
  "ricchioni",
  "negro",
  "negra",
  "negri",
  "negre",
  // Inglese
  "fuck",
  "fucks",
  "fucking",
  "fucked",
  "fucker",
  "fuckers",
  "motherfucker",
  "motherfuckers",
  "shit",
  "shits",
  "shitty",
  "bitch",
  "bitches",
  "asshole",
  "assholes",
  "dick",
  "dicks",
  "dickhead",
  "dickheads",
  "cunt",
  "cunts",
  "whore",
  "whores",
  "slut",
  "sluts",
  "bastard",
  "bastards",
  "damn",
  "crap",
  "bullshit",
  "wtf",
  "stfu",
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForModeration(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'");
}

const WORD_START = "(?<![\\p{L}\\p{N}_])";
const WORD_END = "(?![\\p{L}\\p{N}_])";

const termPattern = [...OFFENSIVE_TERMS, ...DIALECT_INSULTS]
  .sort((a, b) => b.length - a.length)
  .map((term) =>
    term
      .split(/\s+/)
      .map(escapeRegExp)
      .join("\\s+"),
  )
  .join("|");

const OFFENSIVE_PATTERN = new RegExp(
  `${WORD_START}(?:${termPattern})${WORD_END}`,
  "iu",
);

const dialectStemPattern = [...DIALECT_INSULT_STEMS]
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join("|");
const DIALECT_INSULT_PATTERN = new RegExp(
  `${WORD_START}(?:${dialectStemPattern})[\\p{L}]*${WORD_END}`,
  "iu",
);

const BLASPHEMY_START = WORD_START;
const BLASPHEMY_END = WORD_END;
const BLASPHEMY_TARGET =
  "(?:santocristo|santocristu|santiddio|madonna|madonn|madunna|maronna|marònna|madò|madó|mado|mad|cristo|cristu|crist|gesù|gesu|ddio|diu|deus|deu|dio|zio|zia|giuda|maremma)";
const BLASPHEMY_INSULT = [
  "assassino",
  "assassina",
  "asino",
  "asina",
  "bestia",
  "boia",
  "cagna",
  "cane",
  "delinquente",
  "demonio",
  "diavolo",
  "impiccato",
  "impiccata",
  "infame",
  "ladro",
  "ladra",
  "maledetto",
  "maledetta",
  "maiale",
  "maiala",
  "porco",
  "porca",
  "ritardato",
  "ritardata",
  "satana",
  "schifoso",
  "schifosa",
  "serpente",
  "sporco",
  "sporca",
  "verme",
  "zozzo",
  "zozza",
  // Varianti dialettali e parole usate nelle bestemmie contro Dio o i santi.
  "cani",
  "canu",
  "cagni",
  "cagne",
  "porcu",
  "porci",
  "porche",
  "maiali",
  "maial",
  "capra",
  "capre",
  "caprone",
  "caproni",
  "vacca",
  "vacche",
  "scimmia",
  "scimmie",
  "pecora",
  "pecore",
  "somaro",
  "somara",
  "somari",
  "somare",
  "ciuccio",
  "ciuccia",
  "ciucci",
  "ciuccie",
  "ciucciu",
  "sceccu",
  "scecca",
  "scecchi",
  "asini",
  "asine",
  "bestie",
  "carogne",
  "marrano",
  "marrana",
  "marrani",
  "marrane",
  "beduino",
  "beduina",
  "beduini",
  "beduine",
  "giuda",
  "rospo",
  "rospi",
  "topo",
  "topi",
  "sorcio",
  "sorci",
  "corvo",
  "corvi",
  "avvoltoio",
  "avvoltoi",
  "cammello",
  "cammelli",
  "elefante",
  "elefanti",
  // Forme abbreviate o troncate usate nelle bestemmie.
  "assassin",
  "asin",
  "bastard",
  "besti",
  "bo",
  "cagn",
  "can",
  "cazz",
  "cazzon",
  "coglion",
  "cretin",
  "delinquent",
  "demon",
  "deficient",
  "diavol",
  "idiot",
  "impiccat",
  "infam",
  "ladr",
  "maledett",
  "maial",
  "merd",
  "minchi",
  "minchion",
  "porc",
  "puttan",
  "ritardat",
  "satan",
  "scem",
  "serpent",
  "schifos",
  "sporc",
  "stron",
  "stronz",
  "troi",
  "verm",
  "zoccol",
  "zozz",
].join("|");

const BLASPHEMY_PATTERN = new RegExp(
  [
    `${BLASPHEMY_START}(?:porco|porca|porci|porche|porc|porcu|purcu)[\\s-]*${BLASPHEMY_TARGET}${BLASPHEMY_END}`,
    `${BLASPHEMY_START}${BLASPHEMY_TARGET}[\\s-]*(?:${BLASPHEMY_INSULT})${BLASPHEMY_END}`,
    `${BLASPHEMY_START}(?:${BLASPHEMY_INSULT})[\\s-]*${BLASPHEMY_TARGET}${BLASPHEMY_END}`,
    `${BLASPHEMY_START}dio[\\s-]*fa${BLASPHEMY_END}`,
    `${BLASPHEMY_START}dio[\\s-]*mondo${BLASPHEMY_END}`,
  ].join("|"),
  "iu",
);

const MANNAGGIA_PATTERN = new RegExp(
  `${WORD_START}mannaggia[\\s-]*(?:(?:a|al|alla|la|lu|lo|li|le|u|o|i|'a|'o|'u)[\\s-]*)?${BLASPHEMY_TARGET}${WORD_END}`,
  "iu",
);

/**
 * Restituisce true se il testo contiene parolacce, insulti o bestemmie.
 * I commenti con linguaggio non consentito vengono bloccati, non censurati.
 */
export function containsOffensiveLanguage(input) {
  const text = normalizeForModeration(input);
  return (
    OFFENSIVE_PATTERN.test(text) ||
    DIALECT_INSULT_PATTERN.test(text) ||
    BLASPHEMY_PATTERN.test(text) ||
    MANNAGGIA_PATTERN.test(text)
  );
}

export { OFFENSIVE_TERMS };
