/**
 * Accessible label + input/select/textarea with inline error.
 */
export default function FormField({
    label,
    name,
    error,
    as = "input",
    className = "",
    children,
    ...props
}) {
    const fieldId = name || label || "field";
    const errorId = `${fieldId}-error`;

    const baseClass =
        "w-full px-3 py-2 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 transition " +
        (error
            ? "border-red-400 focus:ring-red-300"
            : "border-slate-300 focus:ring-brand-400") +
        (props.disabled ? " opacity-50 cursor-not-allowed" : "");

    const commonProps = {
        id: fieldId,
        name,
        className: baseClass,
        "aria-invalid": !!error,
        "aria-describedby": error ? errorId : undefined,
        ...props,
    };

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            {label && (
                <label
                    htmlFor={fieldId}
                    className="text-xs font-semibold text-slate-600 uppercase tracking-wide"
                >
                    {label}
                </label>
            )}

            {as === "select" ? (
                <select {...commonProps}>{children}</select>
            ) : as === "textarea" ? (
                <textarea {...commonProps} className={`${baseClass} resize-none`} />
            ) : (
                <input {...commonProps} />
            )}

            {error && (
                <p id={errorId} role="alert" className="text-xs text-red-500 mt-0.5">
                    {error}
                </p>
            )}
        </div>
    );
}