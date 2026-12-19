export const SPAM_REPORT_THRESHOLD = 3;
export const COMMENT_RATE_LIMIT_MS = 8_000;
export const COMMENT_DUPLICATE_WINDOW_MS = 15 * 60_000;
export const QUICK_REPORT_RATE_LIMIT_MS = 4_000;

const CONTACT_PATTERN =
  /(https?:\/\/|www\.|t\.me\/|wa\.me\/|@[a-z0-9_]{2,}\b|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i;
const PHONE_PATTERN = /(?=(?:\D*\d){9,})\+?\d[\d\s().-]{7,}\d/;
const PROMO_PATTERN =
  /\b(?:promo|promozion\w*|scont[oi]|offert[ae]|compra ora|in vendita|vendesi|guadagn\w*|cripto\w*|bitcoin|telegram|whatsapp|clicca(?: qui)?|iscriviti|iscrizion\w*|referral|codice invito|link in bio|gratis|vincit[ae]|monetizz\w*)\b/i;
const REPEATED_CHARACTERS = /(\S)\1{4,}/u;
const REPEATED_WORDS = /\b([\p{L}\p{N}]{2,})(?:\s+\1){3,}\b/iu;
const EXCESSIVE_PUNCTUATION = /[!?]{5,}|([!?.,;:])\1{5,}/;

function isMostlyUppercase(text) {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length < 18) return false;
  const uppercase = letters.filter(
    (letter) => letter === letter.toUpperCase() && letter !== letter.toLowerCase(),
  ).length;
  return uppercase / letters.length >= 0.7;
}

/**
 * Riconosce contenuti riconducibili a spam: link/contatti, linguaggio
 * promozionale, testo quasi tutto maiuscolo, ripetizioni e punteggiatura fissa.
 */
export function detectSpamContent(input) {
  const text = String(input ?? "");
  const reasons = [];

  if (CONTACT_PATTERN.test(text) || PHONE_PATTERN.test(text)) {
    reasons.push("link o contatti");
  }
  if (PROMO_PATTERN.test(text)) {
    reasons.push("linguaggio promozionale");
  }
  if (isMostlyUppercase(text)) {
    reasons.push("testo quasi tutto in maiuscolo");
  }
  if (REPEATED_CHARACTERS.test(text) || REPEATED_WORDS.test(text)) {
    reasons.push("caratteri o parole ripetute");
  }
  if (EXCESSIVE_PUNCTUATION.test(text)) {
    reasons.push("punteggiatura eccessiva");
  }

  return { isSpam: reasons.length > 0, reasons };
}

export function normalizeForDuplicate(input) {
  return String(input ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasRecentDuplicateComment(
  comments,
  content,
  now = Date.now(),
  windowMs = COMMENT_DUPLICATE_WINDOW_MS,
) {
  const normalized = normalizeForDuplicate(content);
  return comments.some(
    (comment) =>
      normalizeForDuplicate(comment.content) === normalized &&
      now - new Date(comment.createdAt).getTime() < windowMs,
  );
}

export function isCommentHidden(comment) {
  return (Number(comment?.spamReports) || 0) >= SPAM_REPORT_THRESHOLD;
}

export function cooldownRemaining(lastCreatedAt, now, cooldownMs) {
  if (!lastCreatedAt) return 0;
  const last = new Date(lastCreatedAt).getTime();
  if (!Number.isFinite(last)) return 0;
  return Math.max(0, cooldownMs - Math.max(0, now - last));
}
