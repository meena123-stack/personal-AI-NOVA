import { Router } from 'express';
import {
  AiServiceError,
  generateAiReply,
  getPublicAiStatus,
} from '../services/aiService.js';

const router = Router();

router.get('/health', (_req, res) => {
  const ai = getPublicAiStatus();
  res.json({
    ok: true,
    server: 'online',
    timestamp: new Date().toISOString(),
    ai,
  });
});

router.post('/chat', async (req, res, next) => {
  try {
    const result = await generateAiReply(req.body);
    res.json({
      ok: true,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return res.status(err.statusCode).json({
        ok: false,
        code: err.code,
        error: err.message,
      });
    }
    return next(err);
  }
});

export default router;
