/**
 * NOVA AI — Safe Lightweight Markdown Renderer
 * Escapes HTML first so rendered AI output cannot execute scripts (XSS-safe).
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(text) {
  // Inline code protected with placeholders
  const codeSpans = [];
  let out = text.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeSpans.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => codeSpans[Number(i)] || '');
  return out;
}

export function renderMarkdown(rawText) {
  const escaped = escapeHtml(rawText || '').replace(/\r\n/g, '\n');

  // Extract fenced code blocks first
  const blocks = [];
  const withPlaceholders = escaped.replace(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g, (_m, lang, code) => {
    const safeLang = (lang || 'code').toLowerCase();
    const trimmed = code.replace(/\n$/, '');
    const html = `
      <div class="code-block-wrap">
        <div class="code-block-head">
          <span>${safeLang}</span>
          <button type="button" class="msg-action copy-code-btn" data-copy-code="1">Copy</button>
        </div>
        <pre><code>${trimmed}</code></pre>
      </div>
    `;
    const idx = blocks.push(html) - 1;
    return `\n\u0000BLOCK${idx}\u0000\n`;
  });

  const lines = withPlaceholders.split('\n');
  const htmlParts = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { htmlParts.push('</ul>'); inUl = false; }
    if (inOl) { htmlParts.push('</ol>'); inOl = false; }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const blockMatch = line.trim().match(/^\u0000BLOCK(\d+)\u0000$/);
    if (blockMatch) {
      closeLists();
      htmlParts.push(blocks[Number(blockMatch[1])] || '');
      continue;
    }

    if (!line.trim()) {
      closeLists();
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeLists();
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    if (line.trimStart().startsWith('&gt; ')) {
      closeLists();
      htmlParts.push(`<blockquote>${renderInline(line.trimStart().slice(5))}</blockquote>`);
      continue;
    }

    const ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      if (!inUl) { htmlParts.push('<ul>'); inUl = true; }
      htmlParts.push(`<li>${renderInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (olMatch) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (!inOl) { htmlParts.push('<ol>'); inOl = true; }
      htmlParts.push(`<li>${renderInline(olMatch[1])}</li>`);
      continue;
    }

    closeLists();
    htmlParts.push(`<p>${renderInline(line)}</p>`);
  }

  closeLists();
  return `<div class="md-body">${htmlParts.join('')}</div>`;
}

export function stripMarkdownForSpeech(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' (Code snippet shown on screen.) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[#*_>~-]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
