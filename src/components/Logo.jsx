import { useTranslation } from "react-i18next";

export default function Logo({ light = false }) {
  const { t } = useTranslation();

  return (
    <a
      href="#/"
      className={`logo ${light ? "logo--light" : ""}`}
      aria-label={t("logo.ariaLabel")}
    >
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" focusable="false">
          <rect width="48" height="48" rx="14" fill="#f6c62e" />
          <rect x="12" y="8" width="24" height="25" rx="7" fill="#1b1602" />
          <rect x="17" y="14" width="14" height="7" rx="2.5" fill="#f6c62e" />
          <circle cx="18.5" cy="26" r="2.2" fill="#f6c62e" />
          <circle cx="29.5" cy="26" r="2.2" fill="#f6c62e" />
          <path
            d="M18 33l-4 6M30 33l4 6"
            stroke="#1b1602"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="logo__word" aria-hidden="true">
        <span className="logo__co">Co</span>
        <span className="logo__treno">Treno</span>
      </span>
    </a>
  );
}
