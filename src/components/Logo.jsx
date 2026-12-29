import { useTranslation } from "react-i18next";
import LogoMark from "./LogoMark";

export default function Logo({ light = false }) {
  const { t } = useTranslation();

  return (
    <a
      href="#/"
      className={`logo ${light ? "logo--light" : ""}`}
      aria-label={t("logo.ariaLabel")}
    >
      <LogoMark />
      <span className="logo__word" aria-hidden="true">
        <span className="logo__co">Co</span>
        <span className="logo__treno">Treno</span>
      </span>
    </a>
  );
}
