/**
 * NOVA AI — Main Application Bootstrap & Navigation Controller
 */

import { state, updatePrefs } from './state.js';
import { fetchHealth } from './api.js';
import { stopSpeaking, stopListening } from './voice.js';
import { renderHomeView } from './views/home.js';
import { renderChatView } from './views/chat.js';
import { renderVoiceView } from './views/voiceView.js';
import { renderStudyView } from './views/study.js';
import { renderCodeView } from './views/code.js';
import { renderCyberView } from './views/cyber.js';
import { renderProjectsView } from './views/projects.js';
import { renderSettingsView } from './views/settings.js';
import { renderAboutView } from './views/about.js';

const VIEWS = {
  home: { label: 'Home', desc: 'Dashboard, quick actions & prompt bar', render: renderHomeView },
  chat: { label: 'AI Chat', desc: 'Real AI conversation with history', render: renderChatView },
  voice: { label: 'Voice Assistant', desc: 'Talk with microphone & animated avatar', render: renderVoiceView },
  study: { label: 'Study Assistant', desc: 'Concept explanations, notes & quizzes', render: renderStudyView },
  code: { label: 'Code Helper', desc: 'Python, Java, HTML, CSS & JavaScript', render: renderCodeView },
  cyber: { label: 'Cyber Security', desc: 'Online safety & security concepts', render: renderCyberView },
  projects: { label: 'Projects', desc: 'Track your projects & ideas', render: renderProjectsView },
  settings: { label: 'Settings', desc: 'Voice, theme & backend status', render: renderSettingsView },
  about: { label: 'About', desc: 'Architecture & project overview', render: renderAboutView },
};

const viewContainer = document.getElementById('viewContainer');
const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const menuToggle = document.getElementById('menuToggle');
const aiStatusPill = document.getElementById('aiStatusPill');
const aiStatusLabel = document.getElementById('aiStatusLabel');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const quickVoiceBtn = document.getElementById('quickVoiceBtn');
const searchInput = document.getElementById('globalSearch');
const searchDropdown = document.getElementById('searchDropdown');
const toastContainer = document.getElementById('toastContainer');

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast is-${type}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 200ms ease';
    setTimeout(() => el.remove(), 220);
  }, 3600);
}

function closeMobileSidebar() {
  sidebar.classList.remove('is-open');
  sidebarBackdrop.classList.remove('is-open');
}

function updateStatusBadge() {
  aiStatusPill.classList.remove('is-ready', 'is-offline');
  if (!state.aiStatus.online) {
    aiStatusPill.classList.add('is-offline');
    aiStatusLabel.textContent = 'Offline';
  } else if (state.aiStatus.configured) {
    aiStatusPill.classList.add('is-ready');
    aiStatusLabel.textContent = 'Online';
  } else {
    aiStatusLabel.textContent = 'Setup Key';
  }
  aiStatusPill.title = state.aiStatus.message || 'Check backend status';
}

async function refreshHealth() {
  try {
    const data = await fetchHealth();
    state.aiStatus = {
      online: true,
      configured: Boolean(data?.ai?.configured),
      provider: data?.ai?.provider || 'none',
      model: data?.ai?.model || null,
      message: data?.ai?.message || 'Backend online.',
    };
  } catch {
    state.aiStatus = {
      online: false,
      configured: false,
      provider: 'none',
      model: null,
      message: 'Backend server unreachable. Run "npm start" in the project folder.',
    };
  }
  updateStatusBadge();
}

const ctx = {
  navigate,
  toast,
  refreshHealth,
};

function navigate(viewKey, { updateHash = true } = {}) {
  const target = VIEWS[viewKey] ? viewKey : 'home';
  if (state.currentView !== target) {
    stopListening();
    if (state.currentView === 'voice') stopSpeaking();
  }
  state.currentView = target;

  if (updateHash && window.location.hash !== `#${target}`) {
    window.location.hash = target;
  }

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === target && btn.classList.contains('nav-item'));
  });

  // Trigger clean view fade transition
  viewContainer.style.animation = 'none';
  void viewContainer.offsetWidth;
  viewContainer.style.animation = '';

  VIEWS[target].render(viewContainer, ctx);
  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

// Wire navigation buttons
document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.nav));
});

// Mobile menu drawer
menuToggle.addEventListener('click', () => {
  sidebar.classList.toggle('is-open');
  sidebarBackdrop.classList.toggle('is-open');
});
sidebarBackdrop.addEventListener('click', closeMobileSidebar);

// Top bar actions
themeToggleBtn.addEventListener('click', () => {
  const next = state.prefs.theme === 'charcoal' ? 'navy' : 'charcoal';
  updatePrefs({ theme: next });
  toast(`Switched to ${next === 'navy' ? 'Deep Dark Navy' : 'Midnight Charcoal'} surface.`);
});

quickVoiceBtn.addEventListener('click', () => navigate('voice'));

aiStatusPill.addEventListener('click', async () => {
  await refreshHealth();
  toast(state.aiStatus.message, state.aiStatus.configured ? 'success' : 'warn');
});

// Global search quick jump
function renderSearchResults(query) {
  const q = query.trim().toLowerCase();
  if (!q) {
    searchDropdown.classList.remove('is-open');
    return;
  }
  const matches = Object.entries(VIEWS).filter(
    ([key, v]) =>
      key.includes(q) ||
      v.label.toLowerCase().includes(q) ||
      v.desc.toLowerCase().includes(q)
  );
  if (!matches.length) {
    searchDropdown.innerHTML = `<div class="search-result" style="color:var(--text-muted)">No matching section — press Enter to ask AI Chat</div>`;
  } else {
    searchDropdown.innerHTML = matches
      .map(
        ([key, v]) =>
          `<button type="button" class="search-result" data-search-go="${key}"><span>${v.label}</span><small>${v.desc}</small></button>`
      )
      .join('');
    searchDropdown.querySelectorAll('[data-search-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        searchInput.value = '';
        searchDropdown.classList.remove('is-open');
        navigate(btn.dataset.searchGo);
      });
    });
  }
  searchDropdown.classList.add('is-open');
}

searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const val = searchInput.value.trim();
    if (!val) return;
    const firstBtn = searchDropdown.querySelector('[data-search-go]');
    searchInput.value = '';
    searchDropdown.classList.remove('is-open');
    if (firstBtn) {
      navigate(firstBtn.dataset.searchGo);
    } else {
      state.pendingPrompt = val;
      navigate('chat');
    }
  } else if (e.key === 'Escape') {
    searchDropdown.classList.remove('is-open');
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) {
    searchDropdown.classList.remove('is-open');
  }
});

window.addEventListener('hashchange', () => {
  const hash = window.location.hash.replace('#', '');
  if (hash && VIEWS[hash] && hash !== state.currentView) {
    navigate(hash, { updateHash: false });
  }
});

// Initialize app
(async function init() {
  document.documentElement.dataset.theme = state.prefs.theme === 'charcoal' ? 'charcoal' : 'navy';
  const initialHash = window.location.hash.replace('#', '');
  navigate(VIEWS[initialHash] ? initialHash : 'home', { updateHash: false });
  await refreshHealth();
  if (state.currentView === 'home') {
    renderHomeView(viewContainer, ctx);
  }
})();
