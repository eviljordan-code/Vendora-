import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl font-display text-xs sm:text-sm font-semibold transition-all duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B50]/35 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-[#141519] text-white hover:bg-[#23252C] shadow-xs',
        emerald:
          'bg-[#0B6B50] text-white hover:bg-[#095741] shadow-xs',
        support:
          'bg-[#0066FF] text-white hover:bg-[#0052CC] shadow-xs focus-visible:ring-[#0066FF]/35',
        amber:
          'bg-[#F59E0B] text-[#141519] hover:bg-[#D97706] hover:text-white shadow-xs',
        destructive:
          'bg-rose-600 text-white hover:bg-rose-700 shadow-xs focus-visible:ring-rose-500/35',
        outline:
          'border border-[#E5E4DF] bg-white text-[#141519] hover:bg-[#F2F1ED] hover:border-[#D4D2CB]',
        secondary:
          'bg-[#EFEEE9] text-[#141519] hover:bg-[#E5E4DF]',
        ghost:
          'text-[#575B66] hover:bg-[#F2F1ED] hover:text-[#141519]',
        link:
          'text-[#0B6B50] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8.5 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        xl: 'h-12 rounded-xl px-7 text-sm font-semibold',
        icon: 'h-10 w-10 rounded-xl',
        'icon-sm': 'h-8.5 w-8.5 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
