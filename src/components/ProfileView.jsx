import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Info,
  KeyRound,
  LogOut,
  Medal,
  MessageCircle,
  Moon,
  Pencil,
  Radio,
  Sun,
  ThumbsUp,
  Trophy,
  Zap,
} from "lucide-react";
import { avatarColor, initials } from "../lib/format";
import {
  FREE_TEXT_MIN_LEVEL,
  XP_RULES,
  xpRequiredForLevel,
} from "../lib/levels";
import { getProfileStats } from "../lib/profile";
import Logo from "./Logo";
import { RulesList } from "./Rules";

export default function ProfileView({
  state,
  levelInfo,
  theme,
  conductorUnlocked,
  onRename,
  onToggleTheme,
  onLockConductor,
  onOpenInfo,
}) {
  const name = state.profile.name;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const stats = getProfileStats(state);

  useEffect(() => {
    if (!editing) setDraft(name);
  }, [editing, name]);

  const startEditing = () => {
    setDraft(name);
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(name);
    setEditing(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextName = draft.replace(/\s+/g, " ").trim().slice(0, 24);
    if (!nextName) return;
    onRename(nextName);
    setEditing(false);
  };

  return (
    <div className="page">
      <header className="page-head page-head--profile">
        <div className="page-head__top">
          <Logo light />
          <span className="header-chip">
            <Trophy size={12} aria-hidden="true" />
            Livello {levelInfo.level}
          </span>
        </div>
        <div className="profile-headline">
          <span
            className="avatar avatar--xl"
            style={{ backgroundColor: avatarColor(name) }}
            aria-hidden="true"
          >
            {initials(name)}
          </span>
          <div className="profile-headline__copy">
            <span className="eyebrow eyebrow--light">Il tuo profilo</span>
            <h1>{name}</h1>
            <p className="profile-headline__title">
              <Medal size={13} aria-hidden="true" />
              {levelInfo.title}
            </p>
          </div>
        </div>
      </header>

      <main className="page-content">
        <section className="profile-stats" aria-label="Le tue statistiche">
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--green" aria-hidden="true">
              <MessageCircle size={17} />
            </span>
            <strong>{stats.textComments}</strong>
            <span>commenti</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--orange" aria-hidden="true">
              <Radio size={17} />
            </span>
            <strong>{stats.quickReports}</strong>
            <span>quick report</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--blue" aria-hidden="true">
              <ThumbsUp size={17} />
            </span>
            <strong>{stats.upvotesReceived}</strong>
            <span>upvote ricevuti</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__icon profile-stat__icon--gold" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
            <strong>{stats.upvotesGiven}</strong>
            <span>upvote dati</span>
          </div>
        </section>

        <section className="panel xp-panel" aria-labelledby="xp-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Progressi</span>
              <h2 id="xp-title">Livello {levelInfo.level}</h2>
            </div>
            <span className="xp-total">
              <Zap size={14} aria-hidden="true" />
              {levelInfo.xp} XP
            </span>
          </div>

          <div
            className="xp-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={levelInfo.xpForNextLevel}
            aria-valuenow={levelInfo.xpIntoLevel}
            aria-label={`Progresso verso il livello ${levelInfo.level + 1}`}
          >
            <span style={{ width: `${Math.round(levelInfo.progress * 100)}%` }} />
          </div>
          <div className="xp-progress__legend">
            <span>{levelInfo.title}</span>
            <span>
              {levelInfo.xpIntoLevel}/{levelInfo.xpForNextLevel} XP
            </span>
          </div>
          <p className="xp-next">
            Ti mancano <strong>{levelInfo.xpToNextLevel} XP</strong> per il
            livello {levelInfo.level + 1}.
          </p>
          {levelInfo.level < FREE_TEXT_MIN_LEVEL && (
            <p className="xp-next">
              Commenti liberi al livello {FREE_TEXT_MIN_LEVEL}: mancano{" "}
              <strong>
                {Math.max(
                  0,
                  xpRequiredForLevel(FREE_TEXT_MIN_LEVEL) - levelInfo.xp,
                )}{" "}
                XP
              </strong>
              .
            </p>
          )}

          <div className="xp-rules-grid">
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <MessageCircle size={14} />
              </span>
              <span>Commento</span>
              <strong>+{XP_RULES.comment} XP</strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <Radio size={14} />
              </span>
              <span>Quick report</span>
              <strong>+{XP_RULES.quickReport} XP</strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <ThumbsUp size={14} />
              </span>
              <span>Upvote ricevuto</span>
              <strong>+{XP_RULES.upvoteReceived} XP</strong>
            </div>
            <div>
              <span className="xp-rules__icon" aria-hidden="true">
                <ArrowUpRight size={14} />
              </span>
              <span>Upvote dato</span>
              <strong>+{XP_RULES.upvoteGiven} XP</strong>
            </div>
          </div>
        </section>

        <section className="panel setting-panel" aria-labelledby="theme-title">
          <div className="setting-panel__copy">
            <span className="panel-kicker">Aspetto</span>
            <h2 id="theme-title">
              {theme === "dark" ? "Modalità scura" : "Modalità chiara"}
            </h2>
            <p>
              {theme === "dark"
                ? "Meno luce, più comfort. È la modalità predefinita."
                : "Più luminosa, ideale di giorno."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={theme === "dark"}
            aria-label="Modalità scura"
            className={`theme-switch ${theme === "dark" ? "is-on" : ""}`}
            onClick={onToggleTheme}
          >
            <Moon
              size={13}
              className="theme-switch__icon theme-switch__icon--moon"
              aria-hidden="true"
            />
            <Sun
              size={13}
              className="theme-switch__icon theme-switch__icon--sun"
              aria-hidden="true"
            />
            <span className="theme-switch__thumb" aria-hidden="true" />
          </button>
        </section>

        <section
          className="panel setting-panel crew-panel"
          aria-labelledby="crew-title"
        >
          <div className="crew-panel__main">
            <span
              className={`crew-badge ${conductorUnlocked ? "is-on" : ""}`}
              aria-hidden="true"
            >
              <KeyRound size={18} />
            </span>
            <div className="setting-panel__copy">
              <span className="panel-kicker">Capotreno</span>
              <h2 id="crew-title">
                {conductorUnlocked ? "Accesso attivo" : "Accesso protetto"}
              </h2>
              <p>
                {conductorUnlocked
                  ? "Puoi pubblicare come capotreno, scrivere subito e fissare i tuoi commenti in cima."
                  : "Il ruolo si sblocca con il codice dedicato al personale di bordo."}
              </p>
            </div>
          </div>
          {conductorUnlocked && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onLockConductor}
            >
              <LogOut size={15} /> Disattiva
            </button>
          )}
        </section>

        <section className="panel name-panel" aria-labelledby="name-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Identità</span>
              <h2 id="name-title">Il tuo nome</h2>
            </div>
            {!editing && (
              <button
                type="button"
                className="icon-button icon-button--soft"
                onClick={startEditing}
                aria-label="Modifica il tuo nome"
                title="Modifica nome"
              >
                <Pencil size={17} />
              </button>
            )}
          </div>

          {editing ? (
            <form className="name-form" onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="profile-name">
                Nome visualizzato
              </label>
              <input
                id="profile-name"
                className="text-input"
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={24}
                autoFocus
                placeholder="Nome o nickname"
                autoComplete="off"
              />
              <p className="name-form__hint">
                Comparirà nei commenti che pubblichi. Massimo 24 caratteri.
              </p>
              <div className="name-form__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={cancelEditing}
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="btn btn--primary btn--sm"
                  disabled={!draft.trim()}
                >
                  <Check size={16} /> Salva
                </button>
              </div>
            </form>
          ) : (
            <div className="name-display">
              <span className="name-display__value">{name}</span>
              <span className="name-display__hint">
                Nome mostrato sui tuoi commenti
              </span>
            </div>
          )}
        </section>

        <section className="panel rules-panel" aria-labelledby="rules-title">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Community</span>
              <h2 id="rules-title">Come funziona</h2>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onOpenInfo}
            >
              <Info size={15} /> Dettagli
            </button>
          </div>
          <RulesList compact />
        </section>
      </main>
    </div>
  );
}
