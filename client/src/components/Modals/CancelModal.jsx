import React from 'react';
import { useStore } from '../../store/useStore';

export default function CancelModal() {
  const { isCancelModalOpen, closeCancelModal, cancelSession } = useStore();

  if (!isCancelModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel p-6 max-w-md w-full rounded-2xl border border-red-500/30 shadow-2xl relative">
        <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center text-2xl mx-auto mb-3">
          <i className="fa-solid fa-triangle-exclamation"></i>
        </div>
        <h3 className="font-bold text-lg text-white text-center mb-1">Cancel Study Session?</h3>
        <p className="text-xs text-slate-400 text-center mb-4">
          Session scheduled for today.
        </p>

        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 space-y-2 text-xs mb-5">
          <p className="font-bold text-red-300 flex items-center gap-1.5">
            <i className="fa-solid fa-shield-xmark"></i> Anti-Ghosting Policy Enforced:
          </p>
          <p className="text-slate-300 text-[11px] leading-relaxed">
            Canceling with less than 2 hours notice triggers a{' '}
            <strong className="text-red-400">-5 point Late Cancellation Penalty</strong> to compensate your partner's reserved time.
          </p>
          <p className="text-slate-400 text-[10px]">
            (If you simply do not show up without canceling, a <strong>-15 point Ghosting penalty</strong> will apply).
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={cancelSession}
            className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-lg shadow-red-500/30"
          >
            Confirm Cancel (-5 Pts)
          </button>
          <button
            onClick={closeCancelModal}
            className="flex-1 bg-white/10 hover:bg-white/20 text-slate-300 font-semibold py-2.5 rounded-xl transition text-xs"
          >
            Keep Session
          </button>
        </div>
      </div>
    </div>
  );
}
