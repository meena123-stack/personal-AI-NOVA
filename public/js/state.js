/**
 * NOVA AI — Client-side State & Persistent Preferences
 */

const STORAGE_KEY = 'nova_ai_state_v1';

const DEFAULT_PREFS = {
  userName: 'Student',
  theme: 'navy',
  autoSpeak: true,
  speechRate: 1.0,
  speechPitch: 1.04,
  preferredVoice: '',
  dailyGoal: 10,
  customInstruction: '',
};

const DEFAULT_STATS = {
  messagesSent: 0,
  voiceQueries: 0,
  studyNotes: 0,
  codeHelps: 0,
  cyberChecks: 0,
  lastDate: new Date().toISOString().slice(0, 10),
};

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const saved = loadPersisted();
const today = new Date().toISOString().slice(0, 10);

export const state = {
  currentView: 'home',
  aiStatus: {
    online: false,
    configured: false,
    provider: 'none',
    model: null,
    message: 'Checking backend status...',
  },
  avatarState: 'idle', // idle | listening | thinking | speaking
  prefs: { ...DEFAULT_PREFS, ...(saved.prefs || {}) },
  stats:
    saved.stats && saved.stats.lastDate === today
      ? { ...DEFAULT_STATS, ...saved.stats }
      : { ...DEFAULT_STATS, lastDate: today },
  chatHistory: Array.isArray(saved.chatHistory) ? saved.chatHistory.slice(-40) : [],
  voiceHistory: Array.isArray(saved.voiceHistory) ? saved.voiceHistory.slice(-20) : [],
  pendingPrompt: null,
  projects: [],
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(event = 'change') {
  listeners.forEach((fn) => {
    try {
      fn(event, state);
    } catch (err) {
      console.error('State listener error:', err);
    }
  });
}

export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        prefs: state.prefs,
        stats: state.stats,
        chatHistory: state.chatHistory.slice(-40),
        voiceHistory: state.voiceHistory.slice(-20),
      })
    );
  } catch {
    // Ignore storage quota failures gracefully
  }
}

export function updatePrefs(patch) {
  state.prefs = { ...state.prefs, ...patch };
  document.documentElement.dataset.theme = state.prefs.theme === 'charcoal' ? 'charcoal' : 'navy';
  saveState();
  notify('prefs');
}

export function incrementStat(key) {
  if (key in state.stats && typeof state.stats[key] === 'number') {
    state.stats[key] += 1;
    saveState();
    notify('stats');
  }
}

export function getTotalActionsToday() {
  return (
    state.stats.messagesSent +
    state.stats.voiceQueries +
    state.stats.studyNotes +
    state.stats.codeHelps +
    state.stats.cyberChecks
  );
}

export function getGoalPercent() {
  const goal = Math.max(1, Number(state.prefs.dailyGoal) || 10);
  return Math.min(100, Math.round((getTotalActionsToday() / goal) * 100));
}

export function resetAllLocalData() {
  state.chatHistory = [];
  state.voiceHistory = [];
  state.stats = { ...DEFAULT_STATS, lastDate: new Date().toISOString().slice(0, 10) };
  saveState();
  notify('reset');
}
