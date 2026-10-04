import React from 'react';
import { useStore } from '../store/useStore';
import { getVectorAvatar } from '../utils/avatar';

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
      className={`surface-card p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
        isQuarantined ? 'border-rose-300 bg-rose-50/30' : 'bg-white'
      }`}
    >
      <div>
        {/* Match Percentage & Tier Badge */}
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="match-score-badge">
              <i className="fa-solid fa-bullseye"></i> {candidate.matchScore}% Match
            </span>
            {candidate.isExactSubjectMatch && (
              <span className="text-[10px] font-bold bg-emerald-100 border border-emerald-300 text-emerald-800 px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-2xs">
                <i className="fa-solid fa-circle-check text-emerald-600"></i>
                <span>Subject Match</span>
              </span>
            )}
          </div>
          <span className={`tier-badge ${getTierClass(candidate.tier)}`}>
            <i className="fa-solid fa-medal"></i> {candidate.tier} ({candidate.score})
          </span>
        </div>

        {/* User Info */}
        <div className="flex items-center gap-3.5 mb-4">
          <img
            src={getVectorAvatar(candidate.name, candidate.avatar)}
            alt={candidate.name}
            className="w-12 h-12 rounded-full border-2 border-slate-200 object-cover bg-white"
          />
          <div className="overflow-hidden">
            <h3 className="font-bold text-base text-slate-900 truncate leading-tight">{candidate.name}</h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {candidate.major} {candidate.university ? `• ${candidate.university}` : ''}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                <i className="fa-solid fa-book-open text-[10px]"></i> {candidate.subject}
              </span>
              {Array.isArray(candidate.subjects) &&
                candidate.subjects
                  .filter((s) => s.toLowerCase() !== candidate.subject?.toLowerCase())
                  .slice(0, 2)
                  .map((sub) => (
                    <span
                      key={sub}
                      className="text-[10px] font-medium bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded-md"
                    >
                      {sub}
                    </span>
                  ))}
            </div>
          </div>
        </div>

        {/* Quarantined Notice */}
        {isQuarantined && (
          <div className="mb-3.5 bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-xs text-rose-700 flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation text-rose-500"></i>
            <span>Below your threshold ({candidate.minAcceptedThreshold}). Quarantined for flake history.</span>
          </div>
        )}

        {/* Vector Scoring Breakdown */}
        <div className="space-y-2 mb-4 bg-slate-50 border border-slate-200 p-3 rounded-xl">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600 font-medium">
                <i className="fa-regular fa-calendar-check text-indigo-600 mr-1"></i> Schedule Overlap:
              </span>
              <span className="text-indigo-700 font-bold font-mono text-[11px]">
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
              <span className="text-slate-600 font-medium">
                <i className="fa-solid fa-bullseye text-emerald-600 mr-1"></i> Goal Alignment:
              </span>
              <span className="text-emerald-700 font-bold font-mono text-[11px]">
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
              <span className="text-slate-600 font-medium">
                <i className="fa-solid fa-brain text-amber-600 mr-1"></i> Study Style:
              </span>
              <span className="text-amber-700 font-bold font-mono text-[11px]">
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
        <div className="flex flex-wrap gap-1.5 mb-4 text-[11px]">
          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-medium">
            <i className="fa-regular fa-clock mr-1 text-slate-400"></i> {candidate.mutualSlots}
          </span>
          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-medium">
            {candidate.goal}
          </span>
          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-medium">
            {candidate.environment}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-3 border-t border-slate-200">
        <button
          onClick={() => openInviteModal(candidate)}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-xl transition text-xs shadow-sm flex items-center justify-center gap-1.5"
        >
          <i className="fa-solid fa-paper-plane text-[11px]"></i> Invite to Study
        </button>
        <button
          onClick={() => setActiveTab('collab')}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 px-3 py-2 rounded-xl text-xs transition font-semibold"
          title="Open Study Room"
        >
          Study Room
        </button>
      </div>
    </div>
  );
}
