export const PRESET_MESSAGES = [
  {
    id: "confermo-ritardo",
    labelKey: "presets.confirmDelay.label",
    messageKey: "presets.confirmDelay.message",
  },
  {
    id: "tutto-regolare",
    labelKey: "presets.allRegular.label",
    messageKey: "presets.allRegular.message",
  },
  {
    id: "ritardo-10",
    labelKey: "presets.delay10.label",
    messageKey: "presets.delay10.message",
  },
  {
    id: "treno-soppresso",
    labelKey: "presets.cancelled.label",
    messageKey: "presets.cancelled.message",
  },
  {
    id: "sono-a-bordo",
    labelKey: "presets.onBoard.label",
    messageKey: "presets.onBoard.message",
  },
  {
    id: "in-arrivo",
    labelKey: "presets.arriving.label",
    messageKey: "presets.arriving.message",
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
    id: "binario-cambiato",
    labelKey: "presets.platformChanged.label",
    messageKey: "presets.platformChanged.message",
  },
  {
    id: "fermo-senza-annunci",
    labelKey: "presets.stoppedNoAnnouncements.label",
    messageKey: "presets.stoppedNoAnnouncements.message",
  },
];

export const PRESET_MESSAGE_BY_ID = Object.fromEntries(
  PRESET_MESSAGES.map((preset) => [preset.id, preset]),
);

export function getPresetMessage(presetId) {
  return PRESET_MESSAGE_BY_ID[presetId] ?? null;
}
