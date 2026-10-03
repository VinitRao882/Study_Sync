import React, { useState } from 'react';
import { useStore } from '../../store/useStore';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register } = useStore();

  const [mode, setMode] = useState('login'); // 'login' | 'register'

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [name, setName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [major, setMajor] = useState('Computer Science');
  const [subject, setSubject] = useState('Data Structures');

  if (!isAuthModalOpen) return null;

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    login(loginEmail, loginPassword);
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (!name || !registerEmail || !registerPassword) return;
    register({
      name,
      email: registerEmail,
      password: registerPassword,
      major,
      subject
    });
  };

  const quickDemoLogin = (email) => {
    login(email, 'password123');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-panel p-6 sm:p-8 max-w-lg w-full rounded-2xl border border-white/20 shadow-2xl relative">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition"
        >
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <i className="fa-solid fa-graduation-cap text-xl text-white"></i>
          </div>
          <div>
            <h2 className="text-xl font-display font-extrabold text-white">StudySync Authentication</h2>
            <p className="text-xs text-slate-400">Accountability-Driven Study Buddy Matching</p>
          </div>
        </div>

        {/* 1-Click Quick Demo Login Section */}
        <div className="mb-6 bg-blue-950/40 border border-blue-500/30 rounded-xl p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
              <i className="fa-solid fa-bolt text-amber-400"></i> 1-Click Quick Demo Accounts
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Password: password123</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickDemoLogin('alex.j@university.edu')}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-2 rounded-lg text-left transition flex items-center gap-2"
            >
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80"
                alt="Alex"
                className="w-7 h-7 rounded-full border border-amber-400 object-cover"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-slate-200 truncate">Alex Johnson</p>
                <p className="text-[10px] text-amber-400">Gold Tier (88 pts)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickDemoLogin('sarah.j@university.edu')}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-2 rounded-lg text-left transition flex items-center gap-2"
            >
              <img
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
                alt="Sarah"
                className="w-7 h-7 rounded-full border border-cyan-400 object-cover"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-slate-200 truncate">Sarah Jenkins</p>
                <p className="text-[10px] text-cyan-400">Diamond Tier (96 pts)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickDemoLogin('elena.r@university.edu')}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-2 rounded-lg text-left transition flex items-center gap-2"
            >
              <img
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=80&q=80"
                alt="Elena"
                className="w-7 h-7 rounded-full border border-slate-400 object-cover"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-slate-200 truncate">Elena Rostova</p>
                <p className="text-[10px] text-slate-400">Silver Tier (70 pts)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickDemoLogin('tyler.m@university.edu')}
              className="bg-white/5 hover:bg-white/10 border border-white/10 p-2 rounded-lg text-left transition flex items-center gap-2"
            >
              <img
                src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=80&q=80"
                alt="Tyler"
                className="w-7 h-7 rounded-full border border-orange-500 object-cover"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-slate-200 truncate">Tyler Miller</p>
                <p className="text-[10px] text-orange-400">Bronze Flake (45 pts)</p>
              </div>
            </button>
          </div>
        </div>

        {/* Tab Switcher: Login vs Register */}
        <div className="flex border-b border-white/10 mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 font-bold text-xs uppercase tracking-wider text-center transition border-b-2 ${
              mode === 'login'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 font-bold text-xs uppercase tracking-wider text-center transition border-b-2 ${
              mode === 'register'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form A: Log In */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="alex.j@university.edu"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl transition shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 text-sm mt-2"
            >
              <i className="fa-solid fa-arrow-right-to-bracket"></i> Sign In
            </button>
          </form>
        )}

        {/* Form B: Create Account */}
        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Lee"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="jordan@univ.edu"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Major</label>
                <input
                  type="text"
                  required
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="Computer Science"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Target Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Data Structures">Data Structures</option>
                  <option value="Machine Learning">Machine Learning</option>
                  <option value="Calculus III">Calculus III</option>
                  <option value="Organic Chemistry">Organic Chemistry</option>
                </select>
              </div>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5 text-[11px] text-emerald-300 flex items-center gap-2">
              <i className="fa-solid fa-shield-halved"></i>
              <span>All new accounts start at baseline <strong>70 Reliability Points</strong> (Silver Tier).</span>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-2.5 rounded-xl transition shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 text-sm"
            >
              <i className="fa-solid fa-user-plus"></i> Create Account
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
