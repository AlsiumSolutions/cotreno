import LogoMark from "./LogoMark";

export default function BrandSpinner({ size = "md" }) {
  return (
    <span
      className={`brand-spinner brand-spinner--${size}`}
      aria-hidden="true"
    >
      <span className="brand-spinner__ring" />
      <LogoMark />
    </span>
  );
}
