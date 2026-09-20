/** Lightweight section wrapper — scroll/stagger motion removed for performance. */
export default function FadeUp({ children, className = "", delay: _delay = 0 }) {
  return <div className={className}>{children}</div>;
}
