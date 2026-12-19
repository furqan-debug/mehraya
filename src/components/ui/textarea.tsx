import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[88px] w-full rounded-[2px] border border-input bg-[#f5f2ec] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 transition-colors focus-visible:border-[#3e3327] focus-visible:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#3e3327] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
