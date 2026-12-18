import type { NutritionGuidance, VideoFormAnalysis } from '../types';

export class ClientApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(url: string, payload: unknown, timeoutMs = 60000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ClientApiError(
        res.status,
        data?.error || `Request failed (${res.status}).`,
        data?.code
      );
    }
    return data as T;
  } catch (err) {
    if (err instanceof ClientApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ClientApiError(504, 'The request timed out. Please try again.', 'TIMEOUT');
    }
    throw new ClientApiError(
      0,
      'Could not connect to the FightLab server. Your local data and workouts still work normally.',
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealthStatus(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  model?: string;
}> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, geminiConfigured: false };
    return (await res.json()) as { ok: boolean; geminiConfigured: boolean; model?: string };
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

export async function askAICoach(payload: {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: Record<string, unknown>;
}): Promise<{ reply: string; model?: string }> {
  return postJson('/api/coach', payload, 45000);
}

export async function generateAIPlan(payload: {
  profile: Record<string, unknown>;
  targetDurationMinutes: number;
  recentFeedbackSummary?: string;
  avoidedExercises?: string[];
  difficultyScale?: number;
  isDeloadWeek?: boolean;
  allowedExerciseIds: string[];
  exerciseCatalog?: Array<{
    id: string;
    name: string;
    discipline: string;
    difficulty: string;
    equipment: string[];
    soloSafe: boolean;
  }>;
  requestNote?: string;
}): Promise<{
  plan: {
    weekLabel: string;
    coachNote: string;
    isDeloadWeek: boolean;
    days: Array<{
      day: string;
      title: string;
      focus: string;
      disciplines: string[];
      intensity: string;
      durationMinutes: number;
      isActiveRecovery: boolean;
      recoveryGuidance: string;
      exercises: Array<{
        exerciseId: string;
        section: string;
        sets: number;
        reps?: string;
        durationSec?: number;
        restSec: number;
        techniqueNote: string;
      }>;
    }>;
  };
  model?: string;
}> {
  return postJson('/api/plan', payload, 65000);
}

export async function generateAINutrition(payload: {
  profile: Record<string, unknown>;
  goalNote?: string;
  recentFatigueLevel?: number;
}): Promise<{ guidance: Omit<NutritionGuidance, 'updatedAt' | 'source'>; model?: string }> {
  return postJson('/api/nutrition', payload, 50000);
}

export async function analyzeStrikingVideo(payload: {
  fileName: string;
  durationSec: number;
  focusMovement: string;
  userNotes?: string;
  frames: Array<{
    timeLabel: string;
    dataBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  }>;
  profile?: Record<string, unknown>;
}): Promise<{ analysis: VideoFormAnalysis; model?: string }> {
  return postJson('/api/video-analysis', payload, 65000);
}
