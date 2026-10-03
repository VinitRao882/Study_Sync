import React, { useEffect } from 'react';
import { useStore } from './store/useStore';
import Navbar from './components/Navbar';
import ReliabilityGauge from './components/ReliabilityGauge';
import ActivePersonaCard from './components/ActivePersonaCard';
import UpcomingSessionCard from './components/UpcomingSessionCard';
import MatchFilter from './components/MatchFilter';
import MatchCard from './components/MatchCard';
import PersonaQuiz from './components/PersonaQuiz';
import CollabRoom from './components/CollabRoom';
import LedgerModal from './components/Modals/LedgerModal';
import InviteModal from './components/Modals/InviteModal';
import CancelModal from './components/Modals/CancelModal';
import Toast from './components/Toast';

export default function App() {
  const {
    activeTab,
    matches,
    quarantinedCount,
    quarantinedMatches,
    showQuarantinedList,
    toggleShowQuarantined,
    fetchCurrentUser,
    fetchMatches,
    user,
    reliability
  } = useStore();

  useEffect(() => {
    fetchCurrentUser();
    fetchMatches();
  }, [fetchCurrentUser, fetchMatches]);

  const score = reliability?.score ?? user?.reliability?.score ?? 88;
  const minThreshold = Math.max(0, score - 10);

  // List of candidates to render
  const listToRender = showQuarantinedList ? [...matches, ...quarantinedMatches] : matches;

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full">
        {/* VIEW A: DASHBOARD & MATCHES */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Top Overview Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4">
                <ReliabilityGauge />
              </div>
              <div className="lg:col-span-4">
                <ActivePersonaCard />
              </div>
              <div className="lg:col-span-4">
                <UpcomingSessionCard />
              </div>
            </div>

            {/* Compatibility Engine & Subject Filters */}
            <MatchFilter />

            {/* Matches Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listToRender.length > 0 ? (
                listToRender.map((candidate) => (
                  <MatchCard key={candidate.id} candidate={candidate} />
                ))
              ) : (
                <div className="glass-panel p-10 col-span-3 text-center border-dashed border-2 border-slate-700">
                  <i className="fa-solid fa-user-xmark text-4xl text-slate-500 mb-3"></i>
                  <h3 className="font-bold text-lg text-white">No Buddies Found</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Try switching subject filters or lowering your anti-ghosting threshold.
                  </p>
                </div>
              )}
            </div>

            {/* Quarantined Flakes Card */}
            {quarantinedCount > 0 && (
              <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 border-red-500/30 bg-red-950/10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 text-2xl flex-shrink-0">
                    <i className="fa-solid fa-user-slash"></i>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base flex items-center gap-2">
                      <span>{quarantinedCount} Flaky Candidates Quarantined</span>
                      <span className="tier-badge tier-bronze text-[10px]">Bronze Tier</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                      These students fall below your threshold of{' '}
                      <strong className="text-red-400 font-mono">{minThreshold}</strong>. To eliminate flake culture, they are quarantined and can only rebuild their scores with peers in their bracket.
                    </p>
                  </div>
                </div>
                <button
                  onClick={toggleShowQuarantined}
                  className="text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 px-4 py-2.5 rounded-xl font-bold transition flex-shrink-0"
                >
                  {showQuarantinedList ? 'Hide Quarantined Flakes' : 'Inspect Quarantined Flakes'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW B: STUDY PERSONA QUIZ */}
        {activeTab === 'quiz' && <PersonaQuiz />}

        {/* VIEW C: COLLABORATION ROOM */}
        {activeTab === 'collab' && <CollabRoom />}
      </main>

      {/* Interactive Modals */}
      <LedgerModal />
      <InviteModal />
      <CancelModal />
      <Toast />
    </div>
  );
}
