import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { normalizeSearch } from "../lib/format";

export default function Combobox({
  label,
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
  placeholder = "",
  emptyLabel = "",
  resetOnSelect = false,
  clearOnOpen = false,
}) {
  const id = useId();
  const listId = `${id}-listbox`;
  const rootRef = useRef(null);
  const selected = options.find((option) => option.value === value) ?? null;
  const selectedLabel = selected?.label ?? "";
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [query, setQuery] = useState(resetOnSelect ? "" : selectedLabel);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!open) {
      setQuery(resetOnSelect || (clearOnOpen && cleared) ? "" : selectedLabel);
    }
  }, [clearOnOpen, cleared, open, resetOnSelect, selectedLabel]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const filteredOptions = useMemo(() => {
    const normalized = normalizeSearch(query).trim();
    if (
      !normalized ||
      (!resetOnSelect && !clearOnOpen && query === selectedLabel)
    ) {
      return options;
    }
    return options.filter((option) =>
      normalizeSearch(option.label).includes(normalized),
    );
  }, [options, query, selectedLabel]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document
      .getElementById(`${listId}-option-${activeIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, listId, open]);

  const selectOption = (option) => {
    onChange(option.value);
    if (clearOnOpen) setCleared(true);
    setQuery(resetOnSelect || clearOnOpen ? "" : option.label);
    setOpen(false);
    setActiveIndex(-1);
  };

  const openWithoutKeyboard = () => {
    if (clearOnOpen) setCleared(true);
    setQuery(resetOnSelect || clearOnOpen ? "" : selectedLabel);
    setActiveIndex(-1);
    setOpen(true);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(filteredOptions.length > 0 ? 0 : -1);
        return;
      }
      setActiveIndex((index) =>
        filteredOptions.length > 0
          ? (index + 1) % filteredOptions.length
          : -1,
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(
          filteredOptions.length > 0 ? filteredOptions.length - 1 : -1,
        );
        return;
      }
      setActiveIndex((index) =>
        filteredOptions.length > 0
          ? (index - 1 + filteredOptions.length) % filteredOptions.length
          : -1,
      );
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (open && activeIndex >= 0 && filteredOptions[activeIndex]) {
        selectOption(filteredOptions[activeIndex]);
      }
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setQuery(
        resetOnSelect || (clearOnOpen && cleared) ? "" : selectedLabel,
      );
      setActiveIndex(-1);
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className={`combobox-field ${className}`.trim()} ref={rootRef}>
      <label className="station-picker__label" htmlFor={id}>
        {label}
      </label>
      <div className="combobox">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          aria-label={ariaLabel || label}
          className="combobox__input"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck="false"
          onFocus={(event) => {
            setFocused(true);
            setOpen(true);
            if (clearOnOpen) setCleared(true);
            setQuery(resetOnSelect || clearOnOpen ? "" : selectedLabel);
            setActiveIndex(-1);
            event.currentTarget.select();
          }}
          onBlur={() => setFocused(false)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {open && (
          <ul
            className="combobox__list"
            id={listId}
            role="listbox"
            aria-label={ariaLabel || label}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => (
                <li
                  key={option.value}
                  id={`${listId}-option-${index}`}
                  role="option"
                  aria-selected={option.value === value}
                  className={`combobox__option ${
                    option.value === value ? "is-selected" : ""
                  } ${index === activeIndex ? "is-active" : ""}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectOption(option)}
                >
                  <span>{option.label}</span>
                  {option.value === value && (
                    <Check size={14} aria-hidden="true" />
                  )}
                </li>
              ))
            ) : (
              <li className="combobox__empty">
                {emptyLabel || placeholder}
              </li>
            )}
          </ul>
        )}
      </div>
      {!open && !focused && (
        <span
          className="combobox__mobile-trigger"
          aria-hidden="true"
          onClick={openWithoutKeyboard}
        />
      )}
    </div>
  );
}
