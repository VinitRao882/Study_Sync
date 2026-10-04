import React from 'react';
import { useStore } from '../store/useStore';

export default function ActivePersonaCard() {
  const { user, setActiveTab } = useStore();

  const subject = user?.subject || 'Data Structures';
  const goal = user?.goal || 'Aggressive Exam Prep';
  const environment = user?.environment || 'Quiet Library';
  const pacing = user?.pacing || 'Pomodoro (25/5)';
  const availableHours = user?.availabilityGrid ? user.availabilityGrid.filter(Boolean).length : 14;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-sm">
              <i className="fa-solid fa-user-astronaut"></i>
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Study Persona</h2>
              <p className="text-[11px] text-slate-500">Your Learning Preferences</p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('quiz')}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg font-medium transition flex items-center gap-1"
          >
            <i className="fa-solid fa-pen text-[10px]"></i> Edit
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Focus Subject</span>
              <span className="font-semibold text-xs text-slate-800">{subject}</span>
            </div>
            <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded-md font-medium">
              Core
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Study Goal</span>
              <span className="font-semibold text-xs text-slate-800">{goal}</span>
            </div>
            <span className="text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-0.5 rounded-md font-medium">
              Target
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Style & Environment</span>
              <span className="font-semibold text-xs text-slate-800">{environment} • {pacing}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100 mt-4">
        <span>
          Availability: <strong className="text-slate-700">{availableHours} hrs/wk</strong>
        </span>
        <span className="text-emerald-600 font-medium flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Open to Pairing
        </span>
      </div>
    </div>
  );
}
