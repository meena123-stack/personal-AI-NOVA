/**
 * NOVA AI — Animated Cartoon Girl Avatar Controller
 * Drives idle breathing, listening glow, thinking orbit, and speaking mouth-sync animation.
 */

import { state, notify } from './state.js';

let mouthTimer = null;

const STATE_LABELS = {
  idle: 'Ready to help',
  listening: 'Listening...',
  thinking: 'Thinking...',
  speaking: 'Speaking...',
};

export function renderAvatarMarkup({ size = 'md', showStatus = true, id = '' } = {}) {
  const sizeClass = size === 'lg' ? 'is-lg' : size === 'sm' ? 'is-sm' : '';
  const curState = state.avatarState || 'idle';
  return `
    <div class="nova-avatar-widget is-${curState}" ${id ? `id="${id}"` : ''} data-avatar-widget="1">
      <div class="nova-avatar-stage ${sizeClass} is-${curState}" data-avatar-stage="1">
        <div class="avatar-aura"></div>
        <div class="avatar-orbit"></div>
        <div class="avatar-orbit-2"></div>
        <div class="avatar-frame">
          <img class="avatar-img img-idle" src="/assets/avatar-idle.jpg" alt="NOVA AI cartoon assistant avatar" />
          <img class="avatar-img img-speaking" src="/assets/avatar-speaking.jpg" alt="" aria-hidden="true" />
          <img class="avatar-img img-listening" src="/assets/avatar-listening.jpg" alt="" aria-hidden="true" />
        </div>
      </div>
      ${
        showStatus
          ? `
        <div class="avatar-waves" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span>
        </div>
        <div class="avatar-state-label" data-avatar-label="1">${STATE_LABELS[curState] || STATE_LABELS.idle}</div>
      `
          : ''
      }
    </div>
  `;
}

export function syncAvatarDom() {
  const curState = state.avatarState || 'idle';
  document.querySelectorAll('[data-avatar-widget="1"]').forEach((widget) => {
    widget.classList.remove('is-idle', 'is-listening', 'is-thinking', 'is-speaking');
    widget.classList.add(`is-${curState}`);
  });
  document.querySelectorAll('[data-avatar-stage="1"]').forEach((stage) => {
    stage.classList.remove('is-idle', 'is-listening', 'is-thinking', 'is-speaking');
    stage.classList.add(`is-${curState}`);
    if (curState !== 'speaking') {
      stage.classList.remove('is-mouth-open');
    }
  });
  document.querySelectorAll('[data-avatar-label="1"]').forEach((label) => {
    label.textContent = STATE_LABELS[curState] || STATE_LABELS.idle;
  });
}

export function setAvatarState(nextState) {
  const valid = ['idle', 'listening', 'thinking', 'speaking'];
  const normalized = valid.includes(nextState) ? nextState : 'idle';
  state.avatarState = normalized;

  if (mouthTimer) {
    clearInterval(mouthTimer);
    mouthTimer = null;
  }

  if (normalized === 'speaking') {
    let open = true;
    document.querySelectorAll('[data-avatar-stage="1"]').forEach((stage) => {
      stage.classList.add('is-mouth-open');
    });
    mouthTimer = setInterval(() => {
      open = !open;
      document.querySelectorAll('[data-avatar-stage="1"]').forEach((stage) => {
        stage.classList.toggle('is-mouth-open', open);
      });
    }, 170);
  }

  syncAvatarDom();
  notify('avatar');
}

export function pulseAvatarMouth() {
  document.querySelectorAll('[data-avatar-stage="1"]').forEach((stage) => {
    stage.classList.add('is-mouth-open');
    setTimeout(() => stage.classList.remove('is-mouth-open'), 115);
  });
}
