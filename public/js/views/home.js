/**
 * NOVA AI — Home Dashboard View
 */

import { state, getGoalPercent, getTotalActionsToday } from '../state.js';
import { renderAvatarMarkup } from '../avatar.js';
import { escapeHtml } from '../markdown.js';

const TIPS = [
  'Use the Voice Assistant to ask questions hands-free and hear NOVA speak back with lip-sync animation.',
  'In Study Assistant, pick "Study Notes" mode to generate structured, exam-ready revision sheets instantly.',
  'Code Helper supports Python, Java, HTML, CSS, and JavaScript — paste code to debug or optimize it.',
  'Stay safer online: visit Cyber Security to practice spotting phishing emails and run a hygiene checklist.',
];

let activeTipIndex = 0;
let tipTimer = null;

export function renderHomeView(container, ctx) {
  if (tipTimer) clearInterval(tipTimer);

  const percent = getGoalPercent();
  const totalToday = getTotalActionsToday();
  const goal = Math.max(1, Number(state.prefs.dailyGoal) || 10);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  const statusPillClass = !state.aiStatus.online
    ? 'mini-pill is-warn'
    : state.aiStatus.configured
      ? 'mini-pill is-ok'
      : 'mini-pill is-warn';
  const statusText = !state.aiStatus.online
    ? 'Server offline'
    : state.aiStatus.configured
      ? `AI Ready · ${state.aiStatus.provider === 'gemini' ? 'Gemini' : state.aiStatus.provider === 'nvidia' ? 'NVIDIA NIM' : 'OpenAI'}`
      : 'Setup API key in .env';

  container.innerHTML = `
    <div class="dashboard-grid">
      <div class="dashboard-primary">
        <!-- Hero Welcome Card -->
        <section class="hero-card">
          <div class="hero-top">
            <div>
              <div class="hero-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>
                Personal AI Assistant
              </div>
              <h1 class="hero-title">Hello! Welcome to <span>NOVA AI</span></h1>
              <p class="hero-subtitle">Your smart, calm companion for learning, coding, voice conversation, and online safety — ready whenever you are.</p>
              <div class="hero-meta-row">
                <span class="${statusPillClass}">${escapeHtml(statusText)}</span>
                <span class="mini-pill">Web Speech Ready</span>
              </div>
            </div>
            <div>
              ${renderAvatarMarkup({ size: 'md', showStatus: true })}
            </div>
          </div>

          <form class="prompt-bar" id="heroPromptForm">
            <svg class="prompt-spark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.3 6.9L21 11.2l-6.7 2.3L12 20.4l-2.3-6.9L3 11.2l6.7-2.3z"/>
            </svg>
            <input type="text" id="heroPromptInput" placeholder="Ask me anything..." autocomplete="off" aria-label="Ask NOVA AI anything" />
            <button type="button" class="prompt-action-btn prompt-mic-btn" id="heroMicBtn" title="Speak with NOVA AI" aria-label="Open Voice Assistant">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/></svg>
            </button>
            <button type="submit" class="prompt-action-btn prompt-send-btn" title="Send to AI Chat" aria-label="Send prompt">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </form>
        </section>

        <!-- Explore Feature Cards -->
        <section>
          <h2 class="section-heading">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Explore Features
          </h2>
          <div class="feature-grid">
            <button type="button" class="feature-card" data-go="chat">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </div>
              <h3>AI Chat</h3>
              <p>Ask questions with real AI responses and chat history.</p>
              <span class="feature-arrow">&rarr;</span>
            </button>
            <button type="button" class="feature-card" data-go="voice">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/></svg>
              </div>
              <h3>Voice Assistant</h3>
              <p>Talk naturally with speech-to-text &amp; avatar voice.</p>
              <span class="feature-arrow">&rarr;</span>
            </button>
            <button type="button" class="feature-card" data-go="study">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m22 10-10-5L2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
              </div>
              <h3>Study Assistant</h3>
              <p>Explain concepts, generate notes &amp; quick quizzes.</p>
              <span class="feature-arrow">&rarr;</span>
            </button>
            <button type="button" class="feature-card" data-go="code">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
              </div>
              <h3>Code Helper</h3>
              <p>Python, Java, HTML, CSS &amp; JavaScript guidance.</p>
              <span class="feature-arrow">&rarr;</span>
            </button>
            <button type="button" class="feature-card" data-go="cyber">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <h3>Cyber Security</h3>
              <p>Learn core concepts &amp; online safety habits.</p>
              <span class="feature-arrow">&rarr;</span>
            </button>
          </div>
        </section>

        <!-- Did You Know Rotating Banner -->
        <section class="tip-banner" aria-live="polite">
          <div class="tip-main">
            <div class="tip-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>
            </div>
            <div>
              <strong>Did you know?</strong>
              <span id="novaTipText">${escapeHtml(TIPS[activeTipIndex])}</span>
            </div>
          </div>
          <div class="tip-dots" id="novaTipDots">
            ${TIPS.map(
              (_, i) =>
                `<button type="button" class="tip-dot ${i === activeTipIndex ? 'is-active' : ''}" data-tip="${i}" aria-label="Show tip ${i + 1}"></button>`
            ).join('')}
          </div>
        </section>
      </div>

      <!-- Right Column -->
      <aside class="dashboard-side">
        <section class="card">
          <div class="card-title-row">
            <h2 class="card-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-soft)" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              Quick Actions
            </h2>
          </div>
          <div class="quick-grid">
            <button type="button" class="quick-btn" data-go="chat">
              <span class="quick-btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </span>
              <span>Start Chat</span>
            </button>
            <button type="button" class="quick-btn" data-go="voice">
              <span class="quick-btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/></svg>
              </span>
              <span>Voice Mode</span>
            </button>
            <button type="button" class="quick-btn" data-go="code">
              <span class="quick-btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
              </span>
              <span>Code Helper</span>
            </button>
            <button type="button" class="quick-btn" data-go="study">
              <span class="quick-btn-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m22 10-10-5L2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
              </span>
              <span>Study Buddy</span>
            </button>
          </div>
        </section>

        <section class="card">
          <div class="card-title-row">
            <h2 class="card-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-soft)" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              Your Progress
            </h2>
            <button type="button" class="card-link-btn" data-go="projects">Projects &rarr;</button>
          </div>
          <div class="progress-body">
            <div class="progress-ring-wrap">
              <svg viewBox="0 0 84 84">
                <circle class="ring-track" cx="42" cy="42" r="${radius}" />
                <circle class="ring-fill" cx="42" cy="42" r="${radius}"
                  stroke-dasharray="${circumference.toFixed(2)}"
                  stroke-dashoffset="${dashOffset.toFixed(2)}" />
              </svg>
              <div class="ring-label">${percent}%</div>
            </div>
            <div class="progress-info">
              <h4>Daily Learning Goal</h4>
              <p>${totalToday} of ${goal} AI interactions today</p>
              <div class="progress-bar-track">
                <div class="progress-bar-fill" style="width:${percent}%"></div>
              </div>
            </div>
          </div>
          <div class="stat-mini-list">
            <div class="stat-mini">
              <strong>${state.stats.messagesSent + state.stats.voiceQueries}</strong>
              <span>Chats &amp; Voice</span>
            </div>
            <div class="stat-mini">
              <strong>${state.stats.studyNotes + state.stats.codeHelps}</strong>
              <span>Study &amp; Code</span>
            </div>
          </div>
        </section>
      </aside>
    </div>
  `;

  // Wire hero prompt form
  const form = container.querySelector('#heroPromptForm');
  const input = container.querySelector('#heroPromptInput');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) {
      input.focus();
      ctx.toast('Type a question first to chat with NOVA AI.', 'warn');
      return;
    }
    state.pendingPrompt = text;
    ctx.navigate('chat');
  });

  container.querySelector('#heroMicBtn').addEventListener('click', () => {
    ctx.navigate('voice');
  });

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.go));
  });

  const tipText = container.querySelector('#novaTipText');
  const dots = container.querySelectorAll('.tip-dot');
  const setTip = (idx) => {
    activeTipIndex = idx % TIPS.length;
    if (tipText) tipText.textContent = TIPS[activeTipIndex];
    dots.forEach((d, i) => d.classList.toggle('is-active', i === activeTipIndex));
  };
  dots.forEach((d) => {
    d.addEventListener('click', () => setTip(Number(d.dataset.tip)));
  });
  tipTimer = setInterval(() => {
    if (!container.isConnected) {
      clearInterval(tipTimer);
      return;
    }
    setTip(activeTipIndex + 1);
  }, 6500);
}
