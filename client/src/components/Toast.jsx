import React from 'react';
import { useStore } from '../store/useStore';

export default function Toast() {
  const { toasts, removeToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        let icon = 'fa-circle-info text-indigo-600';
        let border = 'border-slate-200';
        let bg = 'bg-white';

        if (toast.type === 'success') {
          icon = 'fa-circle-check text-emerald-600';
          border = 'border-emerald-200';
        } else if (toast.type === 'danger') {
          icon = 'fa-triangle-exclamation text-rose-600';
          border = 'border-rose-200';
        }

        return (
          <div
            key={toast.id}
            onClick={() => removeToast(toast.id)}
            className={`pointer-events-auto p-3.5 rounded-2xl border ${border} ${bg} shadow-lg flex items-start gap-3 cursor-pointer transition transform hover:scale-[1.01]`}
          >
            <i className={`fa-solid ${icon} text-base mt-0.5`}></i>
            <div className="flex-1">
              <h4 className="font-semibold text-xs text-slate-900">{toast.title}</h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{toast.message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
