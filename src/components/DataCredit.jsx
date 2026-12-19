import { useTranslation } from "react-i18next";

export default function DataCredit() {
  const { t } = useTranslation();

  return (
    <footer className="data-credit">
      <p>
        {t("attribution.data")}{" "}
        <a
          href="https://transitous.org/sources/"
          target="_blank"
          rel="noreferrer"
        >
          Transitous
        </a>
        {" · "}
        <a href="https://busone.app" target="_blank" rel="noreferrer">
          BusOne
        </a>
        {" / "}
        <a
          href="https://www.trenitalia.com"
          target="_blank"
          rel="noreferrer"
        >
          Trenitalia
        </a>
        {" · "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap
        </a>
      </p>
      <p>
        {t("attribution.note")}{" "}
        <a
          href="https://github.com/AlsiumSolutions/cotreno"
          target="_blank"
          rel="noreferrer"
        >
          {t("attribution.contact")}
        </a>
      </p>
    </footer>
  );
}
