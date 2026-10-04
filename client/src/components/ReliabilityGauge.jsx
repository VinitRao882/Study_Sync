import React from 'react';
import { useStore } from '../store/useStore';

export default function ReliabilityGauge() {
  const { user, reliability, openLedgerModal } = useStore();

  const score = Math.max(0, Math.min(100, reliability ? reliability.score : (user?.reliability?.score ?? 70)));
  const minThreshold = Math.max(0, score - 10);

  const getTierInfo = (s) => {
    if (s >= 95) return { label: 'Diamond Tier', badgeClass: 'tier-diamond' };
    if (s >= 80) return { label: 'Gold Tier', badgeClass: 'tier-gold' };
    if (s >= 60) return { label: 'Silver Tier', badgeClass: 'tier-silver' };
    return { label: 'Bronze Tier', badgeClass: 'tier-bronze' };
  };

  const tier = getTierInfo(score);

  return (
    <div className="surface-card p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 leading-tight">Reliability Score</h3>
            <p className="text-[11px] text-slate-500">Anti-Ghosting Metric</p>
          </div>
        </div>
        <button
          onClick={openLedgerModal}
          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold transition flex items-center gap-1"
        >
          <span>Ledger</span>
          <i className="fa-solid fa-arrow-right text-[10px]"></i>
        </button>
      </div>

      {/* Score Metric Row */}
      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-extrabold text-3xl text-slate-900 font-mono tracking-tight">
              {score}
            </span>
            <span className="text-xs text-slate-500 font-semibold">/ 100</span>
          </div>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            Threshold: <strong className="text-slate-800 font-mono">&ge; {minThreshold}</strong>
          </span>
        </div>

        <div>
          <span className={`tier-badge ${tier.badgeClass}`}>
            <i className="fa-solid fa-medal"></i> {tier.label}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
        <div
          className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
          style={{ width: `${score}%` }}
        ></div>
      </div>
    </div>
  );
}
