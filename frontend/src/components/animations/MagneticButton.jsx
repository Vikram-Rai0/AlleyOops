export default function MagneticButton({ children, className = "" }) {
  return (
    <span className={["inline-flex transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]", className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}
