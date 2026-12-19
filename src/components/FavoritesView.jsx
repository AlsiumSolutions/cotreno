import { Star, Zap } from "lucide-react";
import { sortTrainsForBoard } from "../lib/thread";
import { isCommentHidden } from "../lib/spam";
import Logo from "./Logo";
import TrainCard from "./TrainCard";

export default function FavoritesView({ state, onToggleFavorite }) {
  const favoriteTrains = sortTrainsForBoard(
    state.favorites
      .map((id) => state.trains.find((train) => train.id === id))
      .filter(Boolean),
  );

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__top">
          <Logo light />
          <span className="header-chip">
            <Star size={12} aria-hidden="true" />
            {favoriteTrains.length} seguiti
          </span>
        </div>
        <span className="eyebrow eyebrow--light">
          <Star size={13} aria-hidden="true" />
          La tua rete
        </span>
        <h1>Treni seguiti</h1>
        <p>I thread che vuoi tenere d'occhio, senza rifare la ricerca.</p>
      </header>

      <main className="page-content">
        {favoriteTrains.length > 0 ? (
          <>
            <div className="list-caption">
              <span>{favoriteTrains.length === 1 ? "1 treno seguito" : `${favoriteTrains.length} treni seguiti`}</span>
              <span>Aggiornati dalla community</span>
            </div>
            <div className="train-list">
              {favoriteTrains.map((train) => (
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
                  isFavorite
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state empty-state--page">
            <span className="empty-state__icon" aria-hidden="true">
              <Star size={26} />
            </span>
            <h2>Qui è tutto vuoto</h2>
            <p>
              Tocca la stella su un treno per seguirlo e ritrovare qui il suo
              thread.
            </p>
            <a className="btn btn--primary" href="#/">
              Esplora i treni
            </a>
          </div>
        )}

        <p className="home-tip">
          <Zap size={13} aria-hidden="true" />
          Segui i tuoi treni e tieni d'occhio i loro aggiornamenti.
        </p>
      </main>
    </div>
  );
}
