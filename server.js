import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import aiRoutes from './routes/ai.js';
import projectRoutes from './routes/projects.js';
import { getPublicAiStatus } from './services/aiService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const publicDir = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

const app = express();

// Basic security headers without leaking server stack details
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

// API routes
app.use('/api', aiRoutes);
app.use('/api/projects', projectRoutes);

// JSON 404 for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found.' });
});

// Static frontend assets
app.use(express.static(publicDir));

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[NOVA AI Error]:', err.message);
  const status = err.status || err.statusCode || 500;
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
  }
  res.status(status).json({
    ok: false,
    error: status >= 500 ? 'Internal server error. Please check server logs.' : err.message,
  });
});

app.listen(PORT, () => {
  const ai = getPublicAiStatus();
  console.log('');
  console.log('==============================================');
  console.log('  NOVA AI — Personal AI Assistant Server');
  console.log(`  URL:       http://localhost:${PORT}`);
  console.log(`  AI Status: ${ai.configured ? `READY (${ai.provider} / ${ai.model})` : 'API KEY MISSING'}`);
  if (!ai.configured) {
    console.log('  Tip:       Copy .env.example to .env and add GEMINI_API_KEY or OPENAI_API_KEY.');
  }
  console.log('==============================================');
  console.log('');
});
