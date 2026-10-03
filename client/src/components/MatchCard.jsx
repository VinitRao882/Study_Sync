import React from 'react';
import { useStore } from '../store/useStore';

export default function MatchCard({ candidate }) {
  const { openInviteModal, setActiveTab } = useStore();

  const getTierClass = (tier) => {
    switch (tier?.toLowerCase()) {
      case 'diamond':
        return 'tier-diamond';
      case 'gold':
        return 'tier-gold';
      case 'silver':
        return 'tier-silver';
      default:
        return 'tier-bronze';
    }
  };

  const isQuarantined = candidate.isQuarantined;

  return (
    <div
      className={`glass-panel p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 ${
        isQuarantined ? 'border-red-500/40 bg-red-950/10' : 'border-white/10'
      }`}
    >
      <div>
        {/* Top Match Badge & Tier Pill */}
        <div className="flex items-center justify-between mb-4">
          <span className="match-score-badge">
            <i className="fa-solid fa-bullseye"></i> {candidate.matchScore}% Match
          </span>
          <span className={`tier-badge ${getTierClass(candidate.tier)}`}>
            <i className="fa-solid fa-medal"></i> {candidate.tier} ({candidate.score})
          </span>
        </div>

        {/* Avatar & Profile Info */}
        <div className="flex items-center gap-3.5 mb-5">
          <img
            src={candidate.avatar}
            alt={candidate.name}
            className="w-14 h-14 rounded-full border-2 object-cover"
            style={{ borderColor: candidate.tierColor || '#3b82f6' }}
          />
          <div>
            <h3 className="font-bold text-base text-white">{candidate.name}</h3>
            <p className="text-xs text-slate-400">
              {candidate.major} • <span className="text-slate-300">{candidate.university}</span>
            </p>
            <p className="text-[11px] text-cyan-400 font-medium mt-0.5">
              <i className="fa-solid fa-book mr-1"></i> {candidate.subject}
            </p>
          </div>
        </div>

        {/* Quarantined Warning Banner */}
        {isQuarantined && (
          <div className="mb-4 bg-red-500/15 border border-red-500/30 rounded-xl p-2.5 text-[11px] text-red-300 flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation"></i>
            <span>Below your threshold ({candidate.minAcceptedThreshold}). Quarantined for flake history.</span>
          </div>
        )}

        {/* Multi-Factor Scoring Vector Breakdown */}
        <div className="space-y-3 mb-5 bg-white/5 p-3.5 rounded-xl border border-white/5">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">
                <i className="fa-regular fa-calendar-check text-blue-400 mr-1"></i> Schedule Overlap (40%):
              </span>
              <span className="text-blue-400 font-bold font-mono">
                {candidate.scheduleOverlapPts}/40 pts
              </span>
            </div>
            <div className="vector-progress-bar">
              <div
                className="vector-progress-fill vector-fill-schedule"
                style={{ width: `${(candidate.scheduleOverlapPts / 40) * 100}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">
                <i className="fa-solid fa-bullseye text-emerald-400 mr-1"></i> Goal Alignment (40%):
              </span>
              <span className="text-emerald-400 font-bold font-mono">
                {candidate.goalPts}/40 pts
              </span>
            </div>
            <div className="vector-progress-bar">
              <div
                className="vector-progress-fill vector-fill-goal"
                style={{ width: `${(candidate.goalPts / 40) * 100}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">
                <i className="fa-solid fa-brain text-amber-400 mr-1"></i> Study Style (20%):
              </span>
              <span className="text-amber-400 font-bold font-mono">
                {candidate.stylePts}/20 pts
              </span>
            </div>
            <div className="vector-progress-bar">
              <div
                className="vector-progress-fill vector-fill-style"
                style={{ width: `${(candidate.stylePts / 20) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-5 text-[11px]">
          <span className="bg-cyan-500/10 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/20 font-mono">
            <i className="fa-solid fa-clock mr-1"></i> {candidate.mutualSlots}
          </span>
          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
            {candidate.goal}
          </span>
          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
            {candidate.environment}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-2 border-t border-white/5">
        <button
          onClick={() => openInviteModal(candidate)}
          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-lg shadow-blue-500/20 flex items-center justify-center gap-1.5"
        >
          <i className="fa-solid fa-paper-plane"></i> Send Study Invite
        </button>
        <button
          onClick={() => setActiveTab('collab')}
          className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-3 py-2.5 rounded-xl text-xs transition"
          title="Preview Collab Room"
        >
          <i className="fa-solid fa-arrow-up-right-from-square"></i>
        </button>
      </div>
    </div>
  );
}
