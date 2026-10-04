import React, { useState } from 'react';
import { useStore } from '../store/useStore';

export default function SubjectManager() {
  const {
    user,
    selectedSubjectFilter,
    setSubjectFilter,
    setUserSubject,
    addSubject,
    deleteSubject,
    availableSubjects,
    quarantineFilterActive,
    setQuarantineFilter,
    reliability
  } = useStore();

  const [newSubjectInput, setNewSubjectInput] = useState('');

  // Combine user.subjects and ensure user.subject is present
  const userSubjects = Array.isArray(user?.subjects) && user.subjects.length > 0
    ? user.subjects
    : user?.subject
    ? [user.subject]
    : ['Operating System', 'Data Structures', 'Machine Learning'];

  // Ensure current active subject is in the list
  const currentActiveSubject = user?.subject || (userSubjects[0] || 'Operating System');
  const allUserSubjects = Array.from(new Set([currentActiveSubject, ...userSubjects]));

  // Other platform subjects that peer students are currently studying
  const peerSubjects = (availableSubjects || []).filter(
    (s) => !allUserSubjects.some((u) => u.toLowerCase() === s.toLowerCase())
  );

  const score = reliability?.score ?? user?.reliability?.score ?? 70;
  const minThreshold = Math.min(60, Math.max(0, score - 10));

  const handleAddSubject = (e) => {
    e.preventDefault();
    if (!newSubjectInput.trim()) return;
    addSubject(newSubjectInput.trim());
    setNewSubjectInput('');
  };

  const handleDeleteSubject = (e, subjectToDelete) => {
    e.stopPropagation();
    deleteSubject(subjectToDelete);
  };

  return (
    <div className="surface-card p-5 space-y-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
      {/* Subject Manager Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold border border-indigo-200">
            <i className="fa-solid fa-book-bookmark"></i>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 leading-tight">Subject Manager</h3>
            <p className="text-[11px] text-slate-500">Filter buddies & calibrate topics</p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
          {allUserSubjects.length} Saved
        </span>
      </div>

      {/* Current Active Target Subject Card */}
      <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
            <i className="fa-solid fa-crosshairs text-indigo-600"></i> My Active Target Course:
          </span>
          <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-1.5 py-0.5 rounded">
            Primary
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-bold text-sm text-indigo-950 truncate">{currentActiveSubject}</span>
          <button
            type="button"
            onClick={() => setSubjectFilter(currentActiveSubject)}
            className="text-[11px] bg-white hover:bg-indigo-100 text-indigo-700 font-semibold px-2.5 py-1 rounded-lg border border-indigo-300 transition shadow-2xs"
          >
            Filter by this
          </button>
        </div>
      </div>

      {/* Interactive Subject Tags */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
            Filter Buddies By Subject:
          </label>
          {selectedSubjectFilter !== 'all' && (
            <button
              onClick={() => setSubjectFilter('all')}
              className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 underline"
            >
              Reset to All
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {/* "All Subjects" Pill */}
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
              selectedSubjectFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
          >
            All Subjects
          </button>

          {/* Dynamic User Subjects */}
          {allUserSubjects.map((sub) => {
            const isSelected = selectedSubjectFilter.toLowerCase() === sub.toLowerCase();
            const isCurrentCourse = sub.toLowerCase() === currentActiveSubject.toLowerCase();
            return (
              <div
                key={sub}
                onClick={() => setSubjectFilter(sub)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm font-bold'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-2xs font-medium'
                }`}
                title={`Click to filter by ${sub}`}
              >
                <span>{sub}</span>
                {isCurrentCourse && (
                  <span
                    className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                      isSelected ? 'bg-indigo-800 text-indigo-100' : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    Active
                  </span>
                )}
                {allUserSubjects.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSubject(e, sub)}
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] transition ${
                      isSelected
                        ? 'hover:bg-indigo-700 text-white'
                        : 'hover:bg-slate-200 text-slate-400 hover:text-rose-600'
                    }`}
                    title={`Delete ${sub}`}
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Peer Subjects on Platform */}
      {peerSubjects.length > 0 && (
        <div className="pt-2 border-t border-slate-100">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            More Courses Studied by Peers:
          </span>
          <div className="flex flex-wrap gap-1">
            {peerSubjects.map((pSub) => (
              <button
                key={pSub}
                type="button"
                onClick={() => {
                  addSubject(pSub);
                  setSubjectFilter(pSub);
                }}
                className="text-[11px] px-2 py-1 rounded-md bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 border border-slate-200 text-slate-600 font-medium transition flex items-center gap-1"
                title={`Add & filter ${pSub}`}
              >
                <span>+ {pSub}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add New Subject Input Form */}
      <form onSubmit={handleAddSubject} className="pt-2 border-t border-slate-200">
        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-1.5">
          Add Custom Subject:
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSubjectInput}
            onChange={(e) => setNewSubjectInput(e.target.value)}
            placeholder="e.g. Operating System, Discrete Math..."
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs transition shadow-sm flex items-center gap-1"
          >
            <i className="fa-solid fa-plus text-[10px]"></i>
            <span>Add</span>
          </button>
        </div>
      </form>

      {/* Anti-Ghosting Toggle Filter */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
        <div>
          <label className="font-bold text-xs text-slate-800 block cursor-pointer">
            Anti-Ghosting Filter
          </label>
          <span className="text-[11px] text-slate-500">
            Hide score &lt; <strong className="text-indigo-600 font-mono">{minThreshold}</strong>
          </span>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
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
  );
}
