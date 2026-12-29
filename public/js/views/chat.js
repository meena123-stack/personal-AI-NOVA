/**
 * NOVA AI — AI Chat Assistant View
 */

import { state, saveState, incrementStat } from '../state.js';
import { sendChatMessage } from '../api.js';
import { renderMarkdown, escapeHtml } from '../markdown.js';
import { setAvatarState, renderAvatarMarkup } from '../avatar.js';
import { speakText, stopSpeaking } from '../voice.js';

const STARTERS = [
  'Explain how REST APIs work simply',
  'Give me a 5-day exam study plan',
  'Difference between Python list and tuple',
  'Top 5 online safety tips for students',
];

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function renderChatView(container, ctx) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>AI Chat Assistant</h1>
        <p>Ask anything — NOVA connects securely to your backend AI provider and saves history locally.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-secondary btn-sm" id="stopChatVoiceBtn">Stop Voice</button>
        <button type="button" class="btn btn-danger btn-sm" id="clearChatBtn">Clear Chat</button>
      </div>
    </div>

    ${
      state.aiStatus.online && !state.aiStatus.configured
        ? `<div class="alert is-warn" style="margin-bottom:16px">
            <strong>API Key Required:</strong> ${escapeHtml(state.aiStatus.message)}
            <button type="button" class="card-link-btn" id="openSettingsHint" style="margin-left:8px">View Setup &rarr;</button>
           </div>`
        : ''
    }

    <div class="chat-layout">
      <section class="card chat-card">
        <div class="chat-header">
          <div style="display:flex;align-items:center;gap:12px">
            ${renderAvatarMarkup({ size: 'sm', showStatus: false })}
            <div>
              <strong style="display:block;font-size:0.94rem">NOVA AI</strong>
              <span style="font-size:0.76rem;color:var(--text-secondary)" id="chatSubStatus">
                ${state.aiStatus.configured ? `Connected (${escapeHtml(state.aiStatus.provider)})` : 'Waiting for API key'}
              </span>
            </div>
          </div>
          <span class="mini-pill">${state.chatHistory.length} messages</span>
        </div>

        <div class="chat-messages" id="chatMessages"></div>

        <form class="chat-composer" id="chatForm">
          <textarea id="chatInput" rows="1" placeholder="Type your question here... (Shift+Enter for new line)"></textarea>
          <button type="submit" class="btn btn-primary" id="chatSendBtn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            Send
          </button>
        </form>
      </section>

      <aside class="card" style="display:flex;flex-direction:column;gap:14px">
        <div style="text-align:center">
          ${renderAvatarMarkup({ size: 'md', showStatus: true })}
        </div>
        <div>
          <h3 class="card-title" style="margin-bottom:8px">Recent Prompts</h3>
          <div class="history-list" id="recentPromptsList"></div>
        </div>
      </aside>
    </div>
  `;

  const messagesEl = container.querySelector('#chatMessages');
  const form = container.querySelector('#chatForm');
  const input = container.querySelector('#chatInput');
  const sendBtn = container.querySelector('#chatSendBtn');
  const recentEl = container.querySelector('#recentPromptsList');

  let isBusy = false;

  const setupHintBtn = container.querySelector('#openSettingsHint');
  if (setupHintBtn) setupHintBtn.addEventListener('click', () => ctx.navigate('settings'));

  const renderHistorySidebar = () => {
    const userMsgs = state.chatHistory.filter((m) => m.role === 'user').slice(-8).reverse();
    if (!userMsgs.length) {
      recentEl.innerHTML = `<div style="font-size:0.8rem;color:var(--text-muted)">Your sent prompts will appear here.</div>`;
      return;
    }
    recentEl.innerHTML = userMsgs
      .map((m) => `<div class="history-item" title="${escapeHtml(m.content)}">${escapeHtml(m.content)}</div>`)
      .join('');
  };

  const renderMessages = () => {
    if (!state.chatHistory.length && !isBusy) {
      messagesEl.innerHTML = `
        <div class="chat-empty">
          <h3>Hello! How can I help you today?</h3>
          <p>Start a conversation with NOVA AI. Try one of these quick prompts or type your own question below.</p>
          <div class="chip-row">
            ${STARTERS.map((s) => `<button type="button" class="chip-btn" data-starter="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('')}
          </div>
        </div>
      `;
      messagesEl.querySelectorAll('[data-starter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          input.value = btn.dataset.starter;
          handleSend();
        });
      });
      renderHistorySidebar();
      return;
    }

    const html = state.chatHistory
      .map((msg, idx) => {
        const isUser = msg.role === 'user';
        const isErr = Boolean(msg.isError);
        const avatar = isUser
          ? `<div class="msg-avatar">YOU</div>`
          : `<div class="msg-avatar"><img src="/assets/avatar-idle.jpg" alt="NOVA" /></div>`;
        const body = isUser ? `<p style="margin:0;white-space:pre-wrap">${escapeHtml(msg.content)}</p>` : renderMarkdown(msg.content);
        const actions = !isUser && !isErr
          ? `<button type="button" class="msg-action" data-speak-idx="${idx}">Speak</button>
             <button type="button" class="msg-action" data-copy-idx="${idx}">Copy</button>`
          : '';
        return `
          <div class="msg-row ${isUser ? 'is-user' : 'is-assistant'} ${isErr ? 'is-error' : ''}">
            ${avatar}
            <div style="min-width:0">
              <div class="msg-bubble">${body}</div>
              <div class="msg-meta">
                <span>${formatTime(msg.timestamp)}</span>
                ${actions}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    messagesEl.innerHTML = html;

    if (isBusy) {
      const loader = document.createElement('div');
      loader.className = 'msg-row is-assistant';
      loader.innerHTML = `
        <div class="msg-avatar"><img src="/assets/avatar-idle.jpg" alt="NOVA" /></div>
        <div class="msg-bubble">
          <div class="typing-indicator" aria-label="NOVA AI is thinking">
            <span></span><span></span><span></span>
          </div>
        </div>
      `;
      messagesEl.appendChild(loader);
    }

    // Wire speak / copy / code-copy actions
    messagesEl.querySelectorAll('[data-speak-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const msg = state.chatHistory[Number(btn.dataset.speakIdx)];
        if (msg) speakText(msg.content);
      });
    });
    messagesEl.querySelectorAll('[data-copy-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = state.chatHistory[Number(btn.dataset.copyIdx)];
        if (!msg) return;
        await navigator.clipboard.writeText(msg.content);
        ctx.toast('Response copied to clipboard.', 'success');
      });
    });
    messagesEl.querySelectorAll('.copy-code-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.closest('.code-block-wrap')?.querySelector('code')?.textContent || '';
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
      });
    });

    messagesEl.scrollTop = messagesEl.scrollHeight;
    renderHistorySidebar();
  };

  async function handleSend() {
    if (isBusy) return;
    const text = input.value.trim();
    if (!text) return;

    const historyForApi = state.chatHistory
      .filter((m) => !m.isError)
      .slice(-14)
      .map((m) => ({ role: m.role, content: m.content }));

    state.chatHistory.push({
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    });
    input.value = '';
    input.style.height = 'auto';
    isBusy = true;
    sendBtn.disabled = true;
    setAvatarState('thinking');
    saveState();
    renderMessages();

    try {
      const data = await sendChatMessage({
        message: text,
        history: historyForApi,
        mode: 'general',
        customInstruction: state.prefs.customInstruction,
      });
      state.chatHistory.push({
        role: 'assistant',
        content: data.reply,
        provider: data.provider,
        model: data.model,
        timestamp: data.timestamp || new Date().toISOString(),
      });
      incrementStat('messagesSent');
      saveState();
      setAvatarState('idle');
    } catch (err) {
      state.chatHistory.push({
        role: 'assistant',
        content: err.message || 'Unable to reach NOVA AI backend.',
        isError: true,
        timestamp: new Date().toISOString(),
      });
      saveState();
      setAvatarState('idle');
      ctx.toast(err.message || 'AI request failed.', 'error');
    } finally {
      isBusy = false;
      sendBtn.disabled = false;
      renderMessages();
      input.focus();
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(140, input.scrollHeight)}px`;
  });

  container.querySelector('#stopChatVoiceBtn').addEventListener('click', () => {
    stopSpeaking();
    ctx.toast('Voice playback stopped.');
  });

  container.querySelector('#clearChatBtn').addEventListener('click', () => {
    stopSpeaking();
    state.chatHistory = [];
    saveState();
    renderMessages();
    ctx.toast('Chat history cleared.');
  });

  renderMessages();

  // If navigated from Home hero prompt bar, auto-send
  if (state.pendingPrompt) {
    const prompt = state.pendingPrompt;
    state.pendingPrompt = null;
    input.value = prompt;
    handleSend();
  }
}
