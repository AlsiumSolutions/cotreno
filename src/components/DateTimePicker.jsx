import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  formatDateTimeLocal,
  formatDateTimePicker,
} from "../lib/format";

const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);

const pad = (value) => String(value).padStart(2, "0");

function parseLocalValue(value) {
  const match = String(value ?? "").match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/,
  );
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]) - 1,
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
}

function toLocalValue({ year, month, day, hour, minute }) {
  return `${year}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

function dayKey({ year, month, day }) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function localeFor(language) {
  return String(language ?? "").startsWith("en") ? "en-GB" : "it-IT";
}

export default function DateTimePicker({
  label,
  ariaLabel,
  value,
  onChange,
  onNow,
  className = "",
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const labelId = `${id}-label`;
  const pickerId = `${id}-picker`;
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState("down");
  const locale = localeFor(i18n.language);

  const nowParts = parseLocalValue(formatDateTimeLocal(Date.now()));
  const selected = parseLocalValue(value) ?? nowParts;
  const [viewMonth, setViewMonth] = useState({
    year: selected.year,
    month: selected.month,
  });

  const displayValue =
    formatDateTimePicker(value, i18n.language) || "—";
  const todayKey = nowParts ? dayKey(nowParts) : "";

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const weekdays = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      timeZone: "UTC",
    });
    return Array.from({ length: 7 }, (_, index) =>
      formatter
        .format(new Date(Date.UTC(2024, 0, 1 + index)))
        .replace(/^./, (character) => character.toUpperCase()),
    );
  }, [locale]);

  if (!selected) return null;

  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(viewMonth.year, viewMonth.month, 1, 12)))
    .replace(/^./, (character) => character.toUpperCase());

  const firstWeekday =
    (new Date(
      Date.UTC(viewMonth.year, viewMonth.month, 1, 12),
    ).getUTCDay() +
      6) %
    7;
  const daysInMonth = new Date(
    Date.UTC(viewMonth.year, viewMonth.month + 1, 0, 12),
  ).getUTCDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const dayLabelFormatter = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const updateParts = (patch) => {
    onChange(toLocalValue({ ...selected, ...patch }));
  };

  const changeMonth = (delta) => {
    setViewMonth((previous) => {
      const date = new Date(
        Date.UTC(previous.year, previous.month + delta, 1, 12),
      );
      return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth(),
      };
    });
  };

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom - 80;
      setPlacement(
        spaceBelow < 430 && spaceAbove > spaceBelow ? "up" : "down",
      );
    }
    setViewMonth({ year: selected.year, month: selected.month });
    setOpen(true);
  };

  const handleNow = () => {
    onNow();
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`datetime-field ${className}`.trim()}>
      <label id={labelId} className="station-picker__label" htmlFor={id}>
        {label}
      </label>
      <button
        id={id}
        type="button"
        className="datetime-trigger"
        onClick={handleToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? pickerId : undefined}
        aria-label={`${ariaLabel || label}: ${displayValue}`}
      >
        <CalendarDays size={16} aria-hidden="true" />
        <span className="datetime-trigger__value">{displayValue}</span>
        <ChevronDown
          size={15}
          className={open ? "is-open" : ""}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={`datetime-picker ${
            placement === "up" ? "datetime-picker--up" : ""
          }`}
          id={pickerId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={labelId}
        >
          <div className="datetime-picker__head">
            <button
              type="button"
              className="datetime-picker__nav"
              onClick={() => changeMonth(-1)}
              aria-label={t("home.departureTime.prevMonth")}
              title={t("home.departureTime.prevMonth")}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <strong className="datetime-picker__title">{monthTitle}</strong>
            <button
              type="button"
              className="datetime-picker__nav"
              onClick={() => changeMonth(1)}
              aria-label={t("home.departureTime.nextMonth")}
              title={t("home.departureTime.nextMonth")}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="datetime-picker__weekdays" aria-hidden="true">
            {weekdays.map((weekday) => (
              <span key={weekday} className="datetime-picker__weekday">
                {weekday}
              </span>
            ))}
          </div>

          <div className="datetime-picker__days">
            {cells.map((day, index) => {
              if (!day) {
                return (
                  <span
                    key={`empty-${index}`}
                    className="datetime-picker__day is-empty"
                    aria-hidden="true"
                  />
                );
              }
              const current = {
                year: viewMonth.year,
                month: viewMonth.month,
                day,
              };
              const key = dayKey(current);
              const isSelected =
                selected.year === current.year &&
                selected.month === current.month &&
                selected.day === current.day;
              const isToday = key === todayKey;
              const dateLabel = dayLabelFormatter.format(
                new Date(
                  Date.UTC(current.year, current.month, current.day, 12),
                ),
              );
              return (
                <button
                  key={key}
                  type="button"
                  className={`datetime-picker__day ${
                    isSelected ? "is-selected" : ""
                  } ${isToday ? "is-today" : ""}`}
                  onClick={() =>
                    updateParts({
                      year: current.year,
                      month: current.month,
                      day: current.day,
                    })
                  }
                  aria-label={dateLabel}
                  aria-pressed={isSelected}
                  aria-current={isToday ? "date" : undefined}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="datetime-picker__time">
            <label className="datetime-picker__time-field">
              <span className="datetime-picker__time-label">
                {t("home.departureTime.hour")}
              </span>
              <select
                className="datetime-picker__select"
                value={selected.hour}
                onChange={(event) =>
                  updateParts({ hour: Number(event.target.value) })
                }
              >
                {HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {pad(hour)}
                  </option>
                ))}
              </select>
            </label>
            <span className="datetime-picker__separator" aria-hidden="true">
              :
            </span>
            <label className="datetime-picker__time-field">
              <span className="datetime-picker__time-label">
                {t("home.departureTime.minute")}
              </span>
              <select
                className="datetime-picker__select"
                value={selected.minute}
                onChange={(event) =>
                  updateParts({ minute: Number(event.target.value) })
                }
              >
                {MINUTES.map((minute) => (
                  <option key={minute} value={minute}>
                    {pad(minute)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="datetime-picker__footer">
            <button
              type="button"
              className="datetime-picker__now"
              onClick={handleNow}
            >
              <Clock size={14} aria-hidden="true" />
              {t("home.departureTime.now")}
            </button>
            <span className="datetime-picker__hint">
              {t("home.departureTime.timezoneHint")}
            </span>
            <button
              type="button"
              className="datetime-picker__confirm"
              onClick={() => setOpen(false)}
            >
              {t("home.departureTime.done")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
