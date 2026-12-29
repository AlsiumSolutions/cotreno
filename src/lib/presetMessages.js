export const PRESET_MESSAGES = [
  {
    id: "confermo-ritardo",
    labelKey: "presets.confirmDelay.label",
    messageKey: "presets.confirmDelay.message",
  },
  {
    id: "ritardo",
    labelKey: "presets.delay.label",
    messageKey: "presets.delay.message",
  },
  {
    id: "tutto-regolare",
    labelKey: "presets.allRegular.label",
    messageKey: "presets.allRegular.message",
  },
  {
    id: "treno-soppresso",
    labelKey: "presets.cancelled.label",
    messageKey: "presets.cancelled.message",
  },
  {
    id: "affollato",
    labelKey: "presets.veryCrowded.label",
    messageKey: "presets.veryCrowded.message",
  },
  {
    id: "si-viaggia-in-piedi",
    labelKey: "presets.standing.label",
    messageKey: "presets.standing.message",
  },
  {
    id: "posti-liberi",
    labelKey: "presets.seatsAvailable.label",
    messageKey: "presets.seatsAvailable.message",
  },
  {
    id: "annunci-chiari",
    labelKey: "presets.clearAnnouncements.label",
    messageKey: "presets.clearAnnouncements.message",
  },
  {
    id: "nessun-annuncio",
    labelKey: "presets.noAnnouncements.label",
    messageKey: "presets.noAnnouncements.message",
  },
  {
    id: "binario-confermato",
    labelKey: "presets.platformConfirmed.label",
    messageKey: "presets.platformConfirmed.message",
  },
  {
    id: "binario-cambiato",
    labelKey: "presets.platformChanged.label",
    messageKey: "presets.platformChanged.message",
  },
  {
    id: "bagni-ok",
    labelKey: "presets.toiletsOk.label",
    messageKey: "presets.toiletsOk.message",
  },
  {
    id: "bagni-guasti",
    labelKey: "presets.toiletsOff.label",
    messageKey: "presets.toiletsOff.message",
  },
  {
    id: "clima-acceso",
    labelKey: "presets.acOn.label",
    messageKey: "presets.acOn.message",
  },
  {
    id: "clima-spento",
    labelKey: "presets.acOff.label",
    messageKey: "presets.acOff.message",
  },
];

export const PRESET_MESSAGE_BY_ID = Object.fromEntries(
  PRESET_MESSAGES.map((preset) => [preset.id, preset]),
);

export function getPresetMessage(presetId) {
  return PRESET_MESSAGE_BY_ID[presetId] ?? null;
}
