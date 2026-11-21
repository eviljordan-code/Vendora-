import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap shrink-0 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#141519] text-white',
        emerald: 'border-[#BFE3D5] bg-[#EBF7F2] text-[#095741]',
        amber: 'border-amber-200 bg-amber-50 text-amber-900',
        destructive: 'border-rose-200 bg-rose-50 text-rose-800',
        secondary: 'border-[#E5E4DF] bg-[#F2F1ED] text-[#575B66]',
        outline: 'border-[#E5E4DF] bg-white text-[#141519]',
        support: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#0066FF]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
