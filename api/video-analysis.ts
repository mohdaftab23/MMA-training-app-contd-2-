import { ApiServiceError, handleVideoAnalysisRequest } from '../server/geminiHandlers';

export default async function handler(
  req: { method?: string; body?: unknown },
  res: { status: (code: number) => { json: (data: unknown) => void } }
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const result = await handleVideoAnalysisRequest(req.body);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof ApiServiceError) {
      res.status(err.status).json({ error: err.message, code: err.code });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}
