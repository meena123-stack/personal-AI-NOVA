/**
 * NOVA AI — About View
 */

import { renderAvatarMarkup } from '../avatar.js';

export function renderAboutView(container, ctx) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>About NOVA AI</h1>
        <p>A modern, secure Personal AI Assistant web application built for final-year project demonstration.</p>
      </div>
    </div>

    <section class="card" style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:24px;align-items:center;margin-bottom:20px" id="aboutHero">
      <div style="text-align:center">
        ${renderAvatarMarkup({ size: 'md', showStatus: false })}
      </div>
      <div>
        <h2 style="margin:0 0 8px;font-size:1.35rem">NOVA AI v1.0.0</h2>
        <p style="margin:0 0 12px;color:var(--text-secondary);font-size:0.92rem;max-width:660px">
          NOVA AI combines a clean dark glassmorphic interface with real backend LLM integration, browser-native Web Speech interaction, an animated assistant avatar, structured study notes, multi-language code guidance, and defensive cybersecurity education.
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" data-go="chat">Open AI Chat</button>
          <button type="button" class="btn btn-secondary btn-sm" data-go="voice">Try Voice Mode</button>
        </div>
      </div>
    </section>

    <div class="info-grid">
      <article class="card">
        <h3 class="card-title" style="margin-bottom:8px">Frontend Architecture</h3>
        <ul style="margin:0;padding-left:18px;font-size:0.86rem;color:var(--text-secondary)">
          <li>Semantic HTML5 &amp; responsive CSS3 Grid/Flexbox</li>
          <li>Glassmorphic dark navy &amp; charcoal design tokens</li>
          <li>Modular ES6 JavaScript view architecture</li>
          <li>Web Speech API (SpeechRecognition &amp; SpeechSynthesis)</li>
          <li>XSS-safe Markdown &amp; code-block rendering</li>
        </ul>
      </article>
      <article class="card">
        <h3 class="card-title" style="margin-bottom:8px">Backend &amp; Security</h3>
        <ul style="margin:0;padding-left:18px;font-size:0.86rem;color:var(--text-secondary)">
          <li>Node.js &amp; Express.js REST API server</li>
          <li>Supports Google Gemini &amp; OpenAI-compatible APIs</li>
          <li>API keys protected strictly in backend <code>.env</code></li>
          <li>Request validation, timeouts &amp; friendly errors</li>
          <li>JSON-persisted CRUD for project tracking</li>
        </ul>
      </article>
      <article class="card">
        <h3 class="card-title" style="margin-bottom:8px">Core Modules</h3>
        <ul style="margin:0;padding-left:18px;font-size:0.86rem;color:var(--text-secondary)">
          <li>AI Chat with persistent conversation history</li>
          <li>Voice Assistant with animated avatar reactions</li>
          <li>Study Assistant (notes, explanations, quizzes)</li>
          <li>Code Helper (Python, Java, HTML, CSS, JS)</li>
          <li>Cyber Security guide &amp; hygiene checklist</li>
        </ul>
      </article>
    </div>
  `;

  if (window.innerWidth < 680) {
    const hero = container.querySelector('#aboutHero');
    hero.style.gridTemplateColumns = '1fr';
  }

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.go));
  });
}
