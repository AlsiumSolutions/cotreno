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

const termPattern = [...OFFENSIVE_TERMS]
  .sort((a, b) => b.length - a.length)
  .map((term) =>
    term
      .split(/\s+/)
      .map(escapeRegExp)
      .join("\\s+"),
  )
  .join("|");

const OFFENSIVE_PATTERN = new RegExp(`\\b(?:${termPattern})\\b`, "i");

const BLASPHEMY_START = "(?<![\\p{L}\\p{N}_])";
const BLASPHEMY_END = "(?![\\p{L}\\p{N}_])";
const BLASPHEMY_TARGET =
  "(?:dio|madonna|cristo|gesù|gesu)";
const BLASPHEMY_INSULT = [
  "assassino",
  "assassina",
  "asino",
  "asina",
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
].join("|");

const BLASPHEMY_PATTERN = new RegExp(
  [
    `${BLASPHEMY_START}(?:porco|porca|porci|porche)[\\s-]*${BLASPHEMY_TARGET}${BLASPHEMY_END}`,
    `${BLASPHEMY_START}${BLASPHEMY_TARGET}[\\s-]*(?:${BLASPHEMY_INSULT})${BLASPHEMY_END}`,
    `${BLASPHEMY_START}(?:${BLASPHEMY_INSULT})[\\s-]*${BLASPHEMY_TARGET}${BLASPHEMY_END}`,
    `${BLASPHEMY_START}dio[\\s-]*fa${BLASPHEMY_END}`,
    `${BLASPHEMY_START}dio[\\s-]*mondo${BLASPHEMY_END}`,
  ].join("|"),
  "iu",
);

/**
 * Restituisce true se il testo contiene parolacce, insulti o bestemmie.
 * I commenti con linguaggio non consentito vengono bloccati, non censurati.
 */
export function containsOffensiveLanguage(input) {
  const text = String(input ?? "");
  return OFFENSIVE_PATTERN.test(text) || BLASPHEMY_PATTERN.test(text);
}

export { OFFENSIVE_TERMS };
