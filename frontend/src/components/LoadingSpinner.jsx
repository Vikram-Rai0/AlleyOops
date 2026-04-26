export default function LoadingSpinner({ size = "md", className = "" }) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  const sizeClass = sizes[size] || sizes.md;

  return (
    <div
      className={`flex items-center justify-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <div
        className={`${sizeClass} animate-spin rounded-full border-2 border-slate-200 border-t-brand-500`}
      />
      <span className="sr-only">Loading...</span>
    </div>
  );
}