// src/components/ui/Spinner.jsx  ← single file, no duplicate PageLoader
export default function Spinner({ size = 16, color = "currentColor" }) {
  return (
    <span className="inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="animate-spin" viewBox="0 0 24 24" fill="none" style={{ width: size, height: size }}>
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke={color} strokeWidth="4" />
        <path className="opacity-75" fill={color} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </span>
  );
}

// ✅ One canonical PageLoader — import from here, nowhere else
export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-gray-100 border-t-red-500 rounded-full animate-spin" />
    </div>
  );
}