import * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast rounded-2xl border border-[#E5E4DF] bg-white text-[#141519] shadow-lg px-4 py-3 text-xs font-medium',
          title: 'font-display font-bold text-[#141519] text-xs',
          description: 'text-[#575B66] text-xs',
          actionButton: 'bg-[#0B6B50] text-white rounded-lg px-2.5 py-1 text-xs font-semibold',
          cancelButton: 'bg-[#F2F1ED] text-[#575B66] rounded-lg px-2.5 py-1 text-xs font-medium',
          success: 'border-[#BFE3D5] bg-[#F4FBF8] text-[#095741]',
          error: 'border-rose-200 bg-rose-50 text-rose-900',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
