import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-[2px] border border-input bg-[#f5f2ec] px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/80 transition-colors focus-visible:border-[#3e3327] focus-visible:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3e3327] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
