import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[2px] border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#13100c] text-[#e7e2db]",
        secondary: "border-[#c5bcb0] bg-[#ddd6cc] text-[#3e3327]",
        outline: "border-[#aba093] text-[#13100c] bg-[#f2efe9]",
        success: "border-[#2f523a]/30 bg-[#e4ece5] text-[#24422e]",
        warning: "border-[#8a5a19]/30 bg-[#f2eadc] text-[#6e4611]",
        destructive: "border-[#8e2a22]/30 bg-[#f3e4e2] text-[#7a211a]",
        info: "border-[#3e3327]/25 bg-[#e6dfd5] text-[#3e3327]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
