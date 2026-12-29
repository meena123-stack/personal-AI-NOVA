/**
 * NOVA AI — Voice Assistant View
 * Uses Browser Web Speech API (SpeechRecognition + speechSynthesis)
 * with live animated NOVA cartoon girl avatar reaction.
 */

import { state, saveState, incrementStat } from '../state.js';
import { sendChatMessage } from '../api.js';
import { renderAvatarMarkup, setAvatarState } from '../avatar.js';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  startListening,
  stopListening,
  speakText,
  stopSpeaking,
} from '../voice.js';
import { escapeHtml } from '../markdown.js';

export function renderVoiceView(container, ctx) {
  const sttOk = isSpeechRecognitionSupported();
  const ttsOk = isSpeechSynthesisSupported();
  let isListening = false;
  let lastReply = '';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Voice Assistant</h1>
        <p>Tap the microphone to talk to NOVA AI using speech-to-text and hear real AI answers spoken aloud.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <span class="mini-pill ${sttOk ? 'is-ok' : 'is-warn'}">Speech Input: ${sttOk ? 'Supported' : 'Use Chrome/Edge'}</span>
        <span class="mini-pill ${ttsOk ? 'is-ok' : 'is-warn'}">Voice Output: ${ttsOk ? 'Supported' : 'Unavailable'}</span>
      </div>
    </div>

    <div class="voice-layout">
      <!-- Interactive Avatar Stage -->
      <section class="card voice-stage-card">
        ${renderAvatarMarkup({ size: 'lg', showStatus: true })}
        <div style="max-width:360px">
          <strong style="font-size:1.05rem;display:block;margin-bottom:4px">Meet NOVA</strong>
          <span style="font-size:0.84rem;color:var(--text-secondary)" id="voiceHintText">
            Tap the microphone button and ask a question clearly.
          </span>
        </div>
        <div class="voice-controls">
          <button type="button" class="mic-big-btn" id="voiceMicBtn" aria-label="Toggle microphone listening" title="Start / Stop Listening">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><path d="M12 19v3"/><path d="M8 22h8"/></svg>
          </button>
        </div>
        <div class="voice-controls">
          <button type="button" class="btn btn-secondary btn-sm" id="voiceReplayBtn">Replay Reply</button>
          <button type="button" class="btn btn-ghost btn-sm" id="voiceStopSpeakBtn">Stop Speaking</button>
          <button type="button" class="btn btn-ghost btn-sm" id="voiceClearBtn">Clear Log</button>
        </div>
      </section>

      <!-- Transcript & Response Panel -->
      <section class="card" style="display:flex;flex-direction:column;gap:14px">
        <div>
          <label class="field-label">Your Spoken Transcript (or type below to test TTS)</label>
          <div class="transcript-box is-placeholder" id="voiceTranscript">Press the microphone and start speaking...</div>
        </div>

        <form id="voiceFallbackForm" style="display:flex;gap:8px">
          <input type="text" class="input" id="voiceTextInput" placeholder="Or type a message for NOVA to answer aloud..." />
          <button type="submit" class="btn btn-primary btn-sm">Ask</button>
        </form>

        <div>
          <label class="field-label">NOVA's Latest Response</label>
          <div class="transcript-box is-placeholder" id="voiceReplyBox">NOVA's spoken reply will appear here.</div>
        </div>

        <div>
          <label class="field-label">Recent Voice Conversation</label>
          <div class="history-list" id="voiceLogList" style="max-height:170px"></div>
        </div>
      </section>
    </div>
  `;

  const micBtn = container.querySelector('#voiceMicBtn');
  const hintText = container.querySelector('#voiceHintText');
  const transcriptBox = container.querySelector('#voiceTranscript');
  const replyBox = container.querySelector('#voiceReplyBox');
  const logList = container.querySelector('#voiceLogList');
  const fallbackForm = container.querySelector('#voiceFallbackForm');
  const textInput = container.querySelector('#voiceTextInput');

  const renderLog = () => {
    if (!state.voiceHistory.length) {
      logList.innerHTML = `<div style="font-size:0.8rem;color:var(--text-muted)">No voice exchanges yet.</div>`;
      return;
    }
    logList.innerHTML = state.voiceHistory
      .slice()
      .reverse()
      .map(
        (item) => `
        <div class="history-item" style="white-space:normal">
          <strong style="color:${item.role === 'user' ? 'var(--accent-soft)' : 'var(--ok)'}">${item.role === 'user' ? 'You' : 'NOVA'}:</strong>
          ${escapeHtml(item.content)}
        </div>
      `
      )
      .join('');
  };

  async function processVoiceQuery(queryText) {
    const clean = queryText.trim();
    if (!clean) return;

    transcriptBox.classList.remove('is-placeholder');
    transcriptBox.textContent = clean;
    replyBox.classList.remove('is-placeholder');
    replyBox.textContent = 'Thinking...';
    hintText.textContent = 'Generating a spoken response...';
    setAvatarState('thinking');

    const history = state.voiceHistory.slice(-8).map((m) => ({ role: m.role, content: m.content }));
    state.voiceHistory.push({ role: 'user', content: clean, timestamp: new Date().toISOString() });
    saveState();
    renderLog();

    try {
      const data = await sendChatMessage({
        message: clean,
        history,
        mode: 'voice',
        customInstruction: state.prefs.customInstruction,
      });
      lastReply = data.reply;
      replyBox.textContent = data.reply;
      hintText.textContent = 'Speaking reply... tap Stop Speaking anytime.';
      state.voiceHistory.push({ role: 'assistant', content: data.reply, timestamp: data.timestamp || new Date().toISOString() });
      incrementStat('voiceQueries');
      saveState();
      renderLog();

      if (state.prefs.autoSpeak && ttsOk) {
        speakText(data.reply, {
          onEnd: () => {
            hintText.textContent = 'Tap the microphone to ask another question.';
          },
        });
      } else {
        setAvatarState('idle');
        hintText.textContent = 'Reply ready! Click Replay Reply to hear it aloud.';
      }
    } catch (err) {
      setAvatarState('idle');
      replyBox.textContent = `Error: ${err.message}`;
      hintText.textContent = 'Could not get an AI response.';
      ctx.toast(err.message || 'Voice AI request failed.', 'error');
    }
  }

  micBtn.addEventListener('click', () => {
    if (isListening) {
      stopListening();
      isListening = false;
      micBtn.classList.remove('is-listening');
      hintText.textContent = 'Listening stopped.';
      return;
    }

    if (!sttOk) {
      ctx.toast('Speech recognition requires Chrome or Edge. You can type below to test voice output.', 'warn');
      return;
    }

    isListening = true;
    micBtn.classList.add('is-listening');
    hintText.textContent = 'Listening now... speak clearly!';
    transcriptBox.classList.remove('is-placeholder');
    transcriptBox.textContent = 'Listening...';

    startListening({
      onInterim: (text) => {
        transcriptBox.textContent = text;
      },
      onFinal: (finalText) => {
        processVoiceQuery(finalText);
      },
      onError: (msg) => {
        ctx.toast(msg, 'error');
        hintText.textContent = msg;
      },
      onEnd: () => {
        isListening = false;
        micBtn.classList.remove('is-listening');
      },
    });
  });

  fallbackForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = textInput.value.trim();
    if (!val) return;
    textInput.value = '';
    processVoiceQuery(val);
  });

  container.querySelector('#voiceReplayBtn').addEventListener('click', () => {
    if (!lastReply) {
      ctx.toast('Ask NOVA something first to replay her voice.', 'warn');
      return;
    }
    speakText(lastReply);
  });

  container.querySelector('#voiceStopSpeakBtn').addEventListener('click', () => {
    stopSpeaking();
    hintText.textContent = 'Speech stopped.';
  });

  container.querySelector('#voiceClearBtn').addEventListener('click', () => {
    stopSpeaking();
    state.voiceHistory = [];
    lastReply = '';
    saveState();
    renderLog();
    transcriptBox.classList.add('is-placeholder');
    transcriptBox.textContent = 'Press the microphone and start speaking...';
    replyBox.classList.add('is-placeholder');
    replyBox.textContent = "NOVA's spoken reply will appear here.";
  });

  renderLog();
}
