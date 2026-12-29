/**
 * NOVA AI — Browser Web Speech API Wrapper
 * Speech-to-Text (SpeechRecognition) + Text-to-Speech (speechSynthesis)
 */

import { state } from './state.js';
import { setAvatarState, pulseAvatarMouth } from './avatar.js';
import { stripMarkdownForSpeech } from './markdown.js';

const SpeechRecognitionCtor =
  window.SpeechRecognition || window.webkitSpeechRecognition || null;

let activeRecognition = null;

export function isSpeechRecognitionSupported() {
  return Boolean(SpeechRecognitionCtor);
}

export function isSpeechSynthesisSupported() {
  return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

function pickBestVoice() {
  const voices = getAvailableVoices();
  if (!voices.length) return null;

  if (state.prefs.preferredVoice) {
    const exact = voices.find((v) => v.name === state.prefs.preferredVoice);
    if (exact) return exact;
  }

  // Prefer natural English female voices for NOVA AI
  const preferredKeywords = ['zira', 'aria', 'samantha', 'victoria', 'jenny', 'female', 'google us english', 'google uk english female'];
  for (const kw of preferredKeywords) {
    const match = voices.find((v) => v.lang.startsWith('en') && v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return voices.find((v) => v.lang.startsWith('en')) || voices[0];
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
  if (state.avatarState === 'speaking') {
    setAvatarState('idle');
  }
}

export function speakText(rawText, { onStart, onEnd } = {}) {
  if (!isSpeechSynthesisSupported()) {
    onEnd?.();
    return false;
  }
  const clean = stripMarkdownForSpeech(rawText);
  if (!clean) {
    onEnd?.();
    return false;
  }

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(clean);
  const voice = pickBestVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = Math.max(0.7, Math.min(1.5, Number(state.prefs.speechRate) || 1.0));
  utterance.pitch = Math.max(0.7, Math.min(1.4, Number(state.prefs.speechPitch) || 1.04));

  utterance.onstart = () => {
    setAvatarState('speaking');
    onStart?.();
  };
  utterance.onboundary = () => {
    pulseAvatarMouth();
  };
  utterance.onend = () => {
    setAvatarState('idle');
    onEnd?.();
  };
  utterance.onerror = () => {
    setAvatarState('idle');
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopListening() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // Ignore already-stopped error
    }
    activeRecognition = null;
  }
  if (state.avatarState === 'listening') {
    setAvatarState('idle');
  }
}

export function startListening({ onInterim, onFinal, onError, onEnd, lang = 'en-US' } = {}) {
  if (!SpeechRecognitionCtor) {
    onError?.('Speech recognition is not supported in this browser. Please try Google Chrome or Microsoft Edge.');
    return null;
  }

  stopSpeaking();
  stopListening();

  const recognition = new SpeechRecognitionCtor();
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalTranscript = '';

  recognition.onstart = () => {
    setAvatarState('listening');
  };

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += piece;
      } else {
        interim += piece;
      }
    }
    if (interim || finalTranscript) {
      onInterim?.((finalTranscript + ' ' + interim).trim());
    }
  };

  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings.',
      'no-speech': 'No speech detected. Try speaking clearly closer to the microphone.',
      'audio-capture': 'No microphone was found on this device.',
      network: 'Speech recognition requires an active internet connection in this browser.',
    };
    if (event.error !== 'aborted') {
      onError?.(messages[event.error] || `Voice error: ${event.error}`);
    }
    setAvatarState('idle');
  };

  recognition.onend = () => {
    activeRecognition = null;
    if (state.avatarState === 'listening') {
      setAvatarState('idle');
    }
    const trimmed = finalTranscript.trim();
    if (trimmed) {
      onFinal?.(trimmed);
    }
    onEnd?.(trimmed);
  };

  activeRecognition = recognition;
  try {
    recognition.start();
  } catch (err) {
    activeRecognition = null;
    setAvatarState('idle');
    onError?.(err.message || 'Could not start microphone listening.');
    return null;
  }
  return recognition;
}
