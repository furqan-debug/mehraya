import * as React from "react";
import { cn } from "@/lib/utils";

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-[2px] border border-input bg-[#f5f2ec] px-3 py-2 text-sm text-foreground transition-colors focus-visible:border-[#3e3327] focus-visible:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3e3327] disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Select.displayName = "Select";

export { Select };
