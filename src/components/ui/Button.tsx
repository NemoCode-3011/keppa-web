import type { ButtonHTMLAttributes } from "react";

type Variant = "solid" | "outline" | "link";

const styles: Record<Variant, string> = {
  solid: "h-12 bg-ink text-paper rounded-btn font-semibold",
  outline: "h-12 border-[1.5px] border-ink text-ink rounded-btn font-semibold",
  link: "h-11 text-ink underline",
};

export function Button({
  variant = "solid",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`w-full px-4 text-base transition-transform active:scale-[0.98] disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}