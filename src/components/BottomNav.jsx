import { Star, TrainFront, UserRound } from "lucide-react";

const ITEMS = [
  { id: "home", href: "#/", label: "Treni", icon: TrainFront },
  { id: "favorites", href: "#/seguiti", label: "Seguiti", icon: Star },
  { id: "profile", href: "#/profilo", label: "Profilo", icon: UserRound },
];

export default function BottomNav({ active }) {
  return (
    <nav className="bottom-nav" aria-label="Navigazione principale">
      {ITEMS.map(({ id, href, label, icon: Icon }) => {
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
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
}
