import React from 'react';
import { useStore } from '../store/useStore';

export default function Navbar() {
  const { activeTab, setActiveTab, user, reliability, openLedgerModal } = useStore();

  const score = reliability ? reliability.score : (user?.reliability?.score ?? 88);
  const minThreshold = Math.max(0, score - 10);

  const getTier = (s) => {
    if (s >= 95) return { name: 'Diamond', class: 'tier-diamond' };
    if (s >= 80) return { name: 'Gold', class: 'tier-gold' };
    if (s >= 60) return { name: 'Silver', class: 'tier-silver' };
    return { name: 'Bronze', class: 'tier-bronze' };
  };

  const tier = getTier(score);

  return (
    <nav className="border-b border-white/10 bg-slate-900/60 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40">
      <div className="flex items-center gap-8">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => setActiveTab('dashboard')}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <i className="fa-solid fa-graduation-cap text-xl text-white"></i>
          </div>
          <div>
            <span className="font-display font-extrabold text-2xl tracking-tight bg-gradient-to-r from-blue-400 via-indigo-300 to-white bg-clip-text text-transparent">
              StudySync
            </span>
            <span className="block text-[10px] text-cyan-400 font-semibold tracking-wider uppercase">
              Multi-Factor Buddy Finder
            </span>
          </div>
        </div>

        {/* Clean Streamlined Navigation Links */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 ${
              activeTab === 'dashboard'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <i className="fa-solid fa-compass"></i> Dashboard & Matches
          </button>

          <button
            onClick={() => setActiveTab('quiz')}
            className={`px-3.5 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 ${
              activeTab === 'quiz'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <i className="fa-solid fa-sliders"></i> Study Persona Quiz
          </button>

          <button
            onClick={() => setActiveTab('collab')}
            className={`px-3.5 py-2 rounded-lg font-semibold text-sm transition flex items-center gap-2 ${
              activeTab === 'collab'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <i className="fa-solid fa-people-roof"></i> Collaboration Room
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          </button>
        </div>
      </div>

      {/* User Profile Strip & Tier Indicator */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col text-right">
          <span className="font-bold text-sm text-slate-100">
            {user?.name || 'Alex Johnson'}
          </span>
          <div className="flex items-center gap-1.5 justify-end">
            <span className={`tier-badge ${tier.class}`}>
              <i className="fa-solid fa-medal"></i> {tier.name} Tier
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              (Min: {minThreshold})
            </span>
          </div>
        </div>
        <img
          src={
            user?.avatar ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
          }
          alt="Avatar"
          className="w-10 h-10 rounded-full border-2 border-amber-400 shadow-md object-cover"
        />
        <button
          onClick={openLedgerModal}
          className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10 text-slate-300 transition"
          title="View Reliability Point History"
        >
          <i className="fa-solid fa-chart-line text-sm"></i>
        </button>
      </div>
    </nav>
  );
}
