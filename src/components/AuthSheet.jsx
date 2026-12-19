import { useEffect, useRef, useState } from "react";
import { KeyRound, LockKeyhole, X } from "lucide-react";

export default function AuthSheet({ open, onClose, onUnlock, onSuccess }) {
  const inputRef = useRef(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;

    setCode("");
    setError("");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => inputRef.current?.focus());

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const value = code.trim();
    if (!value) {
      setError("Inserisci il codice capotreno.");
      inputRef.current?.focus();
      return;
    }

    if (!onUnlock(value)) {
      setError("Codice non valido. Controlla e riprova.");
      inputRef.current?.select();
      return;
    }

    setError("");
    onSuccess();
  };

  return (
    <div
      className="sheet-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="auth-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <div className="auth-sheet__heading">
            <span className="auth-sheet__icon" aria-hidden="true">
              <KeyRound size={20} />
            </span>
            <div>
              <span className="sheet-kicker">Personale di bordo</span>
              <h2 id="auth-title">Accesso capotreno</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button icon-button--soft"
            onClick={onClose}
            aria-label="Chiudi"
          >
            <X size={19} />
          </button>
        </div>

        <p className="auth-sheet__intro">
          Inserisci il codice riservato al personale per pubblicare come
          capotreno. L'accesso resta attivo per questa sessione.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-form__label" htmlFor="conductor-code">
            Codice capotreno
          </label>
          <div className={`auth-form__field ${error ? "is-invalid" : ""}`}>
            <LockKeyhole size={17} aria-hidden="true" />
            <input
              ref={inputRef}
              id="conductor-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (error) setError("");
              }}
              placeholder="Inserisci il codice"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "conductor-code-error" : undefined}
            />
          </div>
          {error && (
            <p className="auth-form__error" id="conductor-code-error" role="alert">
              {error}
            </p>
          )}

          <div className="auth-form__actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onClose}
            >
              Annulla
            </button>
            <button type="submit" className="btn btn--primary btn--sm">
              Autentica
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
