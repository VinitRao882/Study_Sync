import React from 'react';
import { useStore } from '../store/useStore';
import { getVectorAvatar } from '../utils/avatar';

export default function Navbar() {
  const { activeTab, setActiveTab, user, reliability, openLedgerModal, openAuthModal, logout } = useStore();

  const score = reliability ? reliability.score : (user?.reliability?.score ?? 70);

  const getTier = (s) => {
    if (s >= 95) return { name: 'Diamond', class: 'tier-diamond' };
    if (s >= 80) return { name: 'Gold', class: 'tier-gold' };
    if (s >= 60) return { name: 'Silver', class: 'tier-silver' };
    return { name: 'Bronze', class: 'tier-bronze' };
  };

  const tier = getTier(score);

  return (
    <nav className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 px-4 sm:px-8 py-3.5 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <div
            className="flex items-center gap-3 cursor-pointer select-none"
            onClick={() => setActiveTab('dashboard')}
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <i className="fa-solid fa-graduation-cap text-lg"></i>
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-white block leading-none">
                StudySync
              </span>
              <span className="text-[10px] text-indigo-300 font-semibold tracking-wider uppercase">
                Peer Accountability
              </span>
            </div>
          </div>

          {/* Navigation Links with High Contrast */}
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <i className="fa-solid fa-compass"></i> Find Buddies
            </button>

            <button
              onClick={() => setActiveTab('collab')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${
                activeTab === 'collab'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <i className="fa-solid fa-comments"></i> Study Room & Chat
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            </button>

            <button
              onClick={() => setActiveTab('quiz')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${
                activeTab === 'quiz'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <i className="fa-solid fa-user-gear"></i> Profile & Habits
            </button>
          </div>
        </div>

        {/* User Status / Auth */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex flex-col text-right">
                <span className="font-bold text-xs text-white">
                  {user.name}
                </span>
                <div className="flex items-center gap-1.5 justify-end mt-0.5">
                  <span className={`tier-badge ${tier.class}`}>
                    <i className="fa-solid fa-medal"></i> {tier.name}
                  </span>
                  <span className="text-[11px] text-slate-300 font-mono">
                    ({score} pts)
                  </span>
                </div>
              </div>

              <img
                src={getVectorAvatar(user.name, user.avatar)}
                alt={user.name || 'User Avatar'}
                className="w-9 h-9 rounded-full border-2 border-indigo-400 bg-white object-cover"
              />

              <button
                onClick={openLedgerModal}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center border border-slate-700 text-slate-300 transition"
                title="View Reliability Point Ledger"
              >
                <i className="fa-solid fa-chart-line text-xs"></i>
              </button>

              <button
                onClick={logout}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-900/60 hover:text-rose-300 flex items-center justify-center border border-slate-700 text-slate-400 transition"
                title="Log Out"
              >
                <i className="fa-solid fa-arrow-right-from-bracket text-xs"></i>
              </button>
            </>
          ) : (
            <button
              onClick={openAuthModal}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-sm flex items-center gap-1.5"
            >
              <i className="fa-solid fa-arrow-right-to-bracket"></i>
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
