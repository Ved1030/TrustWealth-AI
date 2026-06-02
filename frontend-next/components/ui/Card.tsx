"use client";

import { memo } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface CardProps extends HTMLMotionProps<"div"> {
  hover?: boolean;
  glow?: boolean;
  glass?: boolean;
  fill?: boolean;
}

export const Card = memo(function Card({
  className,
  children,
  hover = true,
  glow = false,
  glass = true,
  fill = false,
  ...props
}: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      whileHover={hover ? { y: -2, transition: { duration: 0.15 } } : undefined}
      className={twMerge(
        clsx(
          "relative w-full rounded-2xl border border-border transition-all duration-200",
          glass && "glass",
          hover && "hover:border-border/80 hover:shadow-[0_0_30px_rgba(0,229,255,0.03)] cursor-pointer",
          glow && "shadow-[0_0_30px_rgba(0,229,255,0.05)]",
          fill && "card-fill",
        ),
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
});

export const CardHeader = memo(function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={twMerge(
        "flex items-center justify-between px-6 pt-6 pb-3",
        className
      )}
      {...props}
    />
  );
});

export const CardTitle = memo(function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={twMerge(
        "text-base font-bold text-foreground tracking-tight",
        className
      )}
      {...props}
    />
  );
});

export const CardDescription = memo(function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={twMerge(
        "text-sm text-muted-foreground leading-relaxed",
        className
      )}
      {...props}
    />
  );
});

export const CardContent = memo(function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={twMerge("px-6 py-4", className)}
      {...props}
    />
  );
});

export const CardFooter = memo(function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={twMerge(
        "flex items-center justify-between px-6 pb-6 pt-3 border-t border-border/50",
        className
      )}
      {...props}
    />
  );
});
