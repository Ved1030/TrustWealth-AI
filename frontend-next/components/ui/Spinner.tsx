"use client";

type SpinnerSize = "sm" | "md" | "lg";

interface SpinnerProps {
  size?: SpinnerSize;
}

export const Spinner = ({ size = "md" }: SpinnerProps) => {

  const sizeClasses: Record<SpinnerSize, string> = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-10 h-10",
  };

  return (
    <div
      className={[
        "animate-spin",
        "rounded-full",
        "border-2",
        "border-[#00E5FF]",
        "border-t-transparent",
        sizeClasses[size],
      ].join(" ")}
    />
  );
};
