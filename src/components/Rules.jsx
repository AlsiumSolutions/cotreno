import {
  Gauge,
  Radio,
  Route,
  ShieldAlert,
  TrainFront,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";

export const RULES = [
  {
    icon: TrainFront,
    titleKey: "rules.conductorTop.title",
    textKey: "rules.conductorTop.text",
  },
  {
    icon: Gauge,
    titleKey: "rules.scoreAndLevel.title",
    textKey: "rules.scoreAndLevel.text",
  },
  {
    icon: Route,
    titleKey: "rules.trainOrRoute.title",
    textKey: "rules.trainOrRoute.text",
  },
  {
    icon: Radio,
    titleKey: "rules.quickReportsSeparate.title",
    textKey: "rules.quickReportsSeparate.text",
  },
  {
    icon: Zap,
    titleKey: "rules.xpLevelsComments.title",
    textKey: "rules.xpLevelsComments.text",
  },
  {
    icon: ShieldAlert,
    titleKey: "rules.moderation.title",
    textKey: "rules.moderation.text",
  },
];

export function RulesList({ compact = false }) {
  const { t } = useTranslation();

  return (
    <ul className={`rules-list ${compact ? "rules-list--compact" : ""}`}>
      {RULES.map(({ icon: Icon, titleKey, textKey }) => (
        <li className="rule" key={titleKey}>
          <span className="rule__icon" aria-hidden="true">
            <Icon size={18} strokeWidth={2} />
          </span>
          <div>
            <strong>{t(titleKey)}</strong>
            <p>{t(textKey)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
