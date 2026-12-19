import { useEffect, useRef } from "react";
import { Info, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RulesList } from "./Rules";

export default function InfoSheet({ open, onClose }) {
  const { t } = useTranslation();
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="sheet-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="info-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <span className="sheet-kicker">{t("info.kicker")}</span>
            <h2 id="info-title">{t("info.title")}</h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button icon-button--soft"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            <X size={19} />
          </button>
        </div>

        <RulesList />

        <div className="info-callout">
          <Info size={17} aria-hidden="true" />
          <p>{t("info.callout")}</p>
        </div>

        <button type="button" className="btn btn--dark btn--full" onClick={onClose}>
          {t("info.confirm")}
        </button>
      </section>
    </div>
  );
}
