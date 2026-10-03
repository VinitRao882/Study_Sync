import { create } from 'zustand';
import { authAPI, matchAPI, sessionAPI, reliabilityAPI } from '../services/api';

export const useStore = create((set, get) => ({
  // Authentication & User State
  user: null,
  token: localStorage.getItem('studysync_token') || null,
  reliability: null,
  isLoadingUser: true,

  // Navigation / Views: 'dashboard' | 'quiz' | 'collab'
  activeTab: 'dashboard',

  // Matches State
  matches: [],
  quarantinedCount: 0,
  quarantinedMatches: [],
  isLoadingMatches: false,
  quarantineFilterActive: true,
  selectedSubjectFilter: 'all',
  showQuarantinedList: false,

  // Collaboration Room / Session State
  activeSession: null,
  isLoadingSession: false,

  // Modal States
  isAuthModalOpen: false,
  isLedgerModalOpen: false,
  isInviteModalOpen: false,
  isCancelModalOpen: false,
  inviteCandidate: null,

  // Toast Notifications
  toasts: [],

  // ================= ACTIONS =================

  setActiveTab: (tab) => set({ activeTab: tab }),

  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),

  setQuarantineFilter: (val) => {
    set({ quarantineFilterActive: val });
    get().fetchMatches();
  },

  setSubjectFilter: (subject) => {
    set({ selectedSubjectFilter: subject });
    get().fetchMatches();
  },

  toggleShowQuarantined: () => set((state) => ({ showQuarantinedList: !state.showQuarantinedList })),

  openLedgerModal: () => set({ isLedgerModalOpen: true }),
  closeLedgerModal: () => set({ isLedgerModalOpen: false }),

  openInviteModal: (candidate) => set({ isInviteModalOpen: true, inviteCandidate: candidate }),
  closeInviteModal: () => set({ isInviteModalOpen: false, inviteCandidate: null }),

  openCancelModal: () => set({ isCancelModalOpen: true }),
  closeCancelModal: () => set({ isCancelModalOpen: false }),

  addToast: (title, message, type = 'info') => {
    const id = Date.now() + Math.random();
    set((state) => ({
      toasts: [...state.toasts, { id, title, message, type }]
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id)
      }));
    }, 4000);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    })),

  // Fetch Current Logged-in User
  fetchCurrentUser: async () => {
    try {
      set({ isLoadingUser: true });
      const res = await authAPI.getMe();
      set({
        user: res.data,
        reliability: res.data.reliability || null,
        isLoadingUser: false
      });
      get().fetchMatches();
      get().fetchCurrentSession();
    } catch (err) {
      // If unauthenticated, fallback to default seed mock or demo login
      console.warn('[Store] Could not fetch user from backend, initializing fallback');
      set({ isLoadingUser: false });
    }
  },

  // Login
  login: async (email, password) => {
    try {
      const res = await authAPI.login(email, password);
      localStorage.setItem('studysync_token', res.data.token);
      set({
        user: res.data.user,
        reliability: res.data.user.reliability,
        token: res.data.token,
        isAuthModalOpen: false
      });
      get().addToast('Welcome Back', `Logged in as ${res.data.user.name}`, 'success');
      get().fetchMatches();
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Login Failed', err.response?.data?.error || 'Invalid credentials', 'danger');
    }
  },

  // Register
  register: async (userData) => {
    try {
      const res = await authAPI.register(userData);
      localStorage.setItem('studysync_token', res.data.token);
      set({
        user: res.data.user,
        reliability: res.data.user.reliability,
        token: res.data.token,
        isAuthModalOpen: false
      });
      get().addToast('Account Created!', `Welcome to StudySync, ${res.data.user.name}!`, 'success');
      get().fetchMatches();
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Registration Failed', err.response?.data?.error || 'Could not create account', 'danger');
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('studysync_token');
    set({
      user: null,
      token: null,
      reliability: null
    });
    get().addToast('Logged Out', 'You have been logged out.', 'info');
    get().fetchMatches();
  },

  // Save Persona Quiz
  updatePersona: async (quizData) => {
    try {
      const res = await authAPI.updateProfile(quizData);
      set((state) => ({
        user: { ...state.user, ...res.data.user }
      }));
      get().addToast('Persona Updated', 'Preferences calibrated! Compatibility scores recalculated.', 'success');
      set({ activeTab: 'dashboard' });
      get().fetchMatches();
    } catch (err) {
      get().addToast('Update Failed', 'Failed to save study persona', 'danger');
    }
  },

  // Fetch Matches from Express Backend
  fetchMatches: async () => {
    try {
      set({ isLoadingMatches: true });
      const { selectedSubjectFilter, quarantineFilterActive } = get();
      const res = await matchAPI.getMatches(selectedSubjectFilter, quarantineFilterActive);

      set({
        matches: res.data.matches || [],
        quarantinedCount: res.data.quarantinedCount || 0,
        quarantinedMatches: res.data.quarantined || [],
        isLoadingMatches: false
      });
    } catch (err) {
      console.error('[Store] Failed to fetch matches:', err);
      set({ isLoadingMatches: false });
    }
  },

  // Fetch Current Session
  fetchCurrentSession: async () => {
    try {
      set({ isLoadingSession: true });
      const res = await sessionAPI.getCurrentSession();
      set({
        activeSession: res.data,
        isLoadingSession: false
      });
    } catch (err) {
      set({ isLoadingSession: false });
    }
  },

  // Toggle Shared Task Checkbox in Session
  toggleTask: async (taskId) => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.toggleTask(activeSession._id, taskId);

      // Update session task in store
      set((state) => ({
        activeSession: {
          ...state.activeSession,
          tasks: res.data.tasks
        },
        reliability: res.data.newScore !== null
          ? { ...state.reliability, score: res.data.newScore }
          : state.reliability
      }));

      if (res.data.scoreUpdated) {
        get().addToast('Task Completed', 'Earned +2 Reliability points for preparing material.', 'success');
      }
    } catch (err) {
      get().addToast('Error', 'Failed to toggle task', 'danger');
    }
  },

  // Add Custom Task
  addTask: async (title) => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.addTask(activeSession._id, title);
      set((state) => ({
        activeSession: {
          ...state.activeSession,
          tasks: res.data.tasks
        }
      }));
      get().addToast('Task Added', `"${title}" added to shared checklist.`, 'info');
    } catch (err) {
      get().addToast('Error', 'Failed to add task', 'danger');
    }
  },

  // Checkin to Session
  checkinSession: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.checkin(activeSession._id);
      if (res.data.newScore) {
        set((state) => ({
          reliability: { ...state.reliability, score: res.data.newScore }
        }));
      }
      get().addToast('🎉 Check-in Verified!', '+5 Reliability points awarded.', 'success');
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Notice', err.response?.data?.message || 'Check-in failed', 'info');
    }
  },

  // Cancel Session
  cancelSession: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.cancel(activeSession._id);
      if (res.data.newScore) {
        set((state) => ({
          reliability: { ...state.reliability, score: res.data.newScore }
        }));
      }
      get().addToast(
        res.data.penaltyApplied ? 'Cancellation Penalty' : 'Session Cancelled',
        res.data.message,
        res.data.penaltyApplied ? 'danger' : 'info'
      );
      get().closeCancelModal();
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Error', 'Failed to cancel session', 'danger');
    }
  },

  // Create Study Session / Invite
  sendInvite: async (candidateId, proposedSlot, note) => {
    try {
      const { user } = get();
      const res = await sessionAPI.createSession({
        partnerId: candidateId,
        subject: user?.subject || 'Data Structures',
        slot: proposedSlot,
        title: `${user?.subject || 'CS 301'} Study Sprint`
      });

      set({ activeSession: res.data });
      get().closeInviteModal();
      get().addToast('Study Invite Sent!', 'Collaboration room initialized with shared checklist & Pomodoro timer.', 'success');
      set({ activeTab: 'collab' });
    } catch (err) {
      get().addToast('Error', 'Failed to send invite', 'danger');
    }
  }
}));
