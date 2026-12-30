import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronFirst,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  History,
  MessageCircle,
  RefreshCw,
  Search,
  Star,
  TrainFront,
  X,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { FL5_STATIONS, RAIL_LINES } from "../lib/fl5";
import {
  avatarColor,
  formatFullDate,
  initials,
  normalizeSearch,
  timeAgo,
} from "../lib/format";
import { getAllComments } from "../lib/profile";
import { isCommentHidden } from "../lib/spam";
import {
  sortTrainsForBoard,
  stopNamesAfterDeparture,
  trainWithDestination,
  trainMatchesSearch,
} from "../lib/thread";
import Combobox from "./Combobox";
import DateTimePicker from "./DateTimePicker";
import Logo from "./Logo";
import DataCredit from "./DataCredit";
import PageLoadingOverlay from "./PageLoadingOverlay";
import TrainCard from "./TrainCard";

const FILTERS = [
  { id: "all", labelKey: "filters.all", match: () => true },
  {
    id: "delayed",
    labelKey: "filters.delayed",
    match: (train) => train.delayMin > 0,
  },
  {
    id: "cancelled",
    labelKey: "filters.cancelled",
    match: (train) => train.status === "soppresso",
  },
  {
    id: "favorites",
    labelKey: "filters.favorites",
    match: (train, favorites) => favorites.includes(train.id),
  },
];

export default function HomeView({
  state,
  levelInfo,
  onToggleFavorite,
  stationId,
  onStationChange,
  boardStatus,
  boardError,
  boardUpdatedAt,
  onRefreshBoard,
  departureValue,
  onDepartureChange,
  onNow,
  pageNumber,
  pageJumpLoading,
  canNext,
  canPrevious,
  onNextPage,
  onPreviousPage,
  onSelectPage,
  onShowPrevious,
  previousLoading,
  previousBatchSize,
  canShowPrevious,
  routeWaiting,
}) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState("");
  const [filterId, setFilterId] = useState("all");
  const [arrivalFilter, setArrivalFilter] = useState("all");
  const [pageSpinnerFloor, setPageSpinnerFloor] = useState(false);
  const [manualRefreshFloor, setManualRefreshFloor] = useState(false);
  const [touchPointer, setTouchPointer] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches,
  );
  const previousPageNumberRef = useRef(pageNumber);
  const manualRefreshTimerRef = useRef(null);

  useEffect(() => {
    setQuery("");
    setFilterId("all");
    setArrivalFilter("all");
  }, [stationId]);

  useEffect(() => {
    if (previousPageNumberRef.current === pageNumber) return undefined;
    previousPageNumberRef.current = pageNumber;
    setPageSpinnerFloor(true);
    const timer = window.setTimeout(() => setPageSpinnerFloor(false), 320);
    return () => window.clearTimeout(timer);
  }, [pageNumber]);

  useEffect(
    () => () => window.clearTimeout(manualRefreshTimerRef.current),
    [],
  );

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const updatePointer = () => setTouchPointer(media.matches);
    media.addEventListener?.("change", updatePointer);
    return () => media.removeEventListener?.("change", updatePointer);
  }, []);

  const handleManualRefresh = () => {
    window.clearTimeout(manualRefreshTimerRef.current);
    setManualRefreshFloor(true);
    onRefreshBoard();
    manualRefreshTimerRef.current = window.setTimeout(() => {
      setManualRefreshFloor(false);
      manualRefreshTimerRef.current = null;
    }, 320);
  };

  const arrivalOptions = useMemo(
    () => {
      const departureName =
        FL5_STATIONS.find((station) => station.queryId === stationId)?.name ??
        null;
      const names = new Set();
      for (const station of FL5_STATIONS) {
        if (station.name !== departureName) names.add(station.name);
      }
      for (const train of state.trains) {
        if (train.to && train.to !== departureName) names.add(train.to);
        for (const name of stopNamesAfterDeparture(train)) {
          if (name !== departureName) names.add(name);
        }
      }
      return [...names].sort((a, b) => a.localeCompare(b, i18n.language));
    },
    [i18n.language, state.trains, stationId],
  );
  const activeArrivalFilter =
    arrivalFilter !== "all" && arrivalOptions.includes(arrivalFilter)
      ? arrivalFilter
      : "all";
  const stationOptions = useMemo(
    () =>
      FL5_STATIONS.map((station) => ({
        value: station.queryId,
        label: station.name,
      })),
    [],
  );
  const arrivalSelectOptions = useMemo(
    () => [
      { value: "all", label: t("home.station.anyArrival") },
      ...arrivalOptions.map((destination) => ({
        value: destination,
        label: destination,
      })),
    ],
    [arrivalOptions, t],
  );

  useEffect(() => {
    if (boardStatus !== "ready") return;
    if (arrivalFilter !== "all" && !arrivalOptions.includes(arrivalFilter)) {
      setArrivalFilter("all");
    }
  }, [arrivalFilter, arrivalOptions, boardStatus]);

  const activeCount = state.trains.filter(
    (train) => train.status !== "soppresso" && train.status !== "arrivato",
  ).length;
  const delayedCount = state.trains.filter((train) => train.delayMin > 0).length;
  const reportCount = getAllComments(state).length;
  const routeThreads = RAIL_LINES.map((line) => ({
    line,
    commentCount: (state.routeComments[line.id] ?? []).filter(
      (comment) => !isCommentHidden(comment),
    ).length,
  }));

  const filteredTrains = useMemo(() => {
    const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0];
    return sortTrainsForBoard(state.trains)
      .filter((train) => filter.match(train, state.favorites))
      .filter(
        (train) =>
          activeArrivalFilter === "all" ||
          train.to === activeArrivalFilter ||
          stopNamesAfterDeparture(train).includes(activeArrivalFilter),
      )
      .filter((train) => trainMatchesSearch(train, query));
  }, [
    activeArrivalFilter,
    filterId,
    query,
    state.favorites,
    state.trains,
  ]);
  const displayedTrains = useMemo(
    () =>
      filteredTrains.map((train) =>
        activeArrivalFilter === "all"
          ? train
          : trainWithDestination(train, activeArrivalFilter),
      ),
    [activeArrivalFilter, filteredTrains],
  );

  const hasFilters =
    filterId !== "all" ||
    activeArrivalFilter !== "all" ||
    query.trim().length > 0;
  const resetFilters = () => {
    setQuery("");
    setFilterId("all");
    setArrivalFilter("all");
  };

  const emptyFavorites =
    !query.trim() && filterId === "favorites" && state.favorites.length === 0;
  const normalizedQuery = normalizeSearch(query).trim();
  const profile = state.profile;
  const isInitialLoading =
    state.trains.length === 0 &&
    !boardError &&
    (boardStatus === "loading" || boardStatus === "refreshing");
  const showPageSpinner = pageJumpLoading || pageSpinnerFloor;
  const showFullPageLoading =
    !routeWaiting &&
    (isInitialLoading ||
      previousLoading ||
      manualRefreshFloor ||
      showPageSpinner);
  const showLoadError = Boolean(boardError) && state.trains.length === 0;
  const showStaleWarning = Boolean(boardError) && state.trains.length > 0;
  const lastUpdatedLabel = boardUpdatedAt
    ? t("home.live.updated", {
        time: timeAgo(boardUpdatedAt, i18n.language),
      })
    : null;
  const liveStatusLabel =
    boardStatus === "refreshing"
      ? t("home.live.refreshing")
      : boardError && !lastUpdatedLabel
        ? t("home.live.errorShort")
        : lastUpdatedLabel ?? t("home.live.loading");
  const boardErrorText =
    boardError === "trip-details-unavailable"
      ? t("home.live.detailsUnavailable")
      : t("home.live.error");
  const emptyTitle = emptyFavorites
    ? t("home.empty.noFavoritesTitle")
    : hasFilters
      ? t("home.empty.noResultsTitle")
      : t("home.empty.noTrainsTitle");
  const emptyBody = emptyFavorites
    ? t("home.empty.noFavoritesBody")
    : normalizedQuery
      ? t("home.empty.searchBody")
      : hasFilters
        ? t("home.empty.filterBody")
        : t("home.empty.noTrainsBody");
  const EmptyIcon = emptyFavorites
    ? Star
    : hasFilters
      ? Search
      : TrainFront;
  const paginationPages = new Set();
  const addPage = (page) => {
    if (page >= 1) paginationPages.add(page);
  };
  addPage(pageNumber - 5);
  addPage(pageNumber - 1);
  addPage(pageNumber);
  if (canNext) {
    addPage(pageNumber + 1);
    addPage(pageNumber + 5);
  }
  const paginationItems = [...paginationPages].sort((a, b) => a - b);

  return (
    <div className="home">
      {showFullPageLoading && (
        <PageLoadingOverlay label={t("home.live.loading")} />
      )}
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
            aria-label={t("home.profileAria", {
              name: profile.name,
              level: levelInfo.level,
            })}
          >
            <span
              className="avatar hero-user__avatar"
              style={{ backgroundColor: avatarColor(profile.name) }}
              aria-hidden="true"
            >
              {initials(profile.name)}
            </span>
            <span className="hero-user__level">
              {t("common.levelShort", { level: levelInfo.level })}
            </span>
          </a>
        </div>

        <div className="home-hero__copy">
          <span className="eyebrow eyebrow--light">
            <span className="live-dot" aria-hidden="true" />
            {t("home.eyebrow")}
          </span>
          <h1>
            <span className="hero-line hero-line--plain">
              {t("home.heroLine1")}
            </span>
            <br />
            <span className="hero-line hero-line--accent">
              {t("home.heroLine2")}
            </span>
          </h1>
          <p>{t("home.subtitle")}</p>
        </div>
      </header>

      <main className="home-main">
        <div className="search-bar">
          <Search size={19} aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("home.search.placeholder")}
            aria-label={t("home.search.aria")}
            autoComplete="off"
            spellCheck="false"
            enterKeyHint="search"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery("")}
              aria-label={t("home.search.clearAria")}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="board-controls">
          <Combobox
            className="station-picker"
            label={t("home.station.departure")}
            ariaLabel={t("home.station.departureAria")}
            value={stationId}
            options={stationOptions}
            onChange={onStationChange}
            emptyLabel={t("common.noResults")}
            placeholder={t("home.station.typeToFilter")}
            clearOnOpen={touchPointer}
          />
          <Combobox
            className="station-picker"
            label={t("home.station.arrival")}
            ariaLabel={t("home.station.arrivalAria")}
            value={activeArrivalFilter}
            options={arrivalSelectOptions}
            onChange={setArrivalFilter}
            emptyLabel={t("common.noResults")}
            placeholder={t("home.station.typeToFilter")}
            clearOnOpen={touchPointer}
          />
          <DateTimePicker
            className="departure-time"
            label={t("home.departureTime.label")}
            ariaLabel={t("home.departureTime.aria")}
            value={departureValue}
            onChange={onDepartureChange}
            onNow={onNow}
          />
          <div className="board-controls__actions">
            <button
              type="button"
              className="refresh-button"
              onClick={handleManualRefresh}
              disabled={boardStatus === "loading" || boardStatus === "refreshing"}
            >
              <RefreshCw
                size={15}
                className="refresh-icon"
                aria-hidden="true"
              />
              {t("home.live.refresh")}
            </button>
          </div>
        </div>
        <div
          className="board-status"
          role="status"
          aria-live="polite"
          title={
            boardUpdatedAt
              ? formatFullDate(boardUpdatedAt, i18n.language)
              : undefined
          }
        >
          <span className="live-dot live-dot--small" aria-hidden="true" />
          <span>{liveStatusLabel}</span>
        </div>

        <section className="stats-card" aria-label={t("home.statsAria")}>
          <div className="stat">
            <span className="stat__icon stat__icon--green" aria-hidden="true">
              <TrainFront size={16} />
            </span>
            <div>
              <strong>{activeCount}</strong>
              <span>{t("home.stats.departing")}</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon stat__icon--orange" aria-hidden="true">
              <CircleAlert size={16} />
            </span>
            <div>
              <strong>{delayedCount}</strong>
              <span>{t("home.stats.delayed")}</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon stat__icon--blue" aria-hidden="true">
              <MessageCircle size={16} />
            </span>
            <div>
              <strong>{reportCount}</strong>
              <span>{t("home.stats.comments")}</span>
            </div>
          </div>
        </section>

        <section
          className="route-threads"
          aria-labelledby="route-threads-title"
        >
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                {t("home.routeThreads.kicker")}
              </span>
              <h2 id="route-threads-title">
                {t("home.routeThreads.title")}
              </h2>
            </div>
          </div>
          <div className="route-thread-list">
            {routeThreads.map(({ line, commentCount }) => (
              <a
                key={line.id}
                className="route-thread-card"
                href={`#/tratta/${line.id}`}
                aria-label={t("home.routeThreads.open", {
                  route: line.label,
                })}
              >
                <span
                  className={`type-badge type-badge--${line.category.toLowerCase()}`}
                >
                  {line.category}
                </span>
                <span className="route-thread-card__body">
                  <strong>{line.label}</strong>
                  <small>
                    {line.from} → {line.to}
                  </small>
                </span>
                <span className="route-thread-card__meta">
                  <MessageCircle size={14} aria-hidden="true" />
                  {t("home.routeThreads.comments", {
                    count: commentCount,
                  })}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        <section
          className="trains-section"
          aria-labelledby="trains-title"
          aria-busy={
            isInitialLoading ||
            boardStatus === "refreshing" ||
            previousLoading ||
            showPageSpinner
          }
        >
          <div className="section-heading">
            <div>
              <span className="section-kicker">{t("home.kicker")}</span>
              <h2 id="trains-title">{t("home.title")}</h2>
            </div>
            <span
              className="section-count"
              aria-label={t("home.trainsAria", {
                count: displayedTrains.length,
              })}
            >
              {displayedTrains.length}
            </span>
          </div>

          <div
            className="filter-row"
            role="group"
            aria-label={t("home.filtersAria")}
          >
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`filter-chip ${filterId === filter.id ? "is-active" : ""}`}
                onClick={() => setFilterId(filter.id)}
                aria-pressed={filterId === filter.id}
              >
                {t(filter.labelKey)}
              </button>
            ))}
          </div>

          {canShowPrevious && (
            <button
              type="button"
              className="show-previous-button"
              onClick={onShowPrevious}
              disabled={previousLoading}
              aria-busy={previousLoading}
            >
              <History size={15} aria-hidden="true" />
              {t("home.previous.show", { count: previousBatchSize })}
            </button>
          )}

          {showStaleWarning && (
            <div className="live-warning" role="status">
              <CircleAlert size={14} aria-hidden="true" />
              <span>{t("home.live.stale")}</span>
              <button
                type="button"
                className="live-warning__retry"
                onClick={onRefreshBoard}
              >
                {t("home.live.retry")}
              </button>
            </div>
          )}

          {isInitialLoading ? null : showLoadError ? (
            <div
              className="empty-state live-state live-state--error"
              role="alert"
            >
              <span className="empty-state__icon" aria-hidden="true">
                <CircleAlert size={25} />
              </span>
              <h3>{t("home.live.errorTitle")}</h3>
              <p>{boardErrorText}</p>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={onRefreshBoard}
              >
                {t("home.live.retry")}
              </button>
            </div>
          ) : displayedTrains.length > 0 ? (
            <div className="train-list">
              {displayedTrains.map((train) => (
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
                <EmptyIcon size={25} />
              </span>
              <h3>{emptyTitle}</h3>
              <p>{emptyBody}</p>
              {hasFilters && (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={resetFilters}
                >
                  {normalizedQuery
                    ? t("home.empty.resetSearch")
                    : t("home.empty.showAll")}
                </button>
              )}
            </div>
          )}

          {(pageNumber > 1 || canNext) && (
            <div
              className="board-pagination"
              role="group"
              aria-label={t("home.pagination.aria")}
              aria-busy={showPageSpinner}
            >
              <button
                type="button"
                className="board-pagination__btn"
                onClick={() => onSelectPage(0)}
                disabled={showPageSpinner}
                aria-label={t("home.pagination.first")}
                title={t("home.pagination.first")}
              >
                <ChevronFirst size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="board-pagination__btn"
                onClick={onPreviousPage}
                disabled={showPageSpinner || !canPrevious}
                aria-label={t("home.pagination.prev")}
                title={t("home.pagination.prev")}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <div className="board-pagination__pages">
                {paginationItems.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`board-pagination__page ${
                      item === pageNumber ? "is-active" : ""
                    }`}
                    onClick={() => onSelectPage(item - 1)}
                    disabled={showPageSpinner}
                    aria-current={item === pageNumber ? "page" : undefined}
                    aria-label={t("home.pagination.page", { page: item })}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="board-pagination__btn"
                onClick={onNextPage}
                disabled={showPageSpinner || !canNext}
                aria-label={t("home.pagination.next")}
                title={t("home.pagination.next")}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        <p className="home-tip">
          <Zap size={13} aria-hidden="true" />
          {t("home.tip")}
        </p>
        <DataCredit />
      </main>
    </div>
  );
}
