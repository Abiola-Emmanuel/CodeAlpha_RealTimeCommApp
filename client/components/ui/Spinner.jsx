export default function Spinner({ size = "md", className = "" }) {
  const sizes = { sm: "h-4 w-4", md: "h-5 w-5", lg: "h-8 w-8" };
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${sizes[size]} ${className}`}
      aria-label="Loading"
      role="status"
      aria-live="polite"
    />
  );
}
