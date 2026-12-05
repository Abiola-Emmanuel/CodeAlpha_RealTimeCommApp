export default function IconButton({
  label,
  active = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink hover:bg-surface-2 ${
        active ? "border-primary-soft bg-primary-soft text-primary-ink" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
