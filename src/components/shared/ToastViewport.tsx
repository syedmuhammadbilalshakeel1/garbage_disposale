import React from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[999] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.kind === 'error' ? AlertCircle : toast.kind === 'info' ? Info : CheckCircle2;
        const accent =
          toast.kind === 'error'
            ? 'text-[#B91C1C]'
            : toast.kind === 'info'
              ? 'text-[#0369A1]'
              : 'text-[#0F6A43]';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-[#DDE4DF] bg-white px-4 py-3 text-sm text-[#122019] shadow-lg"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.title}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#4E6056] hover:bg-[#F1F5F2] hover:text-[#122019]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
