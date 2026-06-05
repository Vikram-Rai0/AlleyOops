import { forwardRef } from "react";

const base =
  "w-full px-4 py-3 border rounded-lg text-base sm:text-sm outline-none transition-all focus:border-red-500 focus:ring-2 focus:ring-red-500/10 disabled:bg-gray-50 disabled:text-gray-400";

export const Input = forwardRef(({ className = "", error, ...props }, ref) => (
  <input
    ref={ref}
    className={`${base} ${error ? "border-red-400 bg-red-50" : "border-gray-200"} ${className}`}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = forwardRef(
  ({ className = "", error, children, ...props }, ref) => (
    <select
      ref={ref}
      className={`${base} appearance-none bg-white text-base sm:text-sm ${error ? "border-red-400 bg-red-50" : "border-gray-200"} ${className}`}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";

export function FormGroup({
  label,
  required,
  error,
  children,
  className = "",
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
}
