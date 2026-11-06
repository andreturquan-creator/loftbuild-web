'use client';

import { Toaster as SonnerToaster } from 'sonner';

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      closeButton
      duration={4_500}
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            'glass-panel-strong !rounded-xl !border-white/10 !bg-[#12151f]/95 !text-slate-100 !shadow-pop',
          title: '!text-[13px] !font-medium !text-white',
          description: '!text-[11px] !text-slate-400',
          actionButton: '!bg-primary !text-white !text-xs',
          cancelButton: '!bg-white/8 !text-slate-200 !text-xs',
          closeButton: '!bg-white/8 !border-white/10 !text-slate-300',
          success: '[&_[data-icon]]:!text-emerald-400',
          error: '[&_[data-icon]]:!text-rose-400',
          warning: '[&_[data-icon]]:!text-amber-400',
        },
      }}
    />
  );
}
