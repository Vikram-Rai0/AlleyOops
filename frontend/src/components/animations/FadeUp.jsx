/** Lightweight section wrapper — scroll/stagger motion removed for performance. */
export default function FadeUp({ children, className = "" }) {
  return <div className={className}>{children}</div>;
}
