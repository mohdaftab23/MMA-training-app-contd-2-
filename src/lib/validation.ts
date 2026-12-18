import { z } from 'zod';

export const VideoAnalysisSchema = z.object({
  focusMovement: z.string().min(1),
  summary: z.string().min(1),
  confidenceNote: z.string().min(1),
  guardCheck: z.string().min(1),
  stanceAndFootwork: z.string().min(1),
  hipRotationAndBalance: z.string().min(1),
  breathingAndTempo: z.string().min(1),
  strengths: z.array(z.string()).min(1).max(6),
  priorityCorrections: z.array(z.string()).min(1).max(6),
  recommendedDrills: z.array(z.string()).min(1).max(6),
  safetyNotes: z.array(z.string()).min(1).max(5),
  timestampedObservations: z
    .array(
      z.object({
        timeLabel: z.string(),
        observation: z.string(),
        cue: z.string(),
      })
    )
    .max(8),
});

export const CoachRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
  context: z.object({
    profile: z.record(z.string(), z.unknown()).optional(),
    todayWorkout: z.record(z.string(), z.unknown()).optional(),
    recentSessions: z.array(z.record(z.string(), z.unknown())).max(10).optional(),
    avoidedExercises: z.array(z.string()).optional(),
    recoveryStatus: z.string().optional(),
  }),
});

export const PlanRequestSchema = z.object({
  profile: z.record(z.string(), z.unknown()),
  targetDurationMinutes: z.number().min(20).max(90),
  recentFeedbackSummary: z.string().max(2000).optional(),
  avoidedExercises: z.array(z.string()).optional(),
  difficultyScale: z.number().min(0.6).max(1.5).optional(),
  isDeloadWeek: z.boolean().optional(),
  allowedExerciseIds: z.array(z.string()).min(5),
  exerciseCatalog: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        discipline: z.string(),
        difficulty: z.string(),
        equipment: z.array(z.string()),
        soloSafe: z.boolean(),
      })
    )
    .max(200)
    .optional(),
  requestNote: z.string().max(600).optional(),
});

export const AIPlanResponseSchema = z.object({
  weekLabel: z.string(),
  coachNote: z.string(),
  isDeloadWeek: z.boolean(),
  days: z
    .array(
      z.object({
        day: z.enum([
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ]),
        title: z.string(),
        focus: z.string(),
        disciplines: z.array(z.string()).min(1),
        intensity: z.enum([
          'Low',
          'Light-Moderate',
          'Moderate',
          'Moderate-High',
          'Active Recovery',
        ]),
        durationMinutes: z.number().min(15).max(90),
        isActiveRecovery: z.boolean(),
        recoveryGuidance: z.string(),
        exercises: z
          .array(
            z.object({
              exerciseId: z.string(),
              section: z.enum([
                'warm-up',
                'mobility',
                'technical',
                'main',
                'conditioning',
                'cooldown',
              ]),
              sets: z.number().min(1).max(8),
              reps: z.string().optional(),
              durationSec: z.number().min(10).max(600).optional(),
              restSec: z.number().min(10).max(180),
              techniqueNote: z.string(),
            })
          )
          .min(3),
      })
    )
    .length(7),
});

export const NutritionRequestSchema = z.object({
  profile: z.record(z.string(), z.unknown()),
  goalNote: z.string().max(600).optional(),
  recentFatigueLevel: z.number().min(1).max(5).optional(),
});

export const NutritionResponseSchema = z.object({
  summary: z.string(),
  dailyHydrationNote: z.string(),
  sleepGuidance: z.string(),
  recoveryRecommendation: z.string(),
  preWorkoutIdeas: z.array(z.string()).min(2).max(5),
  postWorkoutIdeas: z.array(z.string()).min(2).max(5),
  sampleDayMeals: z
    .array(
      z.object({
        meal: z.string(),
        timing: z.string(),
        suggestion: z.string(),
        purpose: z.string(),
      })
    )
    .min(3)
    .max(6),
  educationPoints: z.array(z.string()).min(2).max(6),
  disclaimer: z.string(),
});

export const PartnerCardSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(2).max(60),
  cityArea: z.string().min(2).max(80),
  searchRadiusKm: z.number().min(1).max(100),
  experienceLevel: z.enum(['complete-beginner', 'foundation-3-6m', 'beginner-6-12m']),
  disciplines: z.array(z.string()).min(1).max(8),
  preferredDays: z
    .array(
      z.enum([
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ])
    )
    .min(1),
  preferredTimeWindow: z.string().min(2).max(60),
  venuePreference: z.enum([
    'supervised-gym',
    'martial-arts-studio',
    'community-sport-hall',
  ]),
  equipmentAvailable: z.array(z.string()),
  bio: z.string().max(400),
  updatedAt: z.string(),
});

export const BackupSnapshotSchema = z.object({
  schemaVersion: z.number(),
  profile: z.record(z.string(), z.unknown()),
  weeklyPlan: z.record(z.string(), z.unknown()),
  completedSessions: z.array(z.record(z.string(), z.unknown())),
  measurements: z.array(z.record(z.string(), z.unknown())),
});

export const VideoAnalysisRequestSchema = z.object({
  fileName: z.string().min(1).max(160),
  durationSec: z.number().min(0).max(300),
  focusMovement: z.string().min(1).max(120),
  userNotes: z.string().max(600).optional(),
  frames: z
    .array(
      z.object({
        timeLabel: z.string(),
        dataBase64: z.string().min(20),
        mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      })
    )
    .min(1)
    .max(6),
  profile: z.record(z.string(), z.unknown()).optional(),
});
