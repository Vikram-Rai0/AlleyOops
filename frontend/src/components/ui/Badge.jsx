// src/components/ui/Badge.jsx
const VARIANTS = {
  active:   "bg-green-100 text-green-700 border border-green-200",
  inactive: "bg-gray-100  text-gray-500  border border-gray-200",
  pending:  "bg-yellow-100 text-yellow-700 border border-yellow-200",
  booked:   "bg-blue-100  text-blue-700  border border-blue-200",
  confirmed: "bg-green-100 text-green-700 border border-green-200",
  completed: "bg-blue-100 text-blue-700 border border-blue-200",
  rejected: "bg-red-100 text-red-700 border border-red-200",
  auto_completed: "bg-amber-100 text-amber-800 border border-amber-200",
  blocked:  "bg-red-100   text-red-700   border border-red-200",
};

// ✅ Reads status prop, maps to color variant, falls back gracefully
export default function Badge({ status, children, className = "" }) {
  const style = VARIANTS[status] ?? "bg-gray-100 text-gray-500 border border-gray-200";
  const label = children ?? status;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${style} ${className}`}>
      {label}
    </span>
  );
}