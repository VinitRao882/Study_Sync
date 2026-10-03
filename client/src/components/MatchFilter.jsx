import React from 'react';
import { useStore } from '../store/useStore';

export default function MatchFilter() {
  const {
    user,
    reliability,
    selectedSubjectFilter,
    setSubjectFilter,
    quarantineFilterActive,
    setQuarantineFilter
  } = useStore();

  const score = reliability?.score || user?.reliability?.score || 88;
  const minThreshold = Math.max(0, score - 10);

  const subjects = [
    { label: 'All Subjects', val: 'all' },
    { label: 'Data Structures', val: 'Data Structures' },
    { label: 'Machine Learning', val: 'Machine Learning' },
    { label: 'Calculus III', val: 'Calculus III' },
    { label: 'Organic Chem', val: 'Organic Chemistry' }
  ];

  return (
    <div className="glass-panel p-6 border-l-4 border-l-blue-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
              Compatibility Engine
            </span>
            <span className="text-xs text-slate-400 font-mono">Weighted Scoring Vector</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Recommended Study Partners</h2>
          <p className="text-xs text-slate-300 mt-1">
            Pairs students on <strong className="text-blue-400">Schedule Overlap (40%)</strong>, strict{' '}
            <strong className="text-emerald-400">Goal Alignment (40%)</strong>, and{' '}
            <strong className="text-amber-400">Study Style (20%)</strong>.
          </p>
        </div>

        {/* Anti-Ghosting Quarantine Enforcement Switch */}
        <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2.5 rounded-xl">
          <div className="text-left">
            <label className="font-bold text-xs text-slate-200 block cursor-pointer">
              Anti-Ghosting Filter
            </label>
            <span className="text-[10px] text-slate-400">
              Hide Flakes (&lt; <span>{minThreshold}</span>)
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={quarantineFilterActive}
              onChange={(e) => setQuarantineFilter(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
      </div>

      {/* Subject Filters */}
      <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-white/5">
        <span className="text-xs text-slate-400 font-semibold mr-1">Subject Filter:</span>
        {subjects.map((sub) => (
          <button
            key={sub.val}
            onClick={() => setSubjectFilter(sub.val)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
              selectedSubjectFilter === sub.val
                ? 'bg-blue-600 text-white'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {sub.label}
          </button>
        ))}
      </div>
    </div>
  );
}
