import React from 'react';
import { useStore } from '../store/useStore';

export default function Toast() {
  const { toasts, removeToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        let icon = 'fa-info-circle text-blue-400';
        let border = 'border-blue-500/30';
        let bg = 'bg-slate-900/90';

        if (toast.type === 'success') {
          icon = 'fa-circle-check text-emerald-400';
          border = 'border-emerald-500/40';
          bg = 'bg-emerald-950/80';
        } else if (toast.type === 'danger') {
          icon = 'fa-triangle-exclamation text-red-400';
          border = 'border-red-500/40';
          bg = 'bg-red-950/80';
        }

        return (
          <div
            key={toast.id}
            onClick={() => removeToast(toast.id)}
            className={`pointer-events-auto p-3.5 rounded-xl border ${border} ${bg} backdrop-blur-md shadow-2xl flex items-start gap-3 cursor-pointer transition transform hover:scale-[1.02] animate-in fade-in slide-in-from-bottom-2`}
          >
            <i className={`fa-solid ${icon} text-lg mt-0.5`}></i>
            <div className="flex-1">
              <h4 className="font-bold text-xs text-white">{toast.title}</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{toast.message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
