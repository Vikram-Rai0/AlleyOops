/**
 * @typedef {Object} CardGridProps
 * @property {React.ReactNode} children
 * @property {string} [className]
 */

export default function CardGrid({ children, className = "" }) {
  return (
    <ul
      className={`grid gap-4 md:gap-6 ${className}`}
      style={{
        gridTemplateColumns:
          "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
      }}
    >
      {children}
    </ul>
  );
}
