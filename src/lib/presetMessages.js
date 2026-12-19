export const PRESET_MESSAGES = [
  {
    id: "confermo-ritardo",
    label: "Confermo il ritardo",
    message: "Confermo il ritardo segnalato.",
  },
  {
    id: "tutto-regolare",
    label: "Tutto regolare",
    message: "Tutto regolare, nessun ritardo.",
  },
  {
    id: "affollato",
    label: "Molto affollato",
    message: "C'è molto affollamento.",
  },
  {
    id: "posti-liberi",
    label: "Posti liberi",
    message: "Ci sono posti liberi, si viaggia bene.",
  },
  {
    id: "binario-cambiato",
    label: "Binario cambiato",
    message: "Attenzione: binario cambiato, controllate i display.",
  },
  {
    id: "fermo-senza-annunci",
    label: "Fermo senza annunci",
    message: "Il treno è fermo e non ci sono annunci.",
  },
];

export const PRESET_MESSAGE_BY_ID = Object.fromEntries(
  PRESET_MESSAGES.map((preset) => [preset.id, preset]),
);

export function getPresetMessage(presetId) {
  return PRESET_MESSAGE_BY_ID[presetId] ?? null;
}
