import React from 'react';
import { useStore } from '../store/useStore';

export default function ReliabilityGauge() {
  const { user, reliability, openLedgerModal } = useStore();

  const score = Math.max(0, Math.min(100, reliability ? reliability.score : (user?.reliability?.score ?? 88)));
  const minThreshold = Math.max(0, score - 10);

  // 0% maps to -90 deg, 100% maps to +90 deg
  const needleAngle = (score / 100) * 180 - 90;

  const getTierInfo = (s) => {
    if (s >= 95) return { label: 'Diamond Tier (Elite)', color: '#38bdf8' };
    if (s >= 80) return { label: 'Gold Tier (Reliable)', color: '#f59e0b' };
    if (s >= 60) return { label: 'Silver Tier (Average)', color: '#94a3b8' };
    return { label: 'Bronze Tier (Flaky)', color: '#cd7f32' };
  };

  const tier = getTierInfo(score);

  return (
    <div className="glass-panel p-6 flex flex-col justify-between relative overflow-hidden">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <i className="fa-solid fa-shield-halved text-blue-400"></i> Reliability Score
          </h2>
          <p className="text-xs text-slate-400">Anti-Ghosting Accountability Metric</p>
        </div>
        <button
          onClick={openLedgerModal}
          className="text-xs text-blue-400 hover:text-blue-300 underline font-semibold"
        >
          Ledger
        </button>
      </div>

      {/* SVG Semi-Circle Gauge */}
      <div className="gauge-container my-3">
        <svg className="gauge-svg" viewBox="0 0 220 125">
          {/* Background Arc */}
          <path className="gauge-bg-arc" d="M 25,110 A 85,85 0 0,1 195,110" />
          {/* Color Bands: Bronze, Silver, Gold, Diamond */}
          <path className="gauge-bronze-arc" d="M 25,110 A 85,85 0 0,1 92,30" strokeDasharray="100 200" strokeDashoffset="0" />
          <path className="gauge-silver-arc" d="M 92,30 A 85,85 0 0,1 128,30" />
          <path className="gauge-gold-arc" d="M 128,30 A 85,85 0 0,1 180,80" />
          <path className="gauge-diamond-arc" d="M 180,80 A 85,85 0 0,1 195,110" />
          {/* Gauge Needle */}
          <g className="gauge-needle" style={{ transform: `rotate(${needleAngle}deg)` }}>
            <line x1="110" y1="110" x2="110" y2="35" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="110" cy="110" r="7" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
          </g>
        </svg>
        <div className="gauge-center-hub">
          <span className="gauge-score-value" style={{ color: tier.color }}>
            {score}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
            out of 100
          </span>
        </div>
      </div>

      {/* Current Tier Status & Quarantine Filter Explainer */}
      <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 text-center mt-2">
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="text-xs text-slate-300">Current Status:</span>
          <span className="font-bold text-xs" style={{ color: tier.color }}>
            {tier.label}
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Auto-Quarantine Filter: Only matching with{' '}
          <strong className="text-slate-200">Score ≥ {minThreshold}</strong> (User Score - 10). Flakes are filtered out.
        </p>
      </div>
    </div>
  );
}
