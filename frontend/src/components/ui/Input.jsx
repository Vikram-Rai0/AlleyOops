import { forwardRef } from "react";

const base =
  "w-full px-4 py-3 border rounded-lg text-base sm:text-sm outline-none transition-all focus:ring-2 disabled:bg-gray-50 disabled:text-gray-400";

// valid = green, invalid = red, untouched = gray
function borderCls(error, valid) {
  if (valid)  return "border-green-500 focus:border-green-500 focus:ring-green-500/10";
  if (error)  return "border-red-400 bg-red-50 focus:border-red-600 focus:ring-red-600/10";
  return "border-gray-200 focus:border-red-600 focus:ring-red-600/10";
}

export const Input = forwardRef(({ className = "", error, valid, ...props }, ref) => (
  <input
    ref={ref}
    className={`${base} ${borderCls(error, valid)} ${className}`}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = forwardRef(({ className = "", error, valid, children, ...props }, ref) => (
  <select
    ref={ref}
    className={`${base} appearance-none bg-white ${borderCls(error, valid)} ${className}`}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export function FormGroup({ label, required, error, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="text-red-500 text-xs animate-pulse">{error}</p>
      )}
    </div>
  );
}

// Standalone blinking error — use this wherever FormGroup isn't wrapping the field
export function FieldError({ message }) {
  if (!message) return null;
  return <p className="text-red-600 text-xs mt-1 animate-pulse">{message}</p>;
}