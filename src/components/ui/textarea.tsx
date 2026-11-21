import * as React from 'react';
import { cn } from '@/src/lib/utils';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[84px] w-full rounded-xl border border-[#E5E4DF] bg-[#F8F8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#141519] placeholder:text-[#8E929E] transition-colors focus:bg-white focus:border-[#0B6B50] focus:outline-none focus:ring-2 focus:ring-[#0B6B50]/15 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
