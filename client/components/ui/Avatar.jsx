export default function Avatar({ name = "", size = "md", className = "" }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-xl",
    xl: "h-24 w-24 text-3xl",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-tile-figure font-extrabold text-ink ${sizes[size]} ${className}`}
      aria-label={name ? `${name} avatar` : "Avatar"}
    >
      {initials || "VO"}
    </span>
  );
}
