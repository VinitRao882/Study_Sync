import React from 'react';
import { useStore } from '../../store/useStore';

export default function LedgerModal() {
  const { isLedgerModalOpen, closeLedgerModal, reliability, user } = useStore();

  if (!isLedgerModalOpen) return null;

  const score = reliability?.score ?? user?.reliability?.score ?? 70;
  const ledger = reliability?.ledger || [
    { action: 'Initial Baseline Verification', timestamp: new Date(), delta: 70 }
  ];

  const getTier = (s) => {
    if (s >= 95) return 'Diamond';
    if (s >= 80) return 'Gold';
    if (s >= 60) return 'Silver';
    return 'Bronze';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 p-6 max-w-lg w-full rounded-2xl shadow-xl relative">
        <button
          onClick={closeLedgerModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition"
        >
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>

        <h3 className="font-bold text-base text-slate-900 flex items-center gap-2 mb-1">
          <i className="fa-solid fa-clock-rotate-left text-indigo-600"></i> Reliability Audit Ledger
        </h3>
        <p className="text-xs text-slate-500 mb-4">Historical record of all points earned and lost</p>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 text-xs">
          {ledger.map((item, idx) => {
            const isPositive = Number(item.delta) > 0;
            return (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/70"
              >
                <div>
                  <p className="font-semibold text-slate-800">{item.action}</p>
                  <p className="text-[10px] text-slate-400">
                    {item.timestamp ? new Date(item.timestamp).toLocaleString() : item.date}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold text-xs ${
                    isPositive ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {isPositive ? `+${item.delta}` : item.delta} Pts
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">Current Reliability Balance:</span>
          <span className="font-mono font-bold text-sm text-indigo-600">
            {score} Points ({getTier(score)} Tier)
          </span>
        </div>
      </div>
    </div>
  );
}
