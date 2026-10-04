import React, { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import Navbar from './components/Navbar';
import ReliabilityGauge from './components/ReliabilityGauge';
import SubjectManager from './components/SubjectManager';
import MatchCard from './components/MatchCard';
import PersonaQuiz from './components/PersonaQuiz';
import CollabRoom from './components/CollabRoom';
import LedgerModal from './components/Modals/LedgerModal';
import InviteModal from './components/Modals/InviteModal';
import CancelModal from './components/Modals/CancelModal';
import AuthModal from './components/Modals/AuthModal';
import InviteNotificationModal from './components/Modals/InviteNotificationModal';
import SessionEndedModal from './components/Modals/SessionEndedModal';
import Toast from './components/Toast';

export default function App() {
  const {
    activeTab,
    setActiveTab,
    matches,
    availableSubjects,
    quarantinedCount,
    quarantinedMatches,
    showQuarantinedList,
    toggleShowQuarantined,
    fetchCurrentUser,
    fetchMatches,
    selectedSubjectFilter,
    setSubjectFilter,
    user,
    reliability
  } = useStore();

  const [subjectSearchInput, setSubjectSearchInput] = useState('');

  useEffect(() => {
    fetchCurrentUser();
    fetchMatches();
  }, [fetchCurrentUser, fetchMatches]);

  const score = reliability?.score ?? user?.reliability?.score ?? 70;
  const minThreshold = Math.min(60, Math.max(0, score - 10));

  // List of candidates to render
  const listToRender = showQuarantinedList ? [...matches, ...quarantinedMatches] : matches;

  // Compile all selectable subjects from user's data and platform
  const allSelectableSubjects = Array.from(
    new Set([
      ...(user?.subject ? [user.subject] : []),
      ...(Array.isArray(user?.subjects) ? user.subjects : []),
      ...(Array.isArray(availableSubjects) ? availableSubjects : [])
    ])
  ).filter(Boolean).sort();

  const handleSubjectSearchSubmit = (e) => {
    e.preventDefault();
    if (!subjectSearchInput.trim()) return;
    setSubjectFilter(subjectSearchInput.trim());
  };

  return (
    <div className="min-h-screen text-slate-900 bg-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className={`max-w-7xl mx-auto px-3 sm:px-6 flex-1 w-full ${activeTab === 'collab' ? 'py-2 sm:py-3' : 'py-6'}`}>
        {/* VIEW A: FIND BUDDIES (DASHBOARD) */}
        {activeTab === 'dashboard' && (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            {/* Left Column: Profile Status & Subject Manager (280-300px) */}
            <div className="w-full lg:w-80 flex-shrink-0 space-y-4">
              <ReliabilityGauge />
              <SubjectManager />
            </div>

            {/* Right Column: Buddy Matches */}
            <div className="flex-1 w-full space-y-4">
              {/* Header Strip with Subject Selection Filter Toolbar */}
              <div className="surface-card p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3.5">
                {/* Title & Quick Stats */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                        Recommended Study Buddies
                      </h2>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                        {listToRender.length} Found
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Matching peer study habits and active course topics
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      onClick={() => setActiveTab('quiz')}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-semibold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5"
                    >
                      <i className="fa-solid fa-sliders text-[10px]"></i>
                      <span>Profile & Habits</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Subject Selection Filter Controls */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  {/* Subject Dropdown Selector */}
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <label className="text-xs font-bold text-slate-700 whitespace-nowrap flex items-center gap-1">
                      <i className="fa-solid fa-filter text-indigo-600 text-[11px]"></i>
                      <span>Filter Course:</span>
                    </label>
                    <select
                      value={selectedSubjectFilter}
                      onChange={(e) => {
                        setSubjectFilter(e.target.value);
                        setSubjectSearchInput('');
                      }}
                      className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-600 focus:bg-white transition cursor-pointer"
                    >
                      <option value="all">🌐 All Subjects ({matches.length + quarantinedCount} Peers)</option>
                      {user?.subject && (
                        <option value={user.subject}>
                          🎯 My Subject: {user.subject}
                        </option>
                      )}
                      {allSelectableSubjects
                        .filter((s) => s.toLowerCase() !== user?.subject?.toLowerCase())
                        .map((sub) => (
                          <option key={sub} value={sub}>
                            📚 {sub}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Custom Search / Course Input */}
                  <form onSubmit={handleSubjectSearchSubmit} className="flex items-center gap-1.5 flex-1 max-w-md">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={subjectSearchInput}
                        onChange={(e) => setSubjectSearchInput(e.target.value)}
                        placeholder="Type course (e.g. Operating System, ML...)"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                      />
                      <i className="fa-solid fa-magnifying-glass absolute left-2.5 top-2.5 text-[11px] text-slate-400"></i>
                      {subjectSearchInput && (
                        <button
                          type="button"
                          onClick={() => {
                            setSubjectSearchInput('');
                            setSubjectFilter('all');
                          }}
                          className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs p-0.5"
                          title="Clear input"
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-1.5 rounded-xl text-xs transition shadow-2xs flex-shrink-0"
                    >
                      Search
                    </button>
                  </form>
                </div>

                {/* Quick Subject Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSubjectFilter('all');
                      setSubjectSearchInput('');
                    }}
                    className={`text-xs px-2.5 py-1 rounded-lg font-medium transition border ${
                      selectedSubjectFilter === 'all'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs font-bold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                  >
                    All
                  </button>

                  {user?.subject && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubjectFilter(user.subject);
                        setSubjectSearchInput('');
                      }}
                      className={`text-xs px-2.5 py-1 rounded-lg transition border flex items-center gap-1 ${
                        selectedSubjectFilter.toLowerCase() === user.subject.toLowerCase()
                          ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs font-bold'
                          : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 font-semibold'
                      }`}
                      title={`Filter by your active course: ${user.subject}`}
                    >
                      <i className="fa-solid fa-crosshairs text-[10px]"></i>
                      <span>My: {user.subject}</span>
                    </button>
                  )}

                  {allSelectableSubjects
                    .filter((s) => s.toLowerCase() !== user?.subject?.toLowerCase())
                    .slice(0, 5)
                    .map((sub) => {
                      const isSelected = selectedSubjectFilter.toLowerCase() === sub.toLowerCase();
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => {
                            setSubjectFilter(sub);
                            setSubjectSearchInput('');
                          }}
                          className={`text-xs px-2.5 py-1 rounded-lg transition border ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs font-bold'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}

                  {selectedSubjectFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubjectFilter('all');
                        setSubjectSearchInput('');
                      }}
                      className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold underline ml-1"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              </div>

              {/* Matches Grid (Balanced & No Unused Void) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {listToRender.length > 0 ? (
                  <>
                    {listToRender.map((candidate) => (
                      <MatchCard key={candidate.id} candidate={candidate} />
                    ))}
                    {listToRender.length === 1 && (
                      <div className="surface-card p-5 bg-gradient-to-br from-indigo-50/50 to-slate-50 border border-dashed border-indigo-200 rounded-2xl flex flex-col justify-between">
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm mb-3">
                            <i className="fa-solid fa-graduation-cap"></i>
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 mb-1">
                            Looking for more study buddies?
                          </h4>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Currently showing matching peers for <strong>{selectedSubjectFilter === 'all' ? 'your courses' : selectedSubjectFilter}</strong>. You can add more topics in the subject manager or fine-tune your availability grid in Profile & Habits.
                          </p>
                        </div>
                        <div className="flex gap-2 pt-4">
                          <button
                            onClick={() => setActiveTab('quiz')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs transition shadow-sm flex items-center gap-1.5"
                          >
                            <i className="fa-solid fa-sliders text-[10px]"></i>
                            <span>Calibrate Persona</span>
                          </button>
                          {selectedSubjectFilter !== 'all' && (
                            <button
                              onClick={() => setSubjectFilter('all')}
                              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold px-3 py-2 rounded-xl text-xs transition"
                            >
                              Show All
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="surface-card p-10 col-span-1 md:col-span-2 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3 text-lg border border-slate-200">
                      <i className="fa-solid fa-user-xmark"></i>
                    </div>
                    <h3 className="font-bold text-base text-slate-900">No Buddies Found for "{selectedSubjectFilter}"</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                      No registered peers currently match this subject filter. Switch to "All Subjects" or add another course topic.
                    </p>
                    <div className="mt-4 flex justify-center gap-2">
                      <button
                        onClick={() => {
                          setSubjectFilter('all');
                          setSubjectSearchInput('');
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-sm"
                      >
                        Show All Subjects
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Quarantined Low-Score Candidates Banner */}
              {quarantinedCount > 0 && (
                <div className="surface-card p-4 bg-rose-50/50 border-rose-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center text-base flex-shrink-0 border border-rose-200">
                      <i className="fa-solid fa-user-slash"></i>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                        <span>{quarantinedCount} Low-Reliability Students Filtered</span>
                        <span className="tier-badge tier-bronze text-[10px]">Score &lt; {minThreshold}</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Students below your threshold of {minThreshold} are filtered out to prevent last-minute ghosting.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={toggleShowQuarantined}
                    className="text-xs bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1.5 rounded-lg font-semibold transition flex-shrink-0"
                  >
                    {showQuarantinedList ? 'Hide Quarantined' : 'Inspect Quarantined'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW B: STUDY ROOM & LIVE CHAT */}
        {activeTab === 'collab' && <CollabRoom />}

        {/* VIEW C: STUDY PERSONA QUIZ */}
        {activeTab === 'quiz' && <PersonaQuiz />}
      </main>

      {/* Interactive Modals */}
      <AuthModal />
      <LedgerModal />
      <InviteModal />
      <InviteNotificationModal />
      <SessionEndedModal />
      <CancelModal />
      <Toast />
    </div>
  );
}
