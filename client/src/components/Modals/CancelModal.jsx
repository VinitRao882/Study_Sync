import React from 'react';
import { useStore } from '../../store/useStore';

export default function CancelModal() {
  const { isCancelModalOpen, closeCancelModal, cancelSession } = useStore();

  if (!isCancelModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 p-6 max-w-md w-full rounded-2xl shadow-xl relative text-center">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-xl mx-auto mb-3">
          <i className="fa-solid fa-triangle-exclamation"></i>
        </div>
        <h3 className="font-bold text-base text-slate-900 mb-1">Cancel Study Session?</h3>
        <p className="text-xs text-slate-500 mb-4">
          Canceling a scheduled session impacts your study buddy's reserved focus block.
        </p>

        <div className="bg-rose-50/60 border border-rose-200 rounded-xl p-3.5 space-y-1.5 text-xs mb-5 text-left">
          <p className="font-semibold text-rose-700 flex items-center gap-1.5">
            <i className="fa-solid fa-shield-xmark"></i> Anti-Ghosting Policy
          </p>
          <p className="text-slate-600 text-[11px] leading-relaxed">
            Canceling with less than 2 hours notice applies a{' '}
            <strong className="text-rose-600">-5 point Late Cancellation deduction</strong> to discourage sudden flaking.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={cancelSession}
            className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-medium py-2.5 rounded-xl transition text-xs shadow-sm"
          >
            Confirm Cancel (-5 Pts)
          </button>
          <button
            onClick={closeCancelModal}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2.5 rounded-xl transition text-xs"
          >
            Keep Session
          </button>
        </div>
      </div>
    </div>
  );
}
