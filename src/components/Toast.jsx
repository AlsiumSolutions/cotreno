import { Check, CircleAlert, Info } from "lucide-react";

const ICONS = {
  success: Check,
  info: Info,
  warning: CircleAlert,
};

export default function Toast({ toast, withNav = false }) {
  if (!toast) return null;
  const Icon = ICONS[toast.tone] ?? Info;

  return (
    <div
      className={`toast toast--${toast.tone ?? "info"} ${withNav ? "toast--nav" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="toast__icon" aria-hidden="true">
        <Icon size={16} strokeWidth={2.4} />
      </span>
      <span>{toast.message}</span>
    </div>
  );
}
