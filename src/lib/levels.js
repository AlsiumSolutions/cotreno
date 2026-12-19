export const XP_RULES = {
  comment: 10,
  quickReport: 20,
  upvoteGiven: 2,
  upvoteReceived: 5,
};

export const FREE_TEXT_MIN_LEVEL = 4;

export const LEVEL_TITLE_KEYS = [
  "levels.titles.newcomer",
  "levels.titles.traveler",
  "levels.titles.eagleEye",
  "levels.titles.reporter",
  "levels.titles.lineExpert",
  "levels.titles.communityVoice",
  "levels.titles.trackCaptain",
  "levels.titles.legend",
];

export function titleKeyForLevel(level) {
  return LEVEL_TITLE_KEYS[
    Math.min(Math.max(1, level), LEVEL_TITLE_KEYS.length) - 1
  ];
}

/**
 * Livello 1: 0-99 XP
 * Livello 2: 100-249 XP (+150)
 * Livello 3: 250-449 XP (+200)
 * e così via, con 50 XP in più per ogni livello.
 */
export function getLevelInfo(xp) {
  const totalXp = Math.max(0, Number.isFinite(Number(xp)) ? Number(xp) : 0);
  let level = 1;
  let floorXp = 0;
  let xpForNextLevel = 100;

  while (totalXp >= floorXp + xpForNextLevel) {
    floorXp += xpForNextLevel;
    level += 1;
    xpForNextLevel += 50;
  }

  const xpIntoLevel = totalXp - floorXp;

  return {
    level,
    titleKey: titleKeyForLevel(level),
    xp: totalXp,
    floorXp,
    xpIntoLevel,
    xpForNextLevel,
    nextLevelXp: floorXp + xpForNextLevel,
    xpToNextLevel: xpForNextLevel - xpIntoLevel,
    progress: Math.min(1, xpIntoLevel / xpForNextLevel),
  };
}

export function levelForXp(xp) {
  return getLevelInfo(xp).level;
}

/** XP totale necessario per iniziare un determinato livello. */
export function xpRequiredForLevel(targetLevel) {
  const target = Math.max(1, Math.floor(Number(targetLevel) || 1));
  let level = 1;
  let floorXp = 0;
  let xpForNextLevel = 100;

  while (level < target) {
    floorXp += xpForNextLevel;
    level += 1;
    xpForNextLevel += 50;
  }

  return floorXp;
}

/**
 * I commenti liberi si sbloccano al livello 4.
 * I capotreno autenticati possono scrivere subito quando pubblicano come capotreno.
 */
export function canWriteFreeText(level, role, conductorUnlocked) {
  if (level >= FREE_TEXT_MIN_LEVEL) return true;
  return role === "conductor" && Boolean(conductorUnlocked);
}
