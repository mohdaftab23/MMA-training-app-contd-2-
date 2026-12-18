import {
  AIPlanResponseSchema,
  CoachRequestSchema,
  NutritionRequestSchema,
  NutritionResponseSchema,
  PlanRequestSchema,
  VideoAnalysisRequestSchema,
  VideoAnalysisSchema,
} from '../src/lib/validation';
import {
  ApiServiceError,
  getGeminiConfig,
  getGeminiHealthStatus,
  mapGeminiError,
} from './geminiConfig';

export { ApiServiceError };

async function withTimeout<T>(promise: Promise<T>, ms = 45000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Request timeout')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function safeExtractJson(text: string | undefined): unknown {
  const raw = (text ?? '').trim();
  if (!raw) throw new Error('Empty response received from AI model.');
  const stripped = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(stripped);
}

const SAFETY_SYSTEM_RULES = `
Non-negotiable FightLab safety rules:
- You are an educational, safety-first MMA personal coach for a complete beginner training ALONE at home.
- NEVER encourage unsupervised sparring, hard head contact, punching walls/hard surfaces, or training through pain/dizziness.
- NEVER prescribe unsupervised throws, takedowns, chokes, submissions, or joint locks as solo drills. Clearly state when skills require a qualified coach and supervised gym.
- NEVER claim the user is competition-ready based only on app data. Supervised partner training is required before amateur competition.
- NEVER recommend extreme calorie cuts, rapid weight cutting, or starvation dieting.
- For self-defence, prioritize awareness, distance, de-escalation, and escaping to safety.
- Speak in clear, plain beginner-friendly English. Briefly explain any martial arts terms you introduce (like teep, orthodox, guard, sprawl, level change).
- Never invent workouts or history the user has not completed.
`;

export async function handleCoachRequest(body: unknown) {
  const parsed = CoachRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiServiceError(400, 'INVALID_INPUT', 'Invalid coach request payload.');
  }

  const { client: ai, model, apiKey } = getGeminiConfig();
  const { message, history = [], context } = parsed.data;

  const systemInstruction = `You are FightLab Coach — an encouraging, safety-conscious personal MMA coach prioritizing Muay Thai and striking fundamentals while maintaining wrestling and solo grappling foundations.
${SAFETY_SYSTEM_RULES}
Keep responses structured, practical, and easy to read (short paragraphs or crisp bullet points). When asked to walk through an exercise verbally, give concise spoken-friendly cues (2–4 clear sentences).

Current User Training Context (read-only facts from the user's saved local profile):
${JSON.stringify(context, null, 2)}
`;

  const inputBlocks: Array<{ role?: string; type: string; content?: Array<{ type: string; text: string }>; text?: string }> = [];

  if (history.length > 0) {
    for (const turn of history.slice(-10)) {
      if (turn.role === 'user') {
        inputBlocks.push({
          type: 'user_input',
          content: [{ type: 'text', text: turn.content }],
        });
      } else {
        inputBlocks.push({
          type: 'model_output',
          content: [{ type: 'text', text: turn.content }],
        });
      }
    }
    inputBlocks.push({
      type: 'user_input',
      content: [{ type: 'text', text: message }],
    });
  }

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model,
        input: history.length > 0 ? (inputBlocks as never) : message,
        system_instruction: systemInstruction,
        store: false,
      }),
      40000
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new ApiServiceError(502, 'EMPTY_AI_RESPONSE', 'The AI coach returned an empty reply. Please try again.');
    }

    return { reply, model };
  } catch (err) {
    throw mapGeminiError(err, { model, apiKey });
  }
}

export async function handlePlanRequest(body: unknown) {
  const parsed = PlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiServiceError(400, 'INVALID_INPUT', 'Invalid training plan request.');
  }

  const { client: ai, model, apiKey } = getGeminiConfig();
  const {
    profile,
    targetDurationMinutes,
    recentFeedbackSummary,
    avoidedExercises = [],
    difficultyScale = 1,
    isDeloadWeek = false,
    allowedExerciseIds,
    exerciseCatalog,
    requestNote,
  } = parsed.data;

  const catalogLines = exerciseCatalog?.length
    ? exerciseCatalog
        .filter((e) => e.soloSafe && !avoidedExercises.includes(e.id))
        .map((e) => `${e.id} (${e.discipline}, ${e.difficulty}, gear:${e.equipment.join('/')})`)
        .join('; ')
    : allowedExerciseIds.join(', ');

  const systemInstruction = `You are a safety-conscious MMA training programme designer building a balanced 7-day weekly home plan for a complete beginner.
${SAFETY_SYSTEM_RULES}
Schedule rules:
- Produce EXACTLY 7 days: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.
- Sunday MUST have isActiveRecovery: true, intensity: "Active Recovery", duration around 20-30 minutes, easy walking/mobility/breathing only.
- Prioritize Muay Thai, boxing, kickboxing, and MMA striking across the week while keeping 1-2 dedicated sessions touching wrestling stance, level changes, and solo grappling movement.
- Vary intensity across the week (never all high intensity).
- Respect target duration (~${targetDurationMinutes} min Mon-Sat), difficulty scale (${difficultyScale}), and deload flag (${isDeloadWeek}).
- Match the user's experience & equipment: prefer beginner drills first; do NOT assign "developing" exercises unnecessarily to a complete beginner or require unavailable equipment (e.g., skipping-rope if user has none).
- ONLY use exerciseId values from this exact allowed catalog: ${catalogLines}.
- AVOID these exercises flagged for pain/discomfort: ${avoidedExercises.length ? avoidedExercises.join(', ') : 'none'}.
- Every day must include warm-up/mobility, technical/main work, and appropriate cooldown or conditioning (except Sunday stays gentle).
- Output constraints: include 3 to 7 exercises per day, durationMinutes between 20 and 75, sets between 1 and 5, restSec between 15 and 120, and (when provided) durationSec between 15 and 600.`;

  const prompt = `Build a personalized 7-day FightLab weekly training plan.
User Profile: ${JSON.stringify(profile)}
Recent Performance & Feedback: ${recentFeedbackSummary || 'No completed workouts yet — design a clean beginner Week 1 foundation.'}
Extra Request Note: ${requestNote || 'Balanced progression prioritizing Muay Thai and striking fundamentals.'}
Return strictly valid JSON matching the schema.`;

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              weekLabel: { type: 'string' },
              coachNote: { type: 'string' },
              isDeloadWeek: { type: 'boolean' },
              days: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day: {
                      type: 'string',
                      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                    },
                    title: { type: 'string' },
                    focus: { type: 'string' },
                    disciplines: { type: 'array', items: { type: 'string' } },
                    intensity: {
                      type: 'string',
                      enum: ['Low', 'Light-Moderate', 'Moderate', 'Moderate-High', 'Active Recovery'],
                    },
                    durationMinutes: { type: 'number' },
                    isActiveRecovery: { type: 'boolean' },
                    recoveryGuidance: { type: 'string' },
                    exercises: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          exerciseId: { type: 'string' },
                          section: {
                            type: 'string',
                            enum: ['warm-up', 'mobility', 'technical', 'main', 'conditioning', 'cooldown'],
                          },
                          sets: { type: 'number' },
                          reps: { type: 'string' },
                          durationSec: { type: 'number' },
                          restSec: { type: 'number' },
                          techniqueNote: { type: 'string' },
                        },
                        required: ['exerciseId', 'section', 'sets', 'restSec', 'techniqueNote'],
                      },
                    },
                  },
                  required: [
                    'day',
                    'title',
                    'focus',
                    'disciplines',
                    'intensity',
                    'durationMinutes',
                    'isActiveRecovery',
                    'recoveryGuidance',
                    'exercises',
                  ],
                },
              },
            },
            required: ['weekLabel', 'coachNote', 'isDeloadWeek', 'days'],
          },
        },
      }),
      55000
    );

    const jsonData = safeExtractJson(interaction.output_text);
    const validated = AIPlanResponseSchema.safeParse(jsonData);
    if (!validated.success) {
      throw new ApiServiceError(
        502,
        'INVALID_PLAN_FORMAT',
        'AI returned an incomplete weekly plan format. Your existing saved plan was preserved.'
      );
    }

    // Filter out any unknown exercise IDs defensively
    const allowedSet = new Set(allowedExerciseIds);
    const sanitizedDays = validated.data.days.map((day) => ({
      ...day,
      exercises: day.exercises.filter(
        (ex) => allowedSet.has(ex.exerciseId) && !avoidedExercises.includes(ex.exerciseId)
      ),
    }));

    return { plan: { ...validated.data, days: sanitizedDays }, model };
  } catch (err) {
    throw mapGeminiError(err, { model, apiKey });
  }
}

export async function handleNutritionRequest(body: unknown) {
  const parsed = NutritionRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiServiceError(400, 'INVALID_INPUT', 'Invalid nutrition request.');
  }

  const { client: ai, model, apiKey } = getGeminiConfig();
  const { profile, goalNote, recentFatigueLevel } = parsed.data;

  const systemInstruction = `You are a sports nutrition educator supporting a young adult beginner training MMA at home.
${SAFETY_SYSTEM_RULES}
- Respect the user's exact dietary preference (vegetarian, eggetarian, non-vegetarian, or vegan), food allergies, budget, and preference for commonly available Indian foods (roti, rice, dal, eggs, milk, curd, paneer, soy chunks, chana, rajma, fruits, vegetables).
- Never assume meat or eggs if the user is vegetarian or vegan.
- Avoid medical prescriptions, extreme calorie deficits, or competition weight-cutting.
- Always include a clear educational disclaimer.`;

  const prompt = `Generate personalized everyday nutrition & recovery guidance for this profile:
${JSON.stringify(profile)}
Recent fatigue rating (1-5): ${recentFatigueLevel ?? 'Not reported yet'}
Extra note: ${goalNote || 'Focus on steady training energy, recovery, hydration, and affordable everyday meals.'}
Return valid JSON matching the schema.`;

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              dailyHydrationNote: { type: 'string' },
              sleepGuidance: { type: 'string' },
              recoveryRecommendation: { type: 'string' },
              preWorkoutIdeas: { type: 'array', items: { type: 'string' } },
              postWorkoutIdeas: { type: 'array', items: { type: 'string' } },
              sampleDayMeals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    meal: { type: 'string' },
                    timing: { type: 'string' },
                    suggestion: { type: 'string' },
                    purpose: { type: 'string' },
                  },
                  required: ['meal', 'timing', 'suggestion', 'purpose'],
                },
              },
              educationPoints: { type: 'array', items: { type: 'string' } },
              disclaimer: { type: 'string' },
            },
            required: [
              'summary',
              'dailyHydrationNote',
              'sleepGuidance',
              'recoveryRecommendation',
              'preWorkoutIdeas',
              'postWorkoutIdeas',
              'sampleDayMeals',
              'educationPoints',
              'disclaimer',
            ],
          },
        },
      }),
      45000
    );

    const jsonData = safeExtractJson(interaction.output_text);
    const validated = NutritionResponseSchema.safeParse(jsonData);
    if (!validated.success) {
      throw new ApiServiceError(
        502,
        'INVALID_NUTRITION_FORMAT',
        'AI returned an unexpected nutrition format. Existing guidance was kept.'
      );
    }
    return { guidance: validated.data, model };
  } catch (err) {
    throw mapGeminiError(err, { model, apiKey });
  }
}

export async function handleVideoAnalysisRequest(body: unknown) {
  const parsed = VideoAnalysisRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiServiceError(
      400,
      'INVALID_INPUT',
      'Please upload a valid workout video clip so keyframes can be analyzed.'
    );
  }

  const { client: ai, model, apiKey } = getGeminiConfig();
  const { fileName, durationSec, focusMovement, userNotes, frames, profile } = parsed.data;

  const systemInstruction = `You are a careful, safety-first Muay Thai and MMA striking coach analyzing sequential still keyframes extracted from a beginner's home workout video.
${SAFETY_SYSTEM_RULES}
Be honest about visual limitations:
- These are ${frames.length} sequential keyframes sampled from a ${durationSec}s video clip (${fileName}).
- Describe ONLY what is clearly visible (guard position, chin tuck, stance width, foot alignment, balance, visible hip/shoulder rotation, elbow extension, clutter/safety environment).
- If body parts are cropped, blurry, badly lit, or off-camera, state that explicitly in confidenceNote instead of guessing.
- Never claim to measure exact punch speed, PSI, or competition readiness from video frames.
- Give actionable, encouraging beginner corrections and concrete home shadowboxing drills.`;

  const contentBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [
    {
      type: 'text',
      text: `Analyze this beginner's striking form sequence.
Movement focus: ${focusMovement}
Clip duration: ${durationSec}s (${frames.length} frames in chronological order: ${frames.map((f) => f.timeLabel).join(', ')})
User notes: ${userNotes || 'None provided.'}
User profile context: ${JSON.stringify(profile ?? {})}

Evaluate:
1. Guard Check (hand height, elbows protecting ribs, chin protection, off-hand return)
2. Stance & Footwork (width, knee softness, balance, heel positioning)
3. Hip Rotation & Balance (weight transfer, torso leaning, pivoting)
4. Breathing & Tempo (visible composure, rhythm cues to apply)
5. Key strengths, priority corrections, recommended solo drills, safety observations, and frame-by-frame observations tied to the provided timestamps.
Return valid JSON matching the schema.`,
    },
  ];

  for (const frame of frames) {
    contentBlocks.push({
      type: 'image',
      mime_type: frame.mimeType,
      data: frame.dataBase64,
    });
  }

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model,
        input: contentBlocks as never,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              focusMovement: { type: 'string' },
              summary: { type: 'string' },
              confidenceNote: { type: 'string' },
              guardCheck: { type: 'string' },
              stanceAndFootwork: { type: 'string' },
              hipRotationAndBalance: { type: 'string' },
              breathingAndTempo: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              priorityCorrections: { type: 'array', items: { type: 'string' } },
              recommendedDrills: { type: 'array', items: { type: 'string' } },
              safetyNotes: { type: 'array', items: { type: 'string' } },
              timestampedObservations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    timeLabel: { type: 'string' },
                    observation: { type: 'string' },
                    cue: { type: 'string' },
                  },
                  required: ['timeLabel', 'observation', 'cue'],
                },
              },
            },
            required: [
              'focusMovement',
              'summary',
              'confidenceNote',
              'guardCheck',
              'stanceAndFootwork',
              'hipRotationAndBalance',
              'breathingAndTempo',
              'strengths',
              'priorityCorrections',
              'recommendedDrills',
              'safetyNotes',
              'timestampedObservations',
            ],
          },
        },
      }),
      55000
    );

    const jsonData = safeExtractJson(interaction.output_text);
    const validated = VideoAnalysisSchema.safeParse(jsonData);
    if (!validated.success) {
      throw new ApiServiceError(
        502,
        'INVALID_VIDEO_ANALYSIS_FORMAT',
        'AI returned an incomplete form analysis. Please try another clip angle or retry.'
      );
    }

    return {
      analysis: {
        ...validated.data,
        id: `vid-${Date.now()}`,
        fileName,
        analyzedAt: new Date().toISOString(),
        durationSec,
        frameCountAnalyzed: frames.length,
      },
      model,
    };
  } catch (err) {
    throw mapGeminiError(err, { model, apiKey });
  }
}

export function getHealthStatus() {
  return getGeminiHealthStatus();
}
