"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, children, loading, disabled, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={twMerge(
          clsx(
            "rounded-lg font-semibold transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2",
            size === "sm" && "h-9 px-4 text-xs",
            size === "md" && "h-12 px-6 text-sm",
            size === "lg" && "h-14 px-8 text-base",
            variant === "primary" && "bg-gradient-to-r from-primary to-success text-primary-foreground hover:shadow-[0_0_20px_rgba(0,255,136,0.5)]",
            variant === "secondary" && "bg-card border border-border text-foreground hover:bg-elevated",
            variant === "danger" && "bg-danger text-white hover:shadow-[0_0_20px_rgba(255,77,77,0.5)]",
            variant === "ghost" && "text-muted-foreground hover:text-foreground hover:bg-white/5",
          ),
          className
        )}
        {...props}
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            Loading...
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
