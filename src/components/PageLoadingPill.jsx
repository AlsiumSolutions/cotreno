import { useTranslation } from "react-i18next";
import BrandSpinner from "./BrandSpinner";

export default function PageLoadingPill({ label }) {
  const { t } = useTranslation();

  return (
    <div className="page-loading-pill" role="status" aria-live="polite">
      <BrandSpinner size="xs" />
      <span>{label ?? t("common.loading")}</span>
    </div>
  );
}
