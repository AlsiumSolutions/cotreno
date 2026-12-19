import {
  Armchair,
  Ban,
  CircleCheck,
  Clock,
  MapPin,
  Users,
} from "lucide-react";

const ICONS = {
  users: Users,
  clock: Clock,
  ban: Ban,
  check: CircleCheck,
  seat: Armchair,
  map: MapPin,
};

export default function QuickReportIcon({ name, ...props }) {
  const Icon = ICONS[name] ?? CircleCheck;
  return <Icon aria-hidden="true" {...props} />;
}
