import { AnimatedButton } from "./animated-button";

export function SynoraButton({
  variant = "default",
  className = "",
  ...props
}) {
  const appearance = variant === "secondary" ? "secondary" : "primary";
  const surface =
    variant === "sidebar"
      ? "create-side"
      : variant === "secondary"
        ? "secondary"
        : "primary";
  return (
    <AnimatedButton
      type="button"
      variant={appearance}
      className={`${surface} ${className}`}
      {...props}
    />
  );
}
