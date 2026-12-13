import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { Icon, type IconName } from "./icon";

type Variant = "primary" | "secondary" | "light" | "outline";

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: Variant };
type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & { variant?: Variant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button className={`button button--${variant} ${className}`} type={type} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ButtonLinkProps) {
  return <Link className={`button button--${variant} ${className}`} {...props} />;
}

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "aria-label" | "children"> & {
  icon: IconName;
  label: string;
  variant?: "light" | "glass";
};

export function IconButton({ icon, label, variant = "light", className = "", ...props }: IconButtonProps) {
  return (
    <button className={`icon-button icon-button--${variant} ${className}`} type="button" aria-label={label} {...props}>
      <Icon name={icon} />
    </button>
  );
}
