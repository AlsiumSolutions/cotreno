const AVATAR_COLORS = [
  "#b45309",
  "#c2410c",
  "#1d4ed8",
  "#7e22ce",
  "#be123c",
  "#0e7490",
  "#9a3412",
  "#4f46e5",
];

const LOCALE_TAGS = {
  it: "it-IT",
  en: "en-GB",
};

// Gli orari ferroviari sono sempre quelli italiani, anche se il dispositivo
// dell'utente si trova in un altro fuso.
const TRAIN_TIME_ZONE = "Europe/Rome";

const formatterCache = new Map();

function localeTag(language) {
  const base = String(language ?? "it").split("-")[0];
  return LOCALE_TAGS[base] ?? LOCALE_TAGS.it;
}

function cachedFormatter(key, factory) {
  if (!formatterCache.has(key)) {
    formatterCache.set(key, factory());
  }
  return formatterCache.get(key);
}

function dateTimeFormatter(locale, options) {
  return cachedFormatter(
    `datetime:${locale}:${JSON.stringify(options)}`,
    () =>
      new Intl.DateTimeFormat(locale, {
        timeZone: TRAIN_TIME_ZONE,
        ...options,
      }),
  );
}

function relativeFormatterFor(locale) {
  return cachedFormatter(
    `relative:${locale}`,
    () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" }),
  );
}

function dateTimeLocalFormatter() {
  return cachedFormatter(
    "datetime-local",
    () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: TRAIN_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
  );
}

function timeZoneOffsetMs(date) {
  const formatter = cachedFormatter(
    "timezone-offset",
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: TRAIN_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
  );
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - date.getTime();
}

/** Valore per <input type="datetime-local"> in ora italiana. */
export function formatDateTimeLocal(value = Date.now()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(
    dateTimeLocalFormatter()
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Converte un valore datetime-local (ora italiana) in ISO UTC. */
export function parseDateTimeLocal(value) {
  if (typeof value !== "string") return null;
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/,
  );
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const wallClock = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  );
  if (!Number.isFinite(wallClock)) return null;

  let offset = timeZoneOffsetMs(new Date(wallClock));
  let utc = wallClock - offset;
  offset = timeZoneOffsetMs(new Date(utc));
  utc = wallClock - offset;
  return new Date(utc).toISOString();
}

/** Data e ora locali italiane pronte per il selettore personalizzato. */
export function formatDateTimePicker(value, language = "it") {
  const iso = parseDateTimeLocal(value);
  if (!iso) return "";
  return dateTimeFormatter(localeTag(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(value, language = "it") {
  if (value === null || value === undefined || value === "") return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return dateTimeFormatter(localeTag(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatFullDate(value, language = "it") {
  if (value === null || value === undefined || value === "") return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateTimeFormatter(localeTag(language), {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function timeAgo(value, language = "it", now = Date.now()) {
  if (value === null || value === undefined || value === "") return "";
  const date = new Date(value);
  const timestamp = date.getTime();
  if (Number.isNaN(timestamp)) return "";

  const locale = localeTag(language);
  const relativeFormatter = relativeFormatterFor(locale);
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60_000);

  if (minutes < 1) return relativeFormatter.format(0, "second");
  if (minutes < 60) return relativeFormatter.format(-minutes, "minute");

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relativeFormatter.format(-hours, "hour");

  const days = Math.floor(hours / 24);
  if (days < 7) return relativeFormatter.format(-days, "day");

  return dateTimeFormatter(locale, {
    day: "numeric",
    month: "short",
  }).format(date);
}

/**
 * Etichetta relativa per il giorno di una corsa: vuota se è oggi (ora
 * italiana), "domani" se è il giorno successivo, altrimenti il giorno
 * relativo localizzato.
 */
export function formatRelativeDay(value, language = "it", now = Date.now()) {
  if (value === null || value === undefined || value === "") return "";
  const date = new Date(value);
  const current = new Date(now);
  if (Number.isNaN(date.getTime()) || Number.isNaN(current.getTime())) return "";

  const dayKeyFormatter = cachedFormatter(
    "day-key",
    () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: TRAIN_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
  );
  const targetKey = dayKeyFormatter.format(date);
  const currentKey = dayKeyFormatter.format(current);
  if (targetKey === currentKey) return "";

  const dayDifference = Math.round(
    (Date.parse(`${targetKey}T00:00:00Z`) -
      Date.parse(`${currentKey}T00:00:00Z`)) /
      86_400_000,
  );
  return relativeFormatterFor(localeTag(language)).format(dayDifference, "day");
}

export function minutesUntil(value, now = Date.now()) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 0;
  return Math.max(0, Math.round((timestamp - now) / 60_000));
}

export function initials(name) {
  const clean = String(name ?? "").trim();
  if (!clean) return "?";

  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export function avatarColor(name) {
  const text = String(name ?? "CoTreno");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function normalizeSearch(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
