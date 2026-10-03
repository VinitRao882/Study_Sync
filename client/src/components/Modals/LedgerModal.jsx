import React from 'react';
import { useStore } from '../../store/useStore';

export default function LedgerModal() {
  const { isLedgerModalOpen, closeLedgerModal, reliability, user } = useStore();

  if (!isLedgerModalOpen) return null;

  const score = reliability?.score ?? user?.reliability?.score ?? 88;
  const ledger = reliability?.ledger || [
    { action: 'Session Check-in on time', date: 'Yesterday at 6:01 PM', delta: 5 },
    { action: 'Completed Syllabus Task: AVL Trees', date: '2 days ago', delta: 2 },
    { action: 'Session Check-in on time', date: '4 days ago', delta: 5 },
    { action: 'Late Session Cancellation (<2h)', date: 'Last week', delta: -5 },
    { action: 'Initial Baseline Verification', date: 'Semester Start', delta: 70 }
  ];

  const getTier = (s) => {
    if (s >= 95) return 'Diamond';
    if (s >= 80) return 'Gold';
    if (s >= 60) return 'Silver';
    return 'Bronze';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel p-6 max-w-lg w-full rounded-2xl border border-white/20 shadow-2xl relative">
        <button
          onClick={closeLedgerModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition"
        >
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>

        <h3 className="font-bold text-lg text-white flex items-center gap-2 mb-1">
          <i className="fa-solid fa-book-bookmark text-blue-400"></i> Reliability Audit Ledger
        </h3>
        <p className="text-xs text-slate-400 mb-4">Verifiable score transaction log</p>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 text-xs">
          {ledger.map((item, idx) => {
            const isPositive = Number(item.delta) > 0;
            return (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 bg-white/5 rounded-xl border border-white/5"
              >
                <div>
                  <p className="font-bold text-white">{item.action}</p>
                  <p className="text-[10px] text-slate-400">
                    {item.timestamp ? new Date(item.timestamp).toLocaleString() : item.date}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold text-xs ${
                    isPositive ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {isPositive ? `+${item.delta}` : item.delta} Pts
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
          <span className="text-slate-400">Current Balance:</span>
          <span className="font-mono font-bold text-base text-amber-400">
            {score} Points ({getTier(score)} Tier)
          </span>
        </div>
      </div>
    </div>
  );
}
