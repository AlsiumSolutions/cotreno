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
    id: "affollato",
    labelKey: "presets.veryCrowded.label",
    messageKey: "presets.veryCrowded.message",
  },
  {
    id: "posti-liberi",
    labelKey: "presets.seatsAvailable.label",
    messageKey: "presets.seatsAvailable.message",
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
