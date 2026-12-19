import { Star, TrainFront, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";

const ITEMS = [
  { id: "home", href: "#/", labelKey: "nav.home", icon: TrainFront },
  { id: "favorites", href: "#/seguiti", labelKey: "nav.favorites", icon: Star },
  { id: "profile", href: "#/profilo", labelKey: "nav.profile", icon: UserRound },
];

export default function BottomNav({ active }) {
  const { t } = useTranslation();

  return (
    <nav className="bottom-nav" aria-label={t("nav.ariaLabel")}>
      {ITEMS.map(({ id, href, labelKey, icon: Icon }) => {
        const isActive = active === id;
        return (
          <a
            key={id}
            href={href}
            className={`nav-item ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="nav-item__icon">
              <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
            </span>
            <span>{t(labelKey)}</span>
          </a>
        );
      })}
    </nav>
  );
}
