"use client";

import {
  forwardRef,
  InputHTMLAttributes,
  ReactNode,
} from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ icon, ...props }, ref) => {
    return (
      <div className="relative w-full">

        {icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#00E5FF]">
            {icon}
          </div>
        )}

        <input
          ref={ref}
          {...props}
          className={`
            w-full
            h-12
            bg-[#1A1A1A]
            border border-gray-700
            rounded-lg
            text-white
            placeholder:text-[#A0A0A0]

            px-4
            ${icon ? "pl-12" : ""}

            focus:outline-none
            focus:border-[#00E5FF]
            focus:ring-1 focus:ring-[#00E5FF]

            transition-all duration-200
          `}
        />

      </div>
    );
  }
);

Input.displayName = "Input";
