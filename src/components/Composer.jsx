import { useId, useState } from "react";
import {
  LockKeyhole,
  Pin,
  Send,
  ShieldAlert,
  TrainFront,
  UserRound,
  Zap,
} from "lucide-react";
import {
  FREE_TEXT_MIN_LEVEL,
  canWriteFreeText,
  xpRequiredForLevel,
} from "../lib/levels";
import { containsOffensiveLanguage } from "../lib/moderation";
import { PRESET_MESSAGES } from "../lib/presetMessages";
import { QUICK_REPORTS } from "../lib/quickReports";
import { detectSpamContent } from "../lib/spam";
import QuickReportIcon from "./QuickReportIcon";

const MAX_LENGTH = 280;

export default function Composer({
  scope,
  role,
  onRoleChange,
  onPublish,
  onQuickReport,
  onPresetMessage,
  textareaRef,
  quickReportsDisabled,
  quickReportCounts,
  conductorUnlocked,
  levelInfo,
}) {
  const [text, setText] = useState("");
  const fieldId = useId();
  const trimmed = text.trim();
  const isConductor = role === "conductor";
  const freeTextAllowed = canWriteFreeText(
    levelInfo.level,
    role,
    conductorUnlocked,
  );
  const hasProfanity = containsOffensiveLanguage(text);
  const spamCheck = freeTextAllowed
    ? detectSpamContent(text)
    : { isSpam: false, reasons: [] };
  const blocked = hasProfanity || spamCheck.isSpam;
  const xpToFreeText = Math.max(
    0,
    xpRequiredForLevel(FREE_TEXT_MIN_LEVEL) - levelInfo.xp,
  );
  const placeholder =
    scope === "route"
      ? "Com'è la circolazione sulla tratta? Scrivi un aggiornamento…"
      : "Ritardo, binario, affollamento… cosa succede su questo treno?";

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!freeTextAllowed || !trimmed || blocked) return;
    const result = onPublish({ text: trimmed, role });
    if (result?.ok) setText("");
  };

  return (
    <form
      className={`composer ${isConductor ? "composer--conductor" : ""}`}
      onSubmit={handleSubmit}
    >
      <div className="composer__top">
        <div>
          <span className="panel-kicker">Thread live</span>
          <h2>Aggiungi un aggiornamento</h2>
        </div>
        <span className="composer__live">
          <span className="live-dot live-dot--small" aria-hidden="true" />
          Live
        </span>
      </div>

      <div className="role-block">
        <span className="role-label">Commenta come</span>
        <div className="role-switch" role="group" aria-label="Ruolo di pubblicazione">
          <button
            type="button"
            className={`role-switch__btn ${!isConductor ? "is-active" : ""}`}
            aria-pressed={!isConductor}
            onClick={() => onRoleChange("passenger")}
          >
            <UserRound size={15} aria-hidden="true" />
            Passeggero
          </button>
          <button
            type="button"
            className={`role-switch__btn role-switch__btn--conductor ${
              isConductor ? "is-active" : ""
            }`}
            aria-pressed={isConductor}
            onClick={() => onRoleChange("conductor")}
            title={
              conductorUnlocked
                ? "Pubblica come capotreno"
                : "Inserisci il codice capotreno"
            }
          >
            {conductorUnlocked ? (
              <TrainFront size={15} aria-hidden="true" />
            ) : (
              <LockKeyhole size={15} aria-hidden="true" />
            )}
            Capotreno
          </button>
        </div>
      </div>

      {isConductor && (
        <div className="conductor-hint">
          <Pin size={15} aria-hidden="true" />
          <p>
            <strong>I tuoi commenti vanno in cima al thread</strong>, sopra a
            tutti e con qualsiasi punteggio. Accesso capotreno attivo.
          </p>
        </div>
      )}

      <div className="quick-reports">
        <div className="quick-reports__head">
          <span className="quick-reports__title">Quick report</span>
          <span className="xp-pill">
            <Zap size={11} aria-hidden="true" />
            +20 XP
          </span>
        </div>
        <div className="quick-report-grid">
          {QUICK_REPORTS.map((report) => {
            const sent = quickReportsDisabled?.has(report.id);
            const count = quickReportCounts?.[report.id] ?? 0;
            return (
              <button
                key={report.id}
                type="button"
                className={`quick-report-btn quick-report-btn--${report.tone} ${
                  sent ? "is-sent" : ""
                }`}
                onClick={() => onQuickReport(report.id)}
                disabled={sent}
                title={
                  sent
                    ? `Hai già inviato questo quick report da poco (${count} segnalazioni)`
                    : `${report.label}: ${count} segnalazioni. Tocca per aggiungere la tua.`
                }
                aria-label={`${report.label}: ${count} segnalazioni. Aggiungi la tua segnalazione.`}
              >
                <span className="quick-report-btn__icon" aria-hidden="true">
                  <QuickReportIcon name={report.icon} size={17} />
                </span>
                <span className="quick-report-btn__label">{report.label}</span>
                <span className="quick-report-btn__count" aria-hidden="true">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="composer__divider">
        <span>oppure lascia un commento</span>
      </div>

      <div className="preset-messages">
        <div className="preset-messages__head">
          <span className="quick-reports__title">Messaggi rapidi</span>
          <span className="xp-pill">
            <Zap size={11} aria-hidden="true" />
            +10 XP
          </span>
        </div>
        <div className="preset-message-row">
          {PRESET_MESSAGES.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="preset-chip"
              onClick={() => onPresetMessage(preset.id)}
              title={preset.message}
              aria-label={`Pubblica: ${preset.message}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {freeTextAllowed ? (
        <>
          <div className="composer__field">
            <label className="sr-only" htmlFor={fieldId}>
              Il tuo commento
            </label>
            <textarea
              ref={textareaRef}
              id={fieldId}
              value={text}
              onChange={(event) =>
                setText(event.target.value.slice(0, MAX_LENGTH))
              }
              placeholder={placeholder}
              maxLength={MAX_LENGTH}
              rows={3}
              aria-invalid={blocked}
              aria-describedby={`${fieldId}-limit`}
            />
            <span id={`${fieldId}-limit`} className="char-count">
              {text.length}/{MAX_LENGTH}
            </span>
          </div>

          {hasProfanity && (
            <div className="moderation-error" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <p>
                <strong>Commento bloccato.</strong> Contiene parolacce o
                insulti: modificalo per poterlo pubblicare.
              </p>
            </div>
          )}

          {spamCheck.isSpam && (
            <div className="moderation-error" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <p>
                <strong>Possibile spam.</strong> Evita{" "}
                {spamCheck.reasons.join(", ")}. Modifica il messaggio per
                pubblicarlo.
              </p>
            </div>
          )}

          <div className="composer__footer">
            <span className="composer__reward">
              <Zap size={12} aria-hidden="true" />
              +10 XP
            </span>
            <button
              type="submit"
              className="btn btn--publish"
              disabled={!trimmed || blocked}
            >
              <Send size={16} aria-hidden="true" />
              {isConductor ? "Pubblica in cima" : "Pubblica"}
            </button>
          </div>
        </>
      ) : (
        <div className="free-text-lock">
          <span className="free-text-lock__icon" aria-hidden="true">
            <LockKeyhole size={17} />
          </span>
          <div>
            <strong>
              Commenti liberi dal livello {FREE_TEXT_MIN_LEVEL}
            </strong>
            <p>
              Ti mancano {xpToFreeText} XP. Intanto puoi usare i messaggi
              rapidi o i quick report. I capotreno autenticati possono
              scrivere subito.
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
