# NOVA AI — Personal AI Assistant

A modern, dark-themed Personal AI Assistant web application built for a college final-year project demonstration. It features real backend AI API integration, browser Web Speech voice interaction, an animated cartoon girl avatar, structured study notes, multi-language code assistance, defensive cybersecurity guidance, and a JSON-persisted project tracker.

## Features

- **Home Dashboard** — Dark navy & charcoal glassmorphism UI, NOVA AI branding, welcome message (`Hello! Welcome to NOVA AI`), live backend AI status, quick prompt bar, Quick Actions, Explore Feature cards, daily learning progress ring, and rotating tips.
- **AI Chat Assistant** — Real LLM responses via Node.js/Express backend, persistent local chat history, loading animation, copy/speak buttons, XSS-safe Markdown rendering, and starter prompts.
- **Voice Assistant** — Browser Web Speech API (`SpeechRecognition` + `speechSynthesis`) with microphone toggle, live transcript, text-to-speech replies, and an **animated NOVA avatar** that reacts to idle, listening, thinking, and speaking states.
- **Study Assistant** — Explain concepts, generate structured exam-ready study notes, create simple analogies, and generate practice quizzes.
- **Code Helper** — Explain, debug, refactor, and write code in **Python, Java, HTML, CSS, and JavaScript**.
- **Cyber Security Assistant** — Defensive cybersecurity concepts, online safety guidance, and an interactive student cyber hygiene checklist.
- **Projects** — Full Create / Read / Update / Delete project tracker persisted on the backend in `data/projects.json`.
- **Settings & About** — Voice rate/pitch/voice selector, Dark Navy / Midnight Charcoal surface toggle, daily goal setting, custom assistant style, live backend status check, and project overview.

## Project Structure

```text
nova-ai/
├── .env.example          # Environment variable template (copy to .env)
├── .gitignore            # Protects .env and node_modules from git
├── package.json          # Project metadata and scripts
├── server.js             # Express.js entry point & security headers
├── routes/
│   ├── ai.js             # GET /api/health, POST /api/chat
│   └── projects.js       # CRUD /api/projects
├── services/
│   └── aiService.js      # Secure Gemini & OpenAI-compatible AI client
├── data/
│   └── projects.json     # Auto-created project storage
└── public/
    ├── index.html        # App shell & sidebar navigation
    ├── assets/           # NOVA AI avatar states (idle, speaking, listening)
    ├── css/
    │   ├── tokens.css    # Dark theme design system variables
    │   ├── layout.css    # Sidebar, top bar, responsive grid
    │   └── components.css# Glass cards, avatar animations, chat, views
    └── js/
        ├── app.js        # Router, search, theme toggle, toasts
        ├── api.js        # Backend fetch helpers
        ├── state.js      # Persistent client state & stats
        ├── avatar.js     # Animated avatar state controller
        ├── voice.js      # Web Speech API wrapper
        ├── markdown.js   # XSS-safe Markdown renderer
        └── views/        # Modular view controllers
```

## How to Run

### 1. Install Dependencies

Open a terminal inside the `nova-ai` folder and run:

```bash
npm install
```

*(On Windows PowerShell if `npm` scripts are restricted, run `npm.cmd install`.)*

### 2. Configure Your AI API Key (Backend Only)

Copy `.env.example` to `.env`:

```bash
copy .env.example .env
```

Open `.env` and add **one** real API key:

- **Option A — Google Gemini (recommended for students / free tier):**
  Get a key from [Google AI Studio](https://aistudio.google.com/app/apikey), then set:
  ```env
  GEMINI_API_KEY=your_actual_gemini_key_here
  GEMINI_MODEL=gemini-2.5-flash
  ```
- **Option B — OpenAI or OpenAI-compatible API (OpenAI, Groq, OpenRouter, or local Ollama):**
  ```env
  OPENAI_API_KEY=your_actual_openai_key_here
  OPENAI_BASE_URL=https://api.openai.com/v1
  OPENAI_MODEL=gpt-4o-mini
  ```

> **Security Note:** Your API key is read strictly by `server.js` on the backend and is **never** sent to or exposed in frontend JavaScript. Never commit `.env` to GitHub.

### 3. Start the Server

```bash
npm start
```

Open your browser at:

```text
http://localhost:3000
```

> **Voice Tip:** Use **Google Chrome** or **Microsoft Edge** for the best `SpeechRecognition` microphone support on `localhost`.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status and whether an AI API key is configured (no secrets exposed). |
| `POST` | `/api/chat` | Sends a user prompt, history, and mode (`general`, `voice`, `study`, `code`, `cyber`) to the configured AI provider. |
| `GET` | `/api/projects` | Lists saved projects. |
| `POST` | `/api/projects` | Creates a new project. |
| `PUT` | `/api/projects/:id` | Updates an existing project. |
| `DELETE` | `/api/projects/:id` | Deletes a project. |
