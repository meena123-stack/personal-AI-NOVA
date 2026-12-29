/**
 * NOVA AI — Server-side AI Provider Service
 * Supports Google Gemini API and OpenAI-compatible Chat Completions API.
 * All API keys remain strictly on the backend inside environment variables.
 */

const REQUEST_TIMEOUT_MS = 45000;
const MAX_HISTORY_TURNS = 16;

export class AiServiceError extends Error {
  constructor(message, statusCode = 500, code = 'AI_ERROR') {
    super(message);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getProviderConfig() {
  const requested = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const geminiModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const openaiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
  const openaiBaseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1')
    .trim()
    .replace(/\/+$/, '');

  const hasGemini = Boolean(geminiKey && geminiKey !== 'your_gemini_api_key_here');
  const hasOpenAI = Boolean(openaiKey && openaiKey !== 'your_openai_api_key_here');

  if (requested === 'gemini') {
    return {
      configured: hasGemini,
      provider: 'gemini',
      model: geminiModel,
      apiKey: geminiKey,
    };
  }

  if (requested === 'openai') {
    return {
      configured: hasOpenAI,
      provider: 'openai',
      model: openaiModel,
      apiKey: openaiKey,
      baseUrl: openaiBaseUrl,
    };
  }

  if (hasGemini) {
    return {
      configured: true,
      provider: 'gemini',
      model: geminiModel,
      apiKey: geminiKey,
    };
  }

  if (hasOpenAI) {
    return {
      configured: true,
      provider: 'openai',
      model: openaiModel,
      apiKey: openaiKey,
      baseUrl: openaiBaseUrl,
    };
  }

  return {
    configured: false,
    provider: 'none',
    model: null,
    apiKey: '',
  };
}

export function getPublicAiStatus() {
  const cfg = getProviderConfig();
  const providerLabel =
    cfg.provider === 'gemini'
      ? 'Google Gemini'
      : cfg.baseUrl && cfg.baseUrl.includes('nvidia.com')
        ? 'NVIDIA NIM'
        : 'OpenAI-compatible API';
  return {
    configured: cfg.configured,
    provider: cfg.baseUrl && cfg.baseUrl.includes('nvidia.com') ? 'nvidia' : cfg.provider,
    model: cfg.model,
    status: cfg.configured ? 'ready' : 'api_key_missing',
    message: cfg.configured
      ? `Connected to ${providerLabel} (${cfg.model})`
      : 'AI API key not configured. Add GEMINI_API_KEY or OPENAI_API_KEY in your .env file and restart the server.',
  };
}

function buildSystemPrompt({ mode = 'general', codeLanguage = '', studyAction = '', cyberTopic = '', customInstruction = '' }) {
  const base =
    'You are NOVA AI, a smart, warm, concise, and professional Personal AI Assistant built for learning, coding, productivity, and online safety. Always be honest if you are unsure.';

  const modePrompts = {
    general: `${base} Provide clear, well-structured, helpful answers. Use short headings, bullet points, or code blocks only when they genuinely improve clarity.`,
    voice: `${base} You are responding in Voice Assistant mode. Keep answers concise, friendly, and conversational (2 to 4 clear sentences unless asked for more detail). Avoid markdown symbols, tables, emoji spam, or long code blocks so your answer sounds natural when spoken aloud.`,
    study: `${base} You are operating as the Study Assistant. ${
      studyAction === 'notes'
        ? 'Generate structured, exam-ready study notes with: Overview, Core Concepts, Key Definitions/Formulas, Practical Example, and a Quick Revision Checklist.'
        : studyAction === 'quiz'
          ? 'Create a concise conceptual explanation followed by 3–5 short self-test questions with an Answer Key at the bottom.'
          : studyAction === 'eli5'
            ? 'Explain the concept simply using relatable analogies first, then bridge to the proper technical terminology.'
            : 'Explain the technical or programming concept clearly step by step, include a concrete example, and end with 2–3 key takeaways.'
    }`,
    code: `${base} You are operating as the Code Helper. Supported focus languages include Python, Java, HTML, CSS, and JavaScript. ${
      codeLanguage ? `Primary language selected: ${codeLanguage}.` : ''
    } Explain how code works clearly, spot bugs accurately, suggest cleaner best practices, and return well-formatted fenced code blocks with concise comments.`,
    cyber: `${base} You are operating as the Cyber Security Assistant. ${
      cyberTopic ? `Focus topic: ${cyberTopic}.` : ''
    } Teach defensive cybersecurity concepts, online safety habits, privacy hygiene, and practical risk-reduction checklists in plain language. Strictly stay educational and defensive; never provide offensive exploitation, intrusion, malware, or hacking instructions.`,
  };

  let prompt = modePrompts[mode] || modePrompts.general;
  if (customInstruction && typeof customInstruction === 'string' && customInstruction.trim()) {
    prompt += ` User preference: ${customInstruction.trim().slice(0, 400)}`;
  }
  return prompt;
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const cleaned = [];
  for (const item of history.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item !== 'object') continue;
    const role = item.role === 'assistant' ? 'assistant' : item.role === 'user' ? 'user' : null;
    const content = typeof item.content === 'string' ? item.content.trim() : '';
    if (!role || !content) continue;
    cleaned.push({ role, content: content.slice(0, 6000) });
  }
  return cleaned;
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AiServiceError(
        'The AI provider took too long to respond. Please try again.',
        504,
        'AI_TIMEOUT'
      );
    }
    throw new AiServiceError(
      'Unable to reach the AI provider. Check your internet connection or API base URL.',
      502,
      'AI_NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

function mapProviderHttpError(status, providerLabel, rawMessage) {
  const safeDetail = rawMessage ? ` ${String(rawMessage).slice(0, 220)}` : '';
  if (status === 401 || status === 403) {
    return new AiServiceError(
      `Authentication failed with ${providerLabel}. Verify your API key in the backend .env file.${safeDetail}`,
      401,
      'AI_AUTH_ERROR'
    );
  }
  if (status === 404) {
    return new AiServiceError(
      `The configured ${providerLabel} model or endpoint was not found. Check your model name in .env.${safeDetail}`,
      404,
      'AI_MODEL_NOT_FOUND'
    );
  }
  if (status === 429) {
    return new AiServiceError(
      `${providerLabel} rate limit or quota reached. Please wait a moment and try again.${safeDetail}`,
      429,
      'AI_RATE_LIMIT'
    );
  }
  if (status >= 400 && status < 500) {
    return new AiServiceError(
      `${providerLabel} rejected the request.${safeDetail}`,
      400,
      'AI_BAD_REQUEST'
    );
  }
  return new AiServiceError(
    `${providerLabel} is currently unavailable (HTTP ${status}). Please try again shortly.`,
    502,
    'AI_UPSTREAM_ERROR'
  );
}

async function callGemini({ apiKey, model, systemPrompt, history, message }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const contents = [
    ...history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  const response = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    }),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new AiServiceError('Received an invalid response from Gemini API.', 502, 'AI_INVALID_JSON');
  }

  if (!response.ok) {
    throw mapProviderHttpError(response.status, 'Google Gemini', data?.error?.message);
  }

  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts;
  const reply = Array.isArray(parts)
    ? parts
        .map((part) => part?.text || '')
        .join('')
        .trim()
    : '';

  if (!reply) {
    const blockReason = data?.promptFeedback?.blockReason || candidate?.finishReason;
    throw new AiServiceError(
      blockReason
        ? `Gemini could not generate a response (${blockReason}). Try rephrasing your prompt.`
        : 'Gemini returned an empty response. Please try again.',
      502,
      'AI_EMPTY_RESPONSE'
    );
  }

  return {
    reply,
    provider: 'gemini',
    model,
  };
}

async function callOpenAI({ apiKey, baseUrl, model, systemPrompt, history, message }) {
  const endpoint = `${baseUrl}/chat/completions`;
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: message },
  ];

  const isNvidiaNemotron = baseUrl.includes('nvidia.com') && model.toLowerCase().includes('nemotron');
  const body = {
    model,
    messages,
    temperature: 0.7,
    ...(isNvidiaNemotron ? { chat_template_kwargs: { enable_thinking: false } } : {}),
  };

  const response = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new AiServiceError('Received an invalid response from AI API.', 502, 'AI_INVALID_JSON');
  }

  if (!response.ok) {
    throw mapProviderHttpError(response.status, 'OpenAI-compatible API', data?.error?.message);
  }

  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new AiServiceError('The AI provider returned an empty response. Please try again.', 502, 'AI_EMPTY_RESPONSE');
  }

  return {
    reply,
    provider: baseUrl.includes('nvidia.com') ? 'nvidia' : 'openai',
    model: data?.model || model,
  };
}

export async function generateAiReply(payload) {
  const config = getProviderConfig();

  if (!config.configured) {
    throw new AiServiceError(
      'No AI API key is configured on the server yet. Create a .env file from .env.example, add your GEMINI_API_KEY (or OPENAI_API_KEY), and restart the server.',
      503,
      'API_KEY_MISSING'
    );
  }

  const message = typeof payload?.message === 'string' ? payload.message.trim() : '';
  if (!message) {
    throw new AiServiceError('Please enter a message before sending.', 400, 'EMPTY_MESSAGE');
  }
  if (message.length > 8000) {
    throw new AiServiceError('Message is too long (maximum 8,000 characters).', 400, 'MESSAGE_TOO_LONG');
  }

  const history = sanitizeHistory(payload?.history);
  const systemPrompt = buildSystemPrompt({
    mode: payload?.mode,
    codeLanguage: payload?.codeLanguage,
    studyAction: payload?.studyAction,
    cyberTopic: payload?.cyberTopic,
    customInstruction: payload?.customInstruction,
  });

  if (config.provider === 'gemini') {
    return callGemini({
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt,
      history,
      message,
    });
  }

  return callOpenAI({
    apiKey: config.apiKey,
    baseUrl: config.baseUrl,
    model: config.model,
    systemPrompt,
    history,
    message,
  });
}
