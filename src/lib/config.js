/** Codice per l'accesso al ruolo capotreno. Può essere sovrascritto con VITE_CONDUCTOR_CODE. */
export const CONDUCTOR_CODE = String(
  import.meta.env?.VITE_CONDUCTOR_CODE || "CREW-2026",
)
  .trim()
  .toUpperCase();
