import { ArrowLeft, TrainFront } from "lucide-react";
import { useTranslation } from "react-i18next";
import Logo from "./Logo";

export default function NotFoundView() {
  const { t } = useTranslation();

  return (
    <div className="page">
      <header className="page-head page-head--compact">
        <div className="page-head__top">
          <Logo light />
        </div>
        <span className="eyebrow eyebrow--light">{t("notFound.eyebrow")}</span>
        <h1>{t("notFound.title")}</h1>
        <p>{t("notFound.subtitle")}</p>
      </header>

      <main className="page-content">
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <TrainFront size={26} />
          </span>
          <h2>{t("notFound.heading")}</h2>
          <p>{t("notFound.body")}</p>
          <a className="btn btn--primary" href="#/">
            <ArrowLeft size={17} /> {t("train.backAria")}
          </a>
        </div>
      </main>
    </div>
  );
}
