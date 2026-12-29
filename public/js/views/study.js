/**
 * NOVA AI — Study Assistant View
 */

import { state, incrementStat } from '../state.js';
import { sendChatMessage } from '../api.js';
import { renderMarkdown, escapeHtml } from '../markdown.js';
import { setAvatarState } from '../avatar.js';
import { speakText } from '../voice.js';

const STUDY_ACTIONS = [
  { id: 'explain', label: 'Explain Concept' },
  { id: 'notes', label: 'Study Notes' },
  { id: 'eli5', label: 'Simple Analogy' },
  { id: 'quiz', label: 'Practice Quiz' },
];

const QUICK_TOPICS = [
  'Operating System Deadlocks',
  'Normalization in DBMS (1NF–3NF)',
  'Time & Space Complexity (Big O)',
  'OSI 7-Layer Network Model',
];

export function renderStudyView(container, ctx) {
  let selectedAction = 'notes';
  let latestOutput = '';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Study Assistant</h1>
        <p>Understand technical concepts, solve programming doubts, and generate structured exam-ready study notes.</p>
      </div>
    </div>

    <div class="split-layout">
      <section class="card" style="display:flex;flex-direction:column;gap:14px">
        <div>
          <label class="field-label">Select Mode</label>
          <div class="tab-pills" id="studyModeTabs">
            ${STUDY_ACTIONS.map(
              (a) => `<button type="button" class="tab-pill ${a.id === selectedAction ? 'is-active' : ''}" data-action="${a.id}">${a.label}</button>`
            ).join('')}
          </div>
        </div>

        <form id="studyForm" style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label class="field-label" for="studyTopicInput">Topic or Programming Question</label>
            <textarea class="textarea" id="studyTopicInput" placeholder="e.g., Explain recursion in Python with a step-by-step trace and exam notes..."></textarea>
          </div>

          <div>
            <label class="field-label">Quick Topic Ideas</label>
            <div class="chip-row" style="justify-content:flex-start">
              ${QUICK_TOPICS.map((t) => `<button type="button" class="chip-btn" data-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
            </div>
          </div>

          <button type="submit" class="btn btn-primary" id="studySubmitBtn">Generate with NOVA AI</button>
        </form>
      </section>

      <section class="card result-panel">
        <div class="card-title-row">
          <h2 class="card-title">Study Output</h2>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-secondary btn-sm" id="studySpeakBtn" disabled>Read Aloud</button>
            <button type="button" class="btn btn-secondary btn-sm" id="studyCopyBtn" disabled>Copy</button>
          </div>
        </div>
        <div id="studyResult" style="color:var(--text-secondary);font-size:0.9rem">
          Choose a mode, enter a topic or question, and NOVA will generate clear explanations or revision notes here.
        </div>
      </section>
    </div>
  `;

  const resultEl = container.querySelector('#studyResult');
  const topicInput = container.querySelector('#studyTopicInput');
  const submitBtn = container.querySelector('#studySubmitBtn');
  const copyBtn = container.querySelector('#studyCopyBtn');
  const speakBtn = container.querySelector('#studySpeakBtn');

  container.querySelectorAll('#studyModeTabs .tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAction = btn.dataset.action;
      container.querySelectorAll('#studyModeTabs .tab-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  container.querySelectorAll('[data-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      topicInput.value = btn.dataset.topic;
      topicInput.focus();
    });
  });

  container.querySelector('#studyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const prompt = topicInput.value.trim();
    if (!prompt) {
      ctx.toast('Please enter a topic or question.', 'warn');
      topicInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Generating...';
    copyBtn.disabled = true;
    speakBtn.disabled = true;
    setAvatarState('thinking');
    resultEl.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div><span style="margin-left:8px">Preparing your study material...</span>`;

    try {
      const data = await sendChatMessage({
        message: prompt,
        mode: 'study',
        studyAction: selectedAction,
        customInstruction: state.prefs.customInstruction,
      });
      latestOutput = data.reply;
      resultEl.style.color = 'var(--text-primary)';
      resultEl.innerHTML = renderMarkdown(data.reply);
      resultEl.querySelectorAll('.copy-code-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const code = btn.closest('.code-block-wrap')?.querySelector('code')?.textContent || '';
          await navigator.clipboard.writeText(code);
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
        });
      });
      copyBtn.disabled = false;
      speakBtn.disabled = false;
      incrementStat('studyNotes');
      setAvatarState('idle');
    } catch (err) {
      setAvatarState('idle');
      resultEl.innerHTML = `<div class="alert is-err">${escapeHtml(err.message)}</div>`;
      ctx.toast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Generate with NOVA AI';
    }
  });

  copyBtn.addEventListener('click', async () => {
    if (!latestOutput) return;
    await navigator.clipboard.writeText(latestOutput);
    ctx.toast('Study notes copied to clipboard.', 'success');
  });

  speakBtn.addEventListener('click', () => {
    if (latestOutput) speakText(latestOutput);
  });
}
