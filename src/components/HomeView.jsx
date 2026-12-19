import { useMemo, useState } from "react";
import {
  CircleAlert,
  MessageCircle,
  Search,
  Star,
  TrainFront,
  X,
  Zap,
} from "lucide-react";
import { avatarColor, initials, normalizeSearch } from "../lib/format";
import { getAllComments } from "../lib/profile";
import { isCommentHidden } from "../lib/spam";
import {
  sortTrainsForBoard,
  trainMatchesSearch,
} from "../lib/thread";
import Logo from "./Logo";
import TrainCard from "./TrainCard";

const FILTERS = [
  { id: "all", label: "Tutti", match: () => true },
  {
    id: "in-viaggio",
    label: "In viaggio",
    match: (train) => train.status === "in-viaggio",
  },
  {
    id: "delayed",
    label: "In ritardo",
    match: (train) => train.delayMin > 0,
  },
  {
    id: "departing",
    label: "In partenza",
    match: (train) => train.status === "in-partenza",
  },
  {
    id: "cancelled",
    label: "Soppresso",
    match: (train) => train.status === "soppresso",
  },
  {
    id: "favorites",
    label: "Preferiti",
    match: (train, favorites) => favorites.includes(train.id),
  },
];

export default function HomeView({ state, levelInfo, onToggleFavorite }) {
  const [query, setQuery] = useState("");
  const [filterId, setFilterId] = useState("all");

  const liveCount = state.trains.filter(
    (train) => train.status === "in-viaggio",
  ).length;
  const delayedCount = state.trains.filter((train) => train.delayMin > 0).length;
  const reportCount = getAllComments(state).length;

  const filteredTrains = useMemo(() => {
    const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0];
    return sortTrainsForBoard(state.trains)
      .filter((train) => filter.match(train, state.favorites))
      .filter((train) => trainMatchesSearch(train, query));
  }, [filterId, query, state.favorites, state.trains]);

  const hasFilters = filterId !== "all" || query.trim().length > 0;
  const resetFilters = () => {
    setQuery("");
    setFilterId("all");
  };

  const emptyFavorites =
    !query.trim() && filterId === "favorites" && state.favorites.length === 0;
  const normalizedQuery = normalizeSearch(query).trim();
  const profile = state.profile;

  return (
    <div className="home">
      <header className="home-hero">
        <div className="hero-glow" aria-hidden="true" />
        <svg
          className="hero-art"
          viewBox="0 0 240 240"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M10 210C86 174 94 82 224 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="2 10"
            strokeLinecap="round"
          />
          <path
            d="M46 232C116 190 146 118 236 96"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 10"
            strokeLinecap="round"
            opacity=".65"
          />
          <circle cx="10" cy="210" r="5" fill="currentColor" />
          <circle cx="224" cy="48" r="5" fill="currentColor" />
          <circle cx="46" cy="232" r="4" fill="currentColor" opacity=".65" />
          <circle cx="236" cy="96" r="4" fill="currentColor" opacity=".65" />
        </svg>

        <div className="home-hero__top">
          <Logo light />
          <a
            href="#/profilo"
            className="hero-user"
            aria-label={`Profilo di ${profile.name}, livello ${levelInfo.level}`}
          >
            <span
              className="avatar hero-user__avatar"
              style={{ backgroundColor: avatarColor(profile.name) }}
              aria-hidden="true"
            >
              {initials(profile.name)}
            </span>
            <span className="hero-user__level">Lv. {levelInfo.level}</span>
          </a>
        </div>

        <div className="home-hero__copy">
          <span className="eyebrow eyebrow--light">
            <span className="live-dot" aria-hidden="true" />
            Community live
          </span>
          <h1>
            Il tuo treno,
            <br />
            <span>in tempo reale.</span>
          </h1>
          <p>Ritardi, binari e dritti da chi è già a bordo.</p>
        </div>
      </header>

      <main className="home-main">
        <div className="search-bar">
          <Search size={19} aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cerca numero o stazione…"
            aria-label="Cerca un treno per numero, tratta o categoria"
            autoComplete="off"
            spellCheck="false"
            enterKeyHint="search"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery("")}
              aria-label="Cancella ricerca"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <section className="stats-card" aria-label="Riepilogo della rete">
          <div className="stat">
            <span className="stat__icon stat__icon--green" aria-hidden="true">
              <TrainFront size={16} />
            </span>
            <div>
              <strong>{liveCount}</strong>
              <span>in viaggio</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon stat__icon--orange" aria-hidden="true">
              <CircleAlert size={16} />
            </span>
            <div>
              <strong>{delayedCount}</strong>
              <span>in ritardo</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon stat__icon--blue" aria-hidden="true">
              <MessageCircle size={16} />
            </span>
            <div>
              <strong>{reportCount}</strong>
              <span>commenti</span>
            </div>
          </div>
        </section>

        <section className="trains-section" aria-labelledby="trains-title">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Oggi in rete</span>
              <h2 id="trains-title">Treni da seguire</h2>
            </div>
            <span className="section-count" aria-label={`${filteredTrains.length} treni`}>
              {filteredTrains.length}
            </span>
          </div>

          <div className="filter-row" role="group" aria-label="Filtra i treni">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`filter-chip ${filterId === filter.id ? "is-active" : ""}`}
                onClick={() => setFilterId(filter.id)}
                aria-pressed={filterId === filter.id}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredTrains.length > 0 ? (
            <div className="train-list">
              {filteredTrains.map((train) => (
                <TrainCard
                  key={train.id}
                  train={train}
                  commentCount={
                    train.comments.filter((comment) => !isCommentHidden(comment))
                      .length +
                    (state.routeComments[train.routeId] ?? []).filter(
                      (comment) => !isCommentHidden(comment),
                    ).length
                  }
                  isFavorite={state.favorites.includes(train.id)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-state__icon" aria-hidden="true">
                {emptyFavorites ? <Star size={25} /> : <Search size={25} />}
              </span>
              <h3>
                {emptyFavorites
                  ? "Nessun treno seguito"
                  : "Nessun treno trovato"}
              </h3>
              <p>
                {emptyFavorites
                  ? "Tocca la stella su un treno per ritrovarlo qui."
                  : normalizedQuery
                    ? "Prova con un altro numero di treno o una stazione diversa."
                    : "Nessun treno corrisponde a questo filtro al momento."}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={resetFilters}
                >
                  {normalizedQuery ? "Azzera ricerca e filtri" : "Mostra tutti i treni"}
                </button>
              )}
            </div>
          )}
        </section>

        <p className="home-tip">
          <Zap size={13} aria-hidden="true" />
          I quick report e gli upvote fanno crescere il tuo livello.
        </p>
      </main>
    </div>
  );
}
