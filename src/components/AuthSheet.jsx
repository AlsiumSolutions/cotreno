import { useEffect, useRef, useState } from "react";
import { KeyRound, LockKeyhole, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function AuthSheet({ open, onClose, onUnlock, onSuccess }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [code, setCode] = useState("");
  const [errorKey, setErrorKey] = useState("");

  useEffect(() => {
    if (!open) return undefined;

    setCode("");
    setErrorKey("");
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
      setErrorKey("empty");
      inputRef.current?.focus();
      return;
    }

    if (!onUnlock(value)) {
      setErrorKey("invalid");
      inputRef.current?.select();
      return;
    }

    setErrorKey("");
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
              <span className="sheet-kicker">{t("auth.kicker")}</span>
              <h2 id="auth-title">{t("auth.title")}</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button icon-button--soft"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            <X size={19} />
          </button>
        </div>

        <p className="auth-sheet__intro">{t("auth.intro")}</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-form__label" htmlFor="conductor-code">
            {t("auth.label")}
          </label>
          <div className={`auth-form__field ${errorKey ? "is-invalid" : ""}`}>
            <LockKeyhole size={17} aria-hidden="true" />
            <input
              ref={inputRef}
              id="conductor-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (errorKey) setErrorKey("");
              }}
              placeholder={t("auth.placeholder")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              aria-invalid={Boolean(errorKey)}
              aria-describedby={errorKey ? "conductor-code-error" : undefined}
            />
          </div>
          {errorKey && (
            <p className="auth-form__error" id="conductor-code-error" role="alert">
              {errorKey === "empty"
                ? t("auth.errorEmpty")
                : t("auth.errorInvalid")}
            </p>
          )}

          <div className="auth-form__actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onClose}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" className="btn btn--primary btn--sm">
              {t("auth.submit")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
