/**
 * NOVA AI — Cyber Security Assistant View
 * Defensive cybersecurity education & interactive online safety checklist.
 */

import { state, incrementStat } from '../state.js';
import { sendChatMessage } from '../api.js';
import { renderMarkdown, escapeHtml } from '../markdown.js';
import { setAvatarState } from '../avatar.js';

const TOPICS = [
  'Phishing & Social Engineering',
  'Strong Passwords & MFA',
  'Safe Public Wi-Fi Habits',
  'HTTPS, TLS & Encryption',
  'Privacy & Browser Settings',
  'Malware & Safe Downloads',
];

const SAFETY_CHECKLIST = [
  'Use unique, long passphrases stored in a reputable password manager.',
  'Enable Multi-Factor Authentication (MFA) on email, banking, and GitHub.',
  'Verify sender email domains and URLs before clicking unexpected links.',
  'Keep your OS, browser, and mobile apps updated with security patches.',
  'Avoid signing into sensitive accounts on unencrypted public Wi-Fi.',
  'Back up important college projects regularly (cloud + offline copy).',
];

const CHECKLIST_KEY = 'nova_cyber_checklist_v1';

function loadChecked() {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '[]');
  } catch {
    return [];
  }
}

export function renderCyberView(container, ctx) {
  let selectedTopic = TOPICS[0];
  let checked = loadChecked();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Cyber Security Assistant</h1>
        <p>Learn foundational cybersecurity concepts and practice everyday online safety habits.</p>
      </div>
      <span class="mini-pill is-ok">Educational &amp; Defensive Only</span>
    </div>

    <div class="split-layout">
      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="card" style="display:flex;flex-direction:column;gap:14px">
          <h2 class="card-title">Ask a Safety or Security Question</h2>
          <div>
            <label class="field-label">Choose a Topic</label>
            <div class="tab-pills" id="cyberTopics">
              ${TOPICS.map(
                (t) => `<button type="button" class="tab-pill ${t === selectedTopic ? 'is-active' : ''}" data-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`
              ).join('')}
            </div>
          </div>

          <form id="cyberForm" style="display:flex;flex-direction:column;gap:12px">
            <div>
              <label class="field-label" for="cyberInput">Your Question</label>
              <textarea class="textarea" id="cyberInput" placeholder="e.g., How can I tell if an internship email is a phishing scam?"></textarea>
            </div>
            <button type="submit" class="btn btn-primary" id="cyberSubmitBtn">Get Safety Guidance</button>
          </form>
        </section>

        <section class="card" style="display:flex;flex-direction:column;gap:10px">
          <div class="card-title-row" style="margin-bottom:4px">
            <h2 class="card-title">Student Cyber Hygiene Checklist</h2>
            <span class="mini-pill" id="cyberScore">${checked.length}/${SAFETY_CHECKLIST.length}</span>
          </div>
          ${SAFETY_CHECKLIST.map(
            (item, idx) => `
            <label class="checklist-item">
              <input type="checkbox" data-check-idx="${idx}" ${checked.includes(idx) ? 'checked' : ''} />
              <span>${escapeHtml(item)}</span>
            </label>
          `
          ).join('')}
        </section>
      </div>

      <section class="card result-panel">
        <div class="card-title-row">
          <h2 class="card-title">Security Explanation &amp; Guidance</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="cyberCopyBtn" disabled>Copy</button>
        </div>
        <div id="cyberResult" style="color:var(--text-secondary);font-size:0.9rem">
          Pick a cybersecurity topic or ask a question about staying safe online. NOVA explains concepts clearly and gives practical defensive steps.
        </div>
      </section>
    </div>
  `;

  const input = container.querySelector('#cyberInput');
  const resultEl = container.querySelector('#cyberResult');
  const submitBtn = container.querySelector('#cyberSubmitBtn');
  const copyBtn = container.querySelector('#cyberCopyBtn');
  const scoreEl = container.querySelector('#cyberScore');
  let latestOutput = '';

  let lastPrefill = '';
  container.querySelectorAll('#cyberTopics .tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTopic = btn.dataset.topic;
      container.querySelectorAll('#cyberTopics .tab-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
      const cur = input.value.trim();
      if (!cur || cur === lastPrefill) {
        lastPrefill = `Explain ${selectedTopic} clearly and give me a practical safety checklist.`;
        input.value = lastPrefill;
      }
    });
  });

  container.querySelectorAll('[data-check-idx]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.dataset.checkIdx);
      if (cb.checked && !checked.includes(idx)) checked.push(idx);
      if (!cb.checked) checked = checked.filter((i) => i !== idx);
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
      scoreEl.textContent = `${checked.length}/${SAFETY_CHECKLIST.length}`;
    });
  });

  container.querySelector('#cyberForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) {
      ctx.toast('Enter a cybersecurity question first.', 'warn');
      input.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Analyzing...';
    copyBtn.disabled = true;
    setAvatarState('thinking');
    resultEl.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div><span style="margin-left:8px">Preparing defensive guidance...</span>`;

    try {
      const data = await sendChatMessage({
        message: q,
        mode: 'cyber',
        cyberTopic: selectedTopic,
        customInstruction: state.prefs.customInstruction,
      });
      latestOutput = data.reply;
      resultEl.style.color = 'var(--text-primary)';
      resultEl.innerHTML = renderMarkdown(data.reply);
      copyBtn.disabled = false;
      incrementStat('cyberChecks');
      setAvatarState('idle');
    } catch (err) {
      setAvatarState('idle');
      resultEl.innerHTML = `<div class="alert is-err">${escapeHtml(err.message)}</div>`;
      ctx.toast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Get Safety Guidance';
    }
  });

  copyBtn.addEventListener('click', async () => {
    if (!latestOutput) return;
    await navigator.clipboard.writeText(latestOutput);
    ctx.toast('Guidance copied to clipboard.', 'success');
  });
}
