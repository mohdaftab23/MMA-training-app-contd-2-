import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import {
  ApiServiceError,
  getHealthStatus,
  handleCoachRequest,
  handleNutritionRequest,
  handlePlanRequest,
  handleVideoAnalysisRequest,
} from './server/geminiHandlers';
import { redactSecrets } from './server/geminiConfig';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  const wrap =
    (fn: (body: unknown) => Promise<unknown>) =>
    async (req: express.Request, res: express.Response) => {
      try {
        const result = await fn(req.body);
        res.json(result);
      } catch (err) {
        if (err instanceof ApiServiceError) {
          res.status(err.status).json({ error: err.message, code: err.code });
          return;
        }
        const safeErr = redactSecrets(err instanceof Error ? err.message : String(err), [
          process.env.GEMINI_API_KEY ?? '',
        ]);
        console.error('Unhandled API error:', safeErr);
        res.status(500).json({
          error: 'An unexpected server error occurred. Please try again.',
          code: 'INTERNAL_ERROR',
        });
      }
    };

  app.get('/api/health', (_req, res) => {
    res.json(getHealthStatus());
  });

  app.post('/api/coach', wrap(handleCoachRequest));
  app.post('/api/plan', wrap(handlePlanRequest));
  app.post('/api/nutrition', wrap(handleNutritionRequest));
  app.post('/api/video-analysis', wrap(handleVideoAnalysisRequest));

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FightLab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FightLab server:', err);
  process.exit(1);
});
