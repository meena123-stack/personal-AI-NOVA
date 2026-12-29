/**
 * NOVA AI — Code Helper View
 * Supports Python, Java, HTML, CSS, and JavaScript
 */

import { state, incrementStat } from '../state.js';
import { sendChatMessage } from '../api.js';
import { renderMarkdown, escapeHtml } from '../markdown.js';
import { setAvatarState } from '../avatar.js';

const LANGUAGES = ['Python', 'Java', 'HTML', 'CSS', 'JavaScript'];

const CODE_TASKS = [
  { id: 'explain', label: 'Explain Code' },
  { id: 'debug', label: 'Find & Fix Bugs' },
  { id: 'optimize', label: 'Improve / Refactor' },
  { id: 'generate', label: 'Write Code' },
];

export function renderCodeView(container, ctx) {
  let selectedLang = 'Python';
  let selectedTask = 'explain';
  let latestOutput = '';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Code Helper</h1>
        <p>Understand, debug, and improve code across Python, Java, HTML, CSS, and JavaScript.</p>
      </div>
    </div>

    <div class="split-layout">
      <section class="card" style="display:flex;flex-direction:column;gap:14px">
        <div>
          <label class="field-label">Language</label>
          <div class="tab-pills" id="langTabs">
            ${LANGUAGES.map(
              (lang) => `<button type="button" class="tab-pill ${lang === selectedLang ? 'is-active' : ''}" data-lang="${lang}">${lang}</button>`
            ).join('')}
          </div>
        </div>

        <div>
          <label class="field-label">Task</label>
          <div class="tab-pills" id="taskTabs">
            ${CODE_TASKS.map(
              (t) => `<button type="button" class="tab-pill ${t.id === selectedTask ? 'is-active' : ''}" data-task="${t.id}">${t.label}</button>`
            ).join('')}
          </div>
        </div>

        <form id="codeForm" style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label class="field-label" for="codeInput">Code Snippet or Problem Description</label>
            <textarea class="textarea code-editor" id="codeInput" placeholder="Paste your Python, Java, HTML, CSS, or JavaScript code here..."></textarea>
          </div>
          <div>
            <label class="field-label" for="codeNotesInput">Extra Context (Optional)</label>
            <input type="text" class="input" id="codeNotesInput" placeholder="e.g., I'm getting an IndexError on line 4" />
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="btn btn-primary" id="codeSubmitBtn">Analyze with NOVA AI</button>
            <button type="button" class="btn btn-ghost" id="codeSampleBtn">Load Sample</button>
          </div>
        </form>
      </section>

      <section class="card result-panel">
        <div class="card-title-row">
          <h2 class="card-title">Code Explanation &amp; Suggestions</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="codeCopyBtn" disabled>Copy Response</button>
        </div>
        <div id="codeResult" style="color:var(--text-secondary);font-size:0.9rem">
          Paste a code snippet or describe what you want to build, choose a language, and NOVA will walk you through it step by step.
        </div>
      </section>
    </div>
  `;

  const codeInput = container.querySelector('#codeInput');
  const notesInput = container.querySelector('#codeNotesInput');
  const resultEl = container.querySelector('#codeResult');
  const submitBtn = container.querySelector('#codeSubmitBtn');
  const copyBtn = container.querySelector('#codeCopyBtn');

  container.querySelectorAll('#langTabs .tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedLang = btn.dataset.lang;
      container.querySelectorAll('#langTabs .tab-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  container.querySelectorAll('#taskTabs .tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTask = btn.dataset.task;
      container.querySelectorAll('#taskTabs .tab-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  const SAMPLES = {
    Python: `def find_average(nums):\n    total = 0\n    for i in range(len(nums) + 1):\n        total += nums[i]\n    return total / len(nums)\n\nprint(find_average([10, 20, 30]))`,
    Java: `public class Main {\n    public static void main(String[] args) {\n        int[] arr = {5, 12, 8, 21};\n        int max = arr[0];\n        for (int n : arr) {\n            if (n > max) max = n;\n        }\n        System.out.println("Max: " + max);\n    }\n}`,
    HTML: `<form action="/login" method="post">\n  <label>Email</label>\n  <input type="text" name="email">\n  <button>Sign In</button>\n</form>`,
    CSS: `.card {\n  display: flex;\n  padding: 20px;\n  border-radius: 12px;\n  background: rgba(255,255,255,0.08);\n}`,
    JavaScript: `async function loadUsers() {\n  const res = await fetch('/api/users');\n  const data = await res.json();\n  return data.map(u => u.name);\n}`,
  };

  container.querySelector('#codeSampleBtn').addEventListener('click', () => {
    codeInput.value = SAMPLES[selectedLang] || SAMPLES.Python;
    notesInput.value = selectedLang === 'Python' ? 'Explain what is wrong and show the fixed version.' : '';
  });

  container.querySelector('#codeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const snippet = codeInput.value.trim();
    if (!snippet) {
      ctx.toast('Paste some code or describe the coding problem first.', 'warn');
      codeInput.focus();
      return;
    }

    const extra = notesInput.value.trim();
    const taskMap = {
      explain: `Explain this ${selectedLang} code line by line clearly:`,
      debug: `Find any bugs, logic errors, or edge-case issues in this ${selectedLang} code and provide a clean corrected version:`,
      optimize: `Review and refactor this ${selectedLang} code for readability, performance, and best practices:`,
      generate: `Write clean, well-commented ${selectedLang} code for the following requirement:`,
    };

    const message = `${taskMap[selectedTask]}\n\n\`\`\`${selectedLang.toLowerCase()}\n${snippet}\n\`\`\`${extra ? `\n\nAdditional context: ${extra}` : ''}`;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Analyzing...';
    copyBtn.disabled = true;
    setAvatarState('thinking');
    resultEl.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div><span style="margin-left:8px">Analyzing ${escapeHtml(selectedLang)} code...</span>`;

    try {
      const data = await sendChatMessage({
        message,
        mode: 'code',
        codeLanguage: selectedLang,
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
      incrementStat('codeHelps');
      setAvatarState('idle');
    } catch (err) {
      setAvatarState('idle');
      resultEl.innerHTML = `<div class="alert is-err">${escapeHtml(err.message)}</div>`;
      ctx.toast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Analyze with NOVA AI';
    }
  });

  copyBtn.addEventListener('click', async () => {
    if (!latestOutput) return;
    await navigator.clipboard.writeText(latestOutput);
    ctx.toast('Response copied to clipboard.', 'success');
  });
}
