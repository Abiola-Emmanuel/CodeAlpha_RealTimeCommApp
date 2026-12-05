export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  type = "button",
  children,
  ...props
}) {
  const variants = {
    primary: "bg-primary text-white hover:bg-primary-ink",
    dark: "bg-ink text-white hover:bg-muted",
    outline: "border border-line bg-surface text-ink hover:bg-surface-2",
    ghost: "bg-transparent text-primary-ink hover:bg-primary-soft",
  };
  const sizes = {
    sm: "h-9 px-4 text-sm",
    md: "h-11 px-5 text-sm",
    lg: "h-14 px-7 text-base",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
