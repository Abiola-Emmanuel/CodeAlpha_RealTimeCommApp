export default function Input({
  label,
  error,
  id,
  className = "",
  "aria-describedby": describedBy,
  ...props
}) {
  const errorId = id ? `${id}-error` : undefined;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`h-12 w-full rounded-2xl border bg-surface px-4 text-ink outline-none placeholder:text-muted ${
          error ? "border-danger" : "border-line"
        } focus:border-primary-bright focus:ring-4 focus:ring-primary-soft ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : describedBy}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
