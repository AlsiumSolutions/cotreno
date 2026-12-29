import { useTranslation } from "react-i18next";
import BrandSpinner from "./BrandSpinner";

export default function PageLoadingOverlay({ label }) {
  const { t } = useTranslation();

  return (
    <div className="page-loading-overlay" role="status" aria-live="polite">
      <BrandSpinner size="xl" />
      <span>{label ?? t("common.loading")}</span>
    </div>
  );
}
