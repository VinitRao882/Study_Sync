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

  const score = reliability?.score || user?.reliability?.score || 70;
  const minThreshold = Math.max(0, score - 10);

  const subjects = [
    { label: 'All Subjects', val: 'all' },
    { label: 'Data Structures', val: 'Data Structures' },
    { label: 'Machine Learning', val: 'Machine Learning' },
    { label: 'Calculus III', val: 'Calculus III' },
    { label: 'Organic Chemistry', val: 'Organic Chemistry' }
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded">
              Weighted Match Engine
            </span>
            <span className="text-xs text-slate-400">40% Schedule • 40% Goals • 20% Style</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Study Buddy Recommendations</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Peer recommendations computed from your active subject, schedule grid, and study style.
          </p>
        </div>

        {/* Anti-Ghosting Quarantine Switch */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl self-start md:self-auto">
          <div className="text-left">
            <label className="font-semibold text-xs text-slate-800 block cursor-pointer">
              Anti-Ghosting Filter
            </label>
            <span className="text-[11px] text-slate-500">
              Hide scores &lt; <span className="font-mono font-bold text-indigo-600">{minThreshold}</span>
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer ml-2">
            <input
              type="checkbox"
              checked={quarantineFilterActive}
              onChange={(e) => setQuarantineFilter(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
          </label>
        </div>
      </div>

      {/* Subject Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-slate-100">
        <span className="text-xs text-slate-500 font-medium mr-1">Subject:</span>
        {subjects.map((sub) => (
          <button
            key={sub.val}
            onClick={() => setSubjectFilter(sub.val)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              selectedSubjectFilter === sub.val
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {sub.label}
          </button>
        ))}
      </div>
    </div>
  );
}
