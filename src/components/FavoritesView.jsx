import { Star, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { sortTrainsForBoard } from "../lib/thread";
import { isCommentHidden } from "../lib/spam";
import Logo from "./Logo";
import TrainCard from "./TrainCard";

export default function FavoritesView({ state, onToggleFavorite }) {
  const { t } = useTranslation();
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
            {t("favorites.chip", { count: favoriteTrains.length })}
          </span>
        </div>
        <span className="eyebrow eyebrow--light">
          <Star size={13} aria-hidden="true" />
          {t("favorites.eyebrow")}
        </span>
        <h1>{t("favorites.title")}</h1>
        <p>{t("favorites.subtitle")}</p>
      </header>

      <main className="page-content">
        {favoriteTrains.length > 0 ? (
          <>
            <div className="list-caption">
              <span>
                {t("favorites.count", { count: favoriteTrains.length })}
              </span>
              <span>{t("favorites.updated")}</span>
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
            <h2>{t("favorites.emptyTitle")}</h2>
            <p>{t("favorites.emptyBody")}</p>
            <a className="btn btn--primary" href="#/">
              {t("favorites.browse")}
            </a>
          </div>
        )}

        <p className="home-tip">
          <Zap size={13} aria-hidden="true" />
          {t("favorites.tip")}
        </p>
      </main>
    </div>
  );
}
