import type { ComponentPropsWithRef } from "react";

export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  variant?: "primary" | "secondary" | "small";
  /** Disabled-looking but still accepts the user's tap to present a guide. */
  off?: boolean;
}

export function Button({ variant = "secondary", className = "", off, disabled, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={`pp-button pp-button--${variant} ${off ? "pp-button--off" : ""} ${className}`} disabled={disabled} aria-disabled={off || disabled || undefined} {...rest} />;
}

export default Button;
