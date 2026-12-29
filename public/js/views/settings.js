/**
 * NOVA AI — Settings View
 */

import { state, updatePrefs, resetAllLocalData } from '../state.js';
import { getAvailableVoices, speakText } from '../voice.js';
import { escapeHtml } from '../markdown.js';

export function renderSettingsView(container, ctx) {
  const voices = getAvailableVoices().filter((v) => v.lang.startsWith('en'));

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Settings</h1>
        <p>Customize voice playback, appearance, daily goal, and inspect secure backend AI configuration.</p>
      </div>
    </div>

    <div class="settings-grid">
      <!-- Voice Settings -->
      <section class="card" style="display:flex;flex-direction:column;gap:12px">
        <h2 class="card-title">Voice &amp; Avatar Preferences</h2>
        <div class="setting-row">
          <div>
            <strong>Auto-Speak Voice Replies</strong>
            <div style="font-size:0.78rem;color:var(--text-secondary)">Automatically speak NOVA's answer in Voice Assistant</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="prefAutoSpeak" ${state.prefs.autoSpeak ? 'checked' : ''} />
            <span class="switch-slider"></span>
          </label>
        </div>

        <div>
          <label class="field-label" for="prefVoiceSelect">Browser Voice</label>
          <select class="select" id="prefVoiceSelect">
            <option value="">Auto (Recommended English Voice)</option>
            ${voices
              .map(
                (v) =>
                  `<option value="${escapeHtml(v.name)}" ${state.prefs.preferredVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
              )
              .join('')}
          </select>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div>
            <label class="field-label" for="prefRate">Speech Rate (<span id="rateVal">${state.prefs.speechRate}</span>x)</label>
            <input type="range" id="prefRate" min="0.7" max="1.4" step="0.05" value="${state.prefs.speechRate}" style="width:100%" />
          </div>
          <div>
            <label class="field-label" for="prefPitch">Speech Pitch (<span id="pitchVal">${state.prefs.speechPitch}</span>)</label>
            <input type="range" id="prefPitch" min="0.8" max="1.3" step="0.02" value="${state.prefs.speechPitch}" style="width:100%" />
          </div>
        </div>

        <button type="button" class="btn btn-secondary btn-sm" id="testVoiceBtn" style="align-self:flex-start">Test Voice Output</button>
      </section>

      <!-- Appearance & Personalization -->
      <section class="card" style="display:flex;flex-direction:column;gap:12px">
        <h2 class="card-title">Appearance &amp; Personalization</h2>

        <div>
          <label class="field-label" for="prefTheme">Dark Surface Theme</label>
          <select class="select" id="prefTheme">
            <option value="navy" ${state.prefs.theme === 'navy' ? 'selected' : ''}>Deep Dark Navy (Default)</option>
            <option value="charcoal" ${state.prefs.theme === 'charcoal' ? 'selected' : ''}>Midnight Charcoal</option>
          </select>
        </div>

        <div>
          <label class="field-label" for="prefGoal">Daily Learning Goal (interactions/day)</label>
          <input type="number" class="input" id="prefGoal" min="1" max="100" value="${state.prefs.dailyGoal}" />
        </div>

        <div>
          <label class="field-label" for="prefInstruction">Custom Assistant Style (Optional)</label>
          <textarea class="textarea" id="prefInstruction" style="min-height:70px" placeholder="e.g., Keep explanations beginner-friendly with concise bullet points.">${escapeHtml(state.prefs.customInstruction)}</textarea>
        </div>

        <button type="button" class="btn btn-primary btn-sm" id="savePrefsBtn" style="align-self:flex-start">Save Preferences</button>
      </section>

      <!-- Backend AI Status -->
      <section class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="card-title-row" style="margin-bottom:0">
          <h2 class="card-title">Backend AI Connection</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="recheckHealthBtn">Refresh Status</button>
        </div>
        <div class="alert ${state.aiStatus.configured ? 'is-ok' : 'is-warn'}">
          <strong>${state.aiStatus.configured ? 'Connected & Ready' : 'API Key Not Configured'}</strong><br/>
          ${escapeHtml(state.aiStatus.message)}
        </div>
        <div style="font-size:0.83rem;color:var(--text-secondary);line-height:1.6">
          API keys are kept strictly on the Node.js backend inside <code>.env</code> and are <strong>never</strong> exposed in the browser.
          To enable real AI responses:
          <ol style="margin:6px 0 0;padding-left:18px">
            <li>Copy <code>.env.example</code> to <code>.env</code></li>
            <li>Set <code>GEMINI_API_KEY</code> (Google AI Studio) or <code>OPENAI_API_KEY</code></li>
            <li>Restart the server with <code>npm start</code></li>
          </ol>
        </div>
      </section>

      <!-- Data Management -->
      <section class="card" style="display:flex;flex-direction:column;gap:12px">
        <h2 class="card-title">Local Data &amp; History</h2>
        <p style="margin:0;font-size:0.85rem;color:var(--text-secondary)">
          Chat history (${state.chatHistory.length} messages), voice logs (${state.voiceHistory.length} items), and daily progress stats are stored locally in your browser.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-danger btn-sm" id="resetDataBtn">Reset History &amp; Stats</button>
        </div>
      </section>
    </div>
  `;

  const autoSpeakEl = container.querySelector('#prefAutoSpeak');
  const voiceSelect = container.querySelector('#prefVoiceSelect');
  const rateEl = container.querySelector('#prefRate');
  const pitchEl = container.querySelector('#prefPitch');
  const themeEl = container.querySelector('#prefTheme');
  const goalEl = container.querySelector('#prefGoal');
  const instEl = container.querySelector('#prefInstruction');

  rateEl.addEventListener('input', () => {
    container.querySelector('#rateVal').textContent = rateEl.value;
    updatePrefs({ speechRate: Number(rateEl.value) });
  });
  pitchEl.addEventListener('input', () => {
    container.querySelector('#pitchVal').textContent = pitchEl.value;
    updatePrefs({ speechPitch: Number(pitchEl.value) });
  });
  autoSpeakEl.addEventListener('change', () => updatePrefs({ autoSpeak: autoSpeakEl.checked }));
  voiceSelect.addEventListener('change', () => updatePrefs({ preferredVoice: voiceSelect.value }));
  themeEl.addEventListener('change', () => updatePrefs({ theme: themeEl.value }));

  container.querySelector('#testVoiceBtn').addEventListener('click', () => {
    speakText('Hello! Welcome to NOVA AI. Your voice assistant is working clearly.');
  });

  container.querySelector('#savePrefsBtn').addEventListener('click', () => {
    updatePrefs({
      theme: themeEl.value,
      dailyGoal: Math.max(1, Math.min(100, Number(goalEl.value) || 10)),
      customInstruction: instEl.value.trim().slice(0, 400),
    });
    ctx.toast('Preferences saved!', 'success');
  });

  container.querySelector('#recheckHealthBtn').addEventListener('click', async () => {
    await ctx.refreshHealth();
    renderSettingsView(container, ctx);
  });

  container.querySelector('#resetDataBtn').addEventListener('click', () => {
    resetAllLocalData();
    ctx.toast('Local chat history and daily stats reset.', 'success');
    renderSettingsView(container, ctx);
  });
}
