import type {
  AchievementBadge,
  CompletedSession,
  DailyWorkout,
  DayOfWeek,
  MeetingChecklistItem,
  NutritionGuidance,
  UserProfile,
  WeeklyPlan,
  WorkoutExerciseItem,
  WorkoutSectionType,
} from '../types';
import { EXERCISE_MAP } from '../data/exercises';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Fighter',
  age: 19,
  heightCm: 178,
  weightKg: 72,
  experience: 'complete-beginner',
  fitnessLevel: 'beginner',
  trainingLocation: 'home',
  equipment: {
    exerciseMat: true,
    skippingRope: true,
    punchingBag: false,
    gymEquipment: false,
    trainingPartner: false,
  },
  dailyTimeMinutes: 45,
  trainingDaysPerWeek: 6,
  goals: [
    'Practical self-defence foundations',
    'Long-term amateur MMA preparation',
    'Strength, stamina, mobility & speed',
    'Strong Muay Thai & striking technique',
    'Foundational wrestling & grappling movement',
  ],
  primaryFocus: ['Muay Thai', 'Boxing', 'Kickboxing', 'MMA Striking'],
  secondaryFocus: [
    'Wrestling stance & motion',
    'Level changes',
    'Solo grappling movement (BJJ/Judo basics)',
  ],
  injuriesOrLimitations: '',
  currentPainAreas: [],
  medicalClearanceAcknowledged: false,
  safetyDisclaimerAccepted: false,
  onboardingCompleted: false,
  dietary: {
    dietType: 'eggetarian',
    allergies: '',
    budget: 'moderate',
    preferIndianFoods: true,
    mealsPerDay: 4,
    dailyWaterLitersTarget: 3.0,
  },
  voice: {
    speechOutputEnabled: true,
    speechRate: 0.98,
    autoReadResponses: false,
    selectedVoiceURI: '',
  },
  ai: {
    coachingStyle: 'encouraging-beginner',
    includeTerminologyBreakdowns: true,
  },
  updatedAt: new Date().toISOString(),
};

export const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Beginner', minXP: 0, maxXP: 300 },
  { level: 2, title: 'Foundation Builder', minXP: 300, maxXP: 850 },
  { level: 3, title: 'Developing Fighter', minXP: 850, maxXP: 1750 },
  { level: 4, title: 'Intermediate', minXP: 1750, maxXP: 3200 },
  { level: 5, title: 'Advanced Foundation', minXP: 3200, maxXP: 5000 },
];

export function getLevelInfo(totalXP: number) {
  let current = LEVEL_THRESHOLDS[0];
  for (const tier of LEVEL_THRESHOLDS) {
    if (totalXP >= tier.minXP) current = tier;
  }
  const next = LEVEL_THRESHOLDS.find((t) => t.level === current.level + 1) ?? null;
  const span = next ? next.minXP - current.minXP : 1;
  const progress = next ? Math.min(100, Math.round(((totalXP - current.minXP) / span) * 100)) : 100;
  return {
    ...current,
    totalXP,
    nextLevelXP: next ? next.minXP : null,
    progressPercent: progress,
  };
}

export function getTotalXP(sessions: CompletedSession[]): number {
  return sessions.reduce((sum, s) => sum + (s.xpEarned || 0), 0);
}

export function calculateSessionXP(
  durationSeconds: number,
  completionPercent: number,
  difficultyRating: number
): number {
  const durationBonus = Math.min(60, Math.round(durationSeconds / 60));
  const completionBonus = Math.round((completionPercent / 100) * 60);
  const effortBonus = Math.min(20, Math.max(0, difficultyRating) * 4);
  return Math.max(15, Math.min(140, durationBonus + completionBonus + effortBonus));
}

export function calculateStreak(sessions: CompletedSession[], todayDate = new Date()): number {
  if (sessions.length === 0) return 0;
  const uniqueDates = Array.from(
    new Set(sessions.map((s) => s.date.slice(0, 10)))
  ).sort((a, b) => (a > b ? -1 : 1));

  const toDayKey = (d: Date) => d.toISOString().slice(0, 10);
  const todayKey = toDayKey(todayDate);
  const yesterday = new Date(todayDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDayKey(yesterday);

  // Streak stays alive if last session was today or yesterday
  if (uniqueDates[0] !== todayKey && uniqueDates[0] !== yesterdayKey) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1] + 'T00:00:00Z');
    const curr = new Date(uniqueDates[i] + 'T00:00:00Z');
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak++;
    } else if (diffDays > 1) {
      break;
    }
  }
  return streak;
}

export function computeAchievements(
  sessions: CompletedSession[],
  safetyAccepted: boolean
): AchievementBadge[] {
  const total = sessions.length;
  const streak = calculateStreak(sessions);
  const muayThaiCount = sessions.filter((s) =>
    s.disciplines.some((d) => d === 'Muay Thai' || d === 'MMA Striking')
  ).length;
  const wrestlingCount = sessions.filter((s) =>
    s.disciplines.some((d) => d === 'Wrestling' || d === 'BJJ Concept')
  ).length;
  const activeRecoveryCount = sessions.filter(
    (s) => s.day === 'Sunday' || s.disciplines.includes('Recovery')
  ).length;
  const totalHours = sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 3600;

  const firstDate = sessions.length > 0 ? sessions[sessions.length - 1].date : undefined;

  return [
    {
      id: 'safety-first',
      title: 'Safety-First Mindset',
      description: 'Completed safety onboarding and acknowledged solo training boundaries.',
      unlockedAt: safetyAccepted ? firstDate || new Date().toISOString() : undefined,
      progressCurrent: safetyAccepted ? 1 : 0,
      progressTarget: 1,
      category: 'safety',
    },
    {
      id: 'first-workout',
      title: 'First Workout Completed',
      description: 'Logged your very first FightLab training session.',
      unlockedAt: total >= 1 ? sessions[sessions.length - 1]?.date : undefined,
      progressCurrent: Math.min(1, total),
      progressTarget: 1,
      category: 'milestone',
    },
    {
      id: 'streak-7',
      title: 'Seven-Day Consistency Milestone',
      description: 'Trained or actively recovered across 7 consecutive days.',
      unlockedAt: streak >= 7 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(7, streak),
      progressTarget: 7,
      category: 'consistency',
    },
    {
      id: 'muay-thai-week',
      title: 'First Muay Thai Foundation Week',
      description: 'Completed 3 Muay Thai or MMA striking sessions.',
      unlockedAt: muayThaiCount >= 3 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(3, muayThaiCount),
      progressTarget: 3,
      category: 'discipline',
    },
    {
      id: 'grappling-base',
      title: 'Grounded Base Explorer',
      description: 'Completed 2 wrestling or solo grappling movement sessions.',
      unlockedAt: wrestlingCount >= 2 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(2, wrestlingCount),
      progressTarget: 2,
      category: 'discipline',
    },
    {
      id: 'ten-workouts',
      title: '10 Workouts Completed',
      description: 'Built real momentum with 10 logged training sessions.',
      unlockedAt: total >= 10 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(10, total),
      progressTarget: 10,
      category: 'milestone',
    },
    {
      id: 'recovery-respect',
      title: 'Smart Recovery Habit',
      description: 'Completed a dedicated Sunday active-recovery session.',
      unlockedAt: activeRecoveryCount >= 1 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(1, activeRecoveryCount),
      progressTarget: 1,
      category: 'safety',
    },
    {
      id: 'first-month',
      title: 'First Month Completed',
      description: 'Accumulated 20+ completed training sessions (never forcing pain).',
      unlockedAt: total >= 20 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(20, total),
      progressTarget: 20,
      category: 'milestone',
    },
    {
      id: 'ten-hours',
      title: '10 Mat Hours Logged',
      description: 'Completed 10 cumulative hours of focused home practice.',
      unlockedAt: totalHours >= 10 ? sessions[0]?.date : undefined,
      progressCurrent: Math.min(10, Math.round(totalHours * 10) / 10),
      progressTarget: 10,
      category: 'consistency',
    },
  ];
}

export interface AdaptationResult {
  newDifficultyScale: number;
  isDeloadWeek: boolean;
  recoveryStatus: 'Fresh & Ready' | 'Moderate Load' | 'Prioritize Recovery' | 'Pain Caution Active';
  coachAdvice: string;
  updatedAvoidedExercises: string[];
}

/**
 * Rule-based automatic difficulty adaptation engine.
 * Never increases difficulty solely because of a streak.
 */
export function evaluateDifficultyAdaptation(
  currentScale: number,
  recentSessions: CompletedSession[],
  existingAvoided: string[]
): AdaptationResult {
  const avoidedSet = new Set(existingAvoided);
  if (recentSessions.length === 0) {
    return {
      newDifficultyScale: currentScale,
      isDeloadWeek: false,
      recoveryStatus: 'Fresh & Ready',
      coachAdvice: 'Start calmly and focus purely on learning clean stance, guard, and breathing.',
      updatedAvoidedExercises: Array.from(avoidedSet),
    };
  }

  const last = recentSessions[0];
  const window = recentSessions.slice(0, 5);
  const avgDiff =
    window.reduce((sum, s) => sum + s.feedback.difficultyRating, 0) / window.length;
  const avgFatigue =
    window.reduce((sum, s) => sum + s.feedback.fatigueRating, 0) / window.length;
  const avgCompletion =
    window.reduce((sum, s) => sum + s.completionPercent, 0) / window.length;

  let nextScale = currentScale;
  let isDeload = false;
  let recoveryStatus: AdaptationResult['recoveryStatus'] = 'Fresh & Ready';
  let coachAdvice = 'Steady beginner pace. Keep sharpening technique over speed.';

  if (last.feedback.painReported) {
    last.feedback.difficultExercises.forEach((id) => avoidedSet.add(id));
    nextScale = Math.max(0.75, Math.round((currentScale - 0.1) * 100) / 100);
    recoveryStatus = 'Pain Caution Active';
    coachAdvice =
      'Pain was reported in your last session. We have paused flagged movements and lowered intensity. Stop any painful drill and consider medical or physio advice if pain persists.';
    return {
      newDifficultyScale: nextScale,
      isDeloadWeek: true,
      recoveryStatus,
      coachAdvice,
      updatedAvoidedExercises: Array.from(avoidedSet),
    };
  }

  // Periodic deload every 4th week (~24 sessions) or high accumulated fatigue
  const shouldDeloadForCycle = recentSessions.length >= 20 && recentSessions.length % 24 < 4;
  if (avgFatigue >= 4.0 || last.feedback.fatigueRating >= 5 || shouldDeloadForCycle) {
    isDeload = true;
    nextScale = Math.max(0.75, Math.round((currentScale - 0.1) * 100) / 100);
    recoveryStatus = 'Prioritize Recovery';
    coachAdvice = shouldDeloadForCycle
      ? 'Deload week triggered to let joints and nervous system recover cleanly before stepping up again.'
      : 'Elevated fatigue detected. Reducing volume slightly so your form stays sharp and safe.';
  } else if (avgDiff >= 4.2 || avgCompletion < 70) {
    nextScale = Math.max(0.75, Math.round((currentScale - 0.08) * 100) / 100);
    recoveryStatus = 'Moderate Load';
    coachAdvice =
      'Recent sessions felt challenging. We trimmed repetitions slightly so you can build clean control first.';
  } else if (
    window.length >= 3 &&
    avgCompletion >= 90 &&
    avgDiff <= 2.4 &&
    avgFatigue <= 2.6
  ) {
    // Only increase gradually when performance is COMFORTABLE and consistent across 3+ sessions
    nextScale = Math.min(1.35, Math.round((currentScale + 0.06) * 100) / 100);
    recoveryStatus = 'Fresh & Ready';
    coachAdvice =
      'Consistent, comfortable completions across recent sessions. Slightly increasing challenge while keeping strict form.';
  } else if (avgFatigue >= 3.0) {
    recoveryStatus = 'Moderate Load';
    coachAdvice = 'Solid work load. Keep hydrating well and hit your Sunday active recovery.';
  }

  return {
    newDifficultyScale: nextScale,
    isDeloadWeek: isDeload,
    recoveryStatus,
    coachAdvice,
    updatedAvoidedExercises: Array.from(avoidedSet),
  };
}

function makeItem(
  exerciseId: string,
  section: WorkoutSectionType,
  dayKey: string,
  idx: number,
  scale: number,
  durationScale: number,
  customNote?: string
): WorkoutExerciseItem {
  const def = EXERCISE_MAP[exerciseId] ?? EXERCISE_MAP['jumping-jacks'];
  const effectiveSets = Math.max(
    1,
    Math.min(5, Math.round(def.defaultSets * (section === 'technical' ? 1 : durationScale)))
  );
  const scaledDuration = def.defaultDurationSec
    ? Math.max(20, Math.round((def.defaultDurationSec * scale * durationScale) / 5) * 5)
    : undefined;

  let reps = def.defaultReps;
  if (reps && scale !== 1) {
    const match = reps.match(/(\d+)/);
    if (match) {
      const base = parseInt(match[1], 10);
      const adj = Math.max(4, Math.round(base * scale));
      reps = reps.replace(/\d+/, String(adj));
    }
  }

  return {
    id: `${dayKey}-${idx}-${def.id}`,
    exerciseId: def.id,
    name: def.name,
    section,
    objective: def.objective,
    sets: effectiveSets,
    reps: scaledDuration ? undefined : reps,
    durationSec: scaledDuration,
    restSec: Math.max(20, Math.round(def.defaultRestSec * (scale < 0.9 ? 1.15 : 1))),
    difficulty: def.difficulty,
    techniqueNote: customNote || def.cues[0] || def.explanation,
    safetyNote: def.safetyWarning,
    completedSets: 0,
  };
}

export function buildStructuredWeeklyPlan(
  profile: UserProfile,
  options?: {
    difficultyScale?: number;
    isDeloadWeek?: boolean;
    avoidedExercises?: string[];
    version?: number;
    coachNote?: string;
  }
): WeeklyPlan {
  const scale = options?.isDeloadWeek
    ? Math.min(options?.difficultyScale ?? 0.85, 0.85)
    : (options?.difficultyScale ?? 1.0);
  const targetDuration = profile.dailyTimeMinutes || 45;
  const durationScale = targetDuration === 30 ? 0.75 : targetDuration === 60 ? 1.25 : 1.0;
  const avoided = new Set(options?.avoidedExercises ?? []);
  const hasRope = profile.equipment.skippingRope;
  const warmupCardio = hasRope ? 'skipping-rope' : 'jumping-jacks';

  const pickSafe = (id: string, fallback: string) => (avoided.has(id) ? fallback : id);

  const daySpecs: Array<{
    day: DayOfWeek;
    title: string;
    focus: string;
    disciplines: DailyWorkout['disciplines'];
    intensity: DailyWorkout['intensity'];
    durationMinutes: number;
    isActiveRecovery: boolean;
    recoveryGuidance: string;
    items: Array<[string, WorkoutSectionType, string?]>;
  }> = [
    {
      day: 'Monday',
      title: 'Muay Thai Stance, Guard & Teep',
      focus: 'Primary Striking Foundation',
      disciplines: ['Muay Thai', 'Conditioning'],
      intensity: options?.isDeloadWeek ? 'Light-Moderate' : 'Moderate',
      durationMinutes: targetDuration,
      isActiveRecovery: false,
      recoveryGuidance: 'Light calf stretching after session and 3L hydration goal across the day.',
      items: [
        [pickSafe(warmupCardio, 'jumping-jacks'), 'warm-up', 'Easy rhythm to wake up calves and breathing.'],
        ['shoulder-circles', 'mobility'],
        ['hip-mobility', 'mobility'],
        ['fighting-stance', 'technical', 'Focus on railroad-track base and relaxed shoulders.'],
        ['guard-positioning', 'technical', 'Keep elbows close to ribs and vision clear.'],
        [pickSafe('muay-thai-teep', 'balance-pivot'), 'main', 'Slow chamber first — zero wall contact.'],
        [pickSafe('jab', 'guard-positioning'), 'main', 'Snap straight out and straight back to guard.'],
        [pickSafe('squats', 'glute-bridges'), 'conditioning'],
        [pickSafe('plank', 'dead-bugs'), 'conditioning'],
      ],
    },
    {
      day: 'Tuesday',
      title: 'Boxing Footwork & 1–2 Rhythm',
      focus: 'Precision Straight Punches & Defense',
      disciplines: ['Boxing', 'Strength'],
      intensity: options?.isDeloadWeek ? 'Light-Moderate' : 'Moderate',
      durationMinutes: targetDuration,
      isActiveRecovery: false,
      recoveryGuidance: 'Shake out wrists/forearms and get 7.5–9 hours sleep tonight.',
      items: [
        ['jumping-jacks', 'warm-up'],
        ['shoulder-circles', 'mobility'],
        ['basic-footwork', 'technical', 'Move the foot closest to the direction first.'],
        ['jab', 'technical'],
        ['cross', 'technical', 'Turn rear hip and pivot rear ball of foot.'],
        ['jab-cross-combo', 'main', 'Relaxed flow: 1–2, reset guard, exhale.'],
        ['slip-defense', 'main', 'Tiny head shift off center using soft knees.'],
        [pickSafe('pushups', 'glute-bridges'), 'conditioning'],
        ['dead-bugs', 'conditioning'],
      ],
    },
    {
      day: 'Wednesday',
      title: 'Wrestling Stance & Solo Grappling',
      focus: 'Level Changes, Balance & Hip Movement',
      disciplines: ['Wrestling', 'BJJ Concept', 'Mobility'],
      intensity: 'Light-Moderate',
      durationMinutes: Math.max(30, targetDuration - 5),
      isActiveRecovery: false,
      recoveryGuidance: 'Low-impact day for shoulders. Focus on hip mobility and deep breathing.',
      items: [
        ['hip-mobility', 'warm-up'],
        ['shoulder-circles', 'mobility'],
        ['wrestling-stance', 'technical', 'Bend knees, keep spine flat and eyes forward.'],
        ['stance-and-motion', 'technical'],
        [pickSafe('level-change', 'squats'), 'main', 'Drop elevation like an elevator — never bow forward.'],
        ['hip-escape', 'main', 'Roll cleanly onto one shoulder to create space (solo concept only).'],
        [pickSafe('lunges', 'glute-bridges'), 'conditioning'],
        ['side-plank', 'conditioning'],
        ['glute-bridges', 'cooldown'],
      ],
    },
    {
      day: 'Thursday',
      title: 'Muay Thai Knees & Kickboxing Balance',
      focus: 'Single-Leg Control & Upright Defense',
      disciplines: ['Muay Thai', 'Kickboxing', 'Conditioning'],
      intensity: options?.isDeloadWeek ? 'Moderate' : 'Moderate-High',
      durationMinutes: targetDuration,
      isActiveRecovery: false,
      recoveryGuidance: 'Prioritize protein + complex carbs after training and elevate feet 5 min if calves feel tight.',
      items: [
        [pickSafe(warmupCardio, 'jumping-jacks'), 'warm-up'],
        ['hip-mobility', 'mobility'],
        ['balance-pivot', 'technical', 'Turn supporting foot to protect knee joints.'],
        [pickSafe('beginner-knee', 'balance-pivot'), 'main', 'Drive knee tall, keep opposite hand guarding jaw.'],
        [pickSafe('muay-thai-teep', 'fighting-stance'), 'main'],
        ['jab-cross-combo', 'main', 'Blend 1–2 straight into balanced guard exit.'],
        [pickSafe('mountain-climbers', 'plank'), 'conditioning'],
        [pickSafe('calf-raises', 'glute-bridges'), 'conditioning'],
      ],
    },
    {
      day: 'Friday',
      title: 'MMA Striking Integration & Core',
      focus: 'Linking Punches, Movement & Posture',
      disciplines: ['MMA Striking', 'Wrestling', 'Strength'],
      intensity: options?.isDeloadWeek ? 'Light-Moderate' : 'Moderate',
      durationMinutes: targetDuration,
      isActiveRecovery: false,
      recoveryGuidance: 'Focus on crisp quality rather than exhaustion. Prepare for Saturday conditioning.',
      items: [
        ['jumping-jacks', 'warm-up'],
        ['shoulder-circles', 'mobility'],
        ['fighting-stance', 'technical'],
        ['jab-cross-combo', 'main', 'Add subtle footwork step between 1–2 sets.'],
        ['slip-defense', 'main'],
        [pickSafe('sprawl-slow', 'plank'), 'main', 'Controlled wide step-back — never slam hips on hard floor.'],
        [pickSafe('pushups', 'glute-bridges'), 'conditioning'],
        [pickSafe('squats', 'glute-bridges'), 'conditioning'],
        ['dead-bugs', 'cooldown'],
      ],
    },
    {
      day: 'Saturday',
      title: 'Engine, Rope & Athletic Conditioning',
      focus: 'Stamina, Speed & Whole-Body Resilience',
      disciplines: ['Conditioning', 'Boxing', 'Kickboxing'],
      intensity: options?.isDeloadWeek ? 'Light-Moderate' : 'Moderate-High',
      durationMinutes: targetDuration,
      isActiveRecovery: false,
      recoveryGuidance: 'Big hydration refill and generous sleep tonight ahead of Sunday active recovery.',
      items: [
        [pickSafe(warmupCardio, 'jumping-jacks'), 'warm-up'],
        ['hip-mobility', 'mobility'],
        ['basic-footwork', 'technical'],
        [pickSafe('burpees', 'squats'), 'main', 'Beginner step-back burpees — smooth breathing.'],
        [pickSafe('skipping-rope', 'jumping-jacks'), 'main'],
        [pickSafe('mountain-climbers', 'dead-bugs'), 'conditioning'],
        [pickSafe('lunges', 'glute-bridges'), 'conditioning'],
        ['calf-raises', 'conditioning'],
        ['shoulder-circles', 'cooldown'],
      ],
    },
    {
      day: 'Sunday',
      title: 'Active Recovery & Mobility Reset',
      focus: 'Light Movement, Breathing & Joint Care',
      disciplines: ['Recovery', 'Mobility'],
      intensity: 'Active Recovery',
      durationMinutes: 25,
      isActiveRecovery: true,
      recoveryGuidance: 'Keep effort effortless (2–3 out of 10). Never turn recovery day into another hard session.',
      items: [
        ['walking-recovery', 'warm-up', 'Easy conversational pace with calm nasal breathing.'],
        ['shoulder-circles', 'mobility'],
        ['hip-mobility', 'mobility'],
        ['glute-bridges', 'cooldown', 'Slow controlled activation to wake up glutes.'],
        ['fighting-stance', 'technical', 'Optional 1–2 min very light posture check only.'],
      ],
    },
  ];

  const now = new Date().toISOString();
  const days: DailyWorkout[] = daySpecs.map((spec) => ({
    id: `day-${spec.day.toLowerCase()}-v${options?.version ?? 1}`,
    day: spec.day,
    title: spec.title,
    focus: spec.focus,
    disciplines: spec.disciplines,
    intensity: spec.intensity,
    durationMinutes: spec.durationMinutes,
    isActiveRecovery: spec.isActiveRecovery,
    recoveryGuidance: spec.recoveryGuidance,
    exercises: spec.items.map(([id, section, note], idx) =>
      makeItem(
        id,
        section,
        spec.day.toLowerCase(),
        idx,
        spec.isActiveRecovery ? 1 : scale,
        spec.isActiveRecovery ? 1 : durationScale,
        note
      )
    ),
  }));

  return {
    id: `plan-v${options?.version ?? 1}-${Date.now()}`,
    version: options?.version ?? 1,
    weekLabel: options?.isDeloadWeek
      ? 'Light Recovery & Technique Week'
      : 'Week 1: Striking & Wrestling Foundations',
    createdAt: now,
    updatedAt: now,
    source: 'local-structured',
    isDeloadWeek: Boolean(options?.isDeloadWeek),
    difficultyScale: scale,
    targetDurationMinutes: targetDuration,
    coachNote:
      options?.coachNote ||
      'Prioritizes Muay Thai, boxing, and kickboxing fundamentals while building wrestling balance and solo grappling awareness with Sunday reserved for active recovery.',
    days,
  };
}

export function getTodayDayName(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const map: DayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  return map[jsDay];
}

export function buildDefaultNutritionGuidance(profile: UserProfile): NutritionGuidance {
  const { dietary, weightKg } = profile;
  const approxProteinMin = Math.round(weightKg * 1.4);
  const approxProteinMax = Math.round(weightKg * 1.8);
  const indian = dietary.preferIndianFoods;

  const isVeg = dietary.dietType === 'vegetarian' || dietary.dietType === 'vegan';
  const isEgg = dietary.dietType === 'eggetarian';
  const isVegan = dietary.dietType === 'vegan';

  const proteinSources = isVegan
    ? indian
      ? 'dal, rajma, chana, soy chunks, tofu, roasted peanuts & sprouts'
      : 'lentils, chickpeas, tofu, beans & soy protein'
    : isVeg
    ? indian
      ? 'dal, paneer, curd/dahi, milk, soy chunks, chana & rajma'
      : 'Greek yogurt, cottage cheese, lentils, beans & milk'
    : isEgg
    ? indian
      ? 'boiled/scrambled eggs, dal, paneer, curd, milk & soy chunks'
      : 'eggs, yogurt, cottage cheese, beans & oats'
    : indian
    ? 'eggs, chicken breast/curry, fish, dal, curd & paneer'
    : 'eggs, lean poultry, fish, yogurt & legumes';

  return {
    updatedAt: new Date().toISOString(),
    source: 'local-default',
    summary: `Balanced beginner fuel plan around ~${approxProteinMin}–${approxProteinMax}g protein daily to support home MMA training, muscle recovery, and steady energy at ${weightKg} kg body weight without restrictive dieting.`,
    dailyHydrationNote: `Aim for about ${dietary.dailyWaterLitersTarget}L of water across the day (${Math.round(dietary.dailyWaterLitersTarget * 4)} standard 250ml glasses), sipping extra around sweaty skipping or conditioning days.`,
    sleepGuidance: 'Target 7.5 to 9 hours of consistent sleep. Most muscle repair, coordination memory, and mood recovery happen overnight.',
    recoveryRecommendation: 'Respect Sunday active recovery, stretch tight hips and calves lightly, and eat balanced meals rather than skipping dinner after training.',
    preWorkoutIdeas: indian
      ? [
          '1 banana + a handful of roasted peanuts (45–60 min before)',
          'Small bowl of poha or upma with light curd (60–90 min before)',
          '2 slices whole-wheat toast + peanut butter (45–60 min before)',
        ]
      : [
          '1 banana with a spoon of peanut butter (45 min before)',
          'Small bowl of oats with fruit (60–90 min before)',
          'Whole-grain toast with honey (45 min before)',
        ],
    postWorkoutIdeas: isVegan
      ? [
          indian
            ? 'Soy chunk bhurji with 2 roti + cucumber salad'
            : 'Tofu stir-fry with rice and mixed vegetables',
          indian
            ? 'Moong dal chilla with green chutney & sprouts'
            : 'Lentil soup with whole-grain bread & fruit',
        ]
      : isEgg
      ? [
          indian
            ? '3 boiled eggs or egg bhurji + 2 roti + dal'
            : '3 scrambled eggs on whole-grain toast + fruit',
          indian
            ? 'Paneer + rice + thick dal + a bowl of curd'
            : 'Yogurt bowl with oats, nuts, and berries',
        ]
      : isVeg
      ? [
          indian
            ? 'Paneer bhurji or soy chunks + 2 roti + curd'
            : 'Cottage cheese bowl with fruit and oats',
          indian
            ? 'Rajma/chana chawal + small bowl of dahi'
            : 'Bean rice bowl with roasted vegetables',
        ]
      : [
          indian
            ? 'Eggs or grilled/light chicken curry + rice + dal + salad'
            : 'Lean chicken or fish + rice + mixed vegetables',
          indian
            ? 'Curd + banana + boiled eggs'
            : 'Greek yogurt with fruit and toasted seeds',
        ],
    sampleDayMeals: [
      {
        meal: 'Breakfast',
        timing: 'Morning',
        suggestion: isVegan
          ? indian
            ? 'Besan or moong dal chilla with vegetables & a banana'
            : 'Oats with soy milk, peanut butter & fruit'
          : isEgg
          ? indian
            ? '3 eggs (omelette/boiled) + 2 roti or toast + fruit'
            : '3 eggs + whole-grain toast + seasonal fruit'
          : indian
          ? 'Poha/paratha paired with curd & paneer/sprouts'
          : 'Yogurt or eggs paired with oats and fruit',
        purpose: 'Steady carbohydrates and morning protein.',
      },
      {
        meal: 'Lunch',
        timing: 'Mid-day',
        suggestion: indian
          ? `Rice or 2–3 roti + thick dal + seasonal sabzi + ${isVegan ? 'soy/chana' : 'curd/paneer'}`
          : `Whole grains + vegetables + protein (${proteinSources.split(',')[0]})`,
        purpose: 'Sustained energy for afternoon and evening training.',
      },
      {
        meal: 'Pre-Workout Snack',
        timing: '45–60 min pre-training',
        suggestion: indian
          ? '1 banana or small bowl of murmura/oats + water'
          : '1 piece of fruit + light glass of water',
        purpose: 'Quick, easy-to-digest energy without stomach heaviness.',
      },
      {
        meal: 'Dinner',
        timing: 'Post-workout / Evening',
        suggestion: indian
          ? `Balanced plate with ${proteinSources} + 2 roti or rice + cooked veggies`
          : `Balanced protein + starch + colorful vegetables`,
        purpose: 'Replenish energy stores and support overnight muscle repair.',
      },
    ],
    educationPoints: [
      `Key everyday protein staples for your setup: ${proteinSources}.`,
      'Consistency matters more than perfection — eat regular, balanced home meals.',
      'Avoid rapid weight cuts, starvation diets, or extreme fluid restriction. Youth athletes need full energy for growth and recovery.',
      dietary.allergies
        ? `Allergy note remembered: avoid ${dietary.allergies}. Always double-check labels and ingredients.`
        : 'Add any allergies in Settings so meal guidance always respects them.',
    ],
    disclaimer:
      'General educational nutrition guidance only — not a medical prescription or personalized clinical diet plan. Consult a qualified doctor or registered dietitian for specific health needs.',
  };
}

export function createDefaultMeetingChecklist(): MeetingChecklistItem[] {
  return [
    {
      id: 'public-venue',
      label: 'Confirmed a supervised martial arts gym, studio, or public community hall (never private homes).',
      checked: false,
      required: true,
    },
    {
      id: 'trusted-contact',
      label: 'Informed a trusted friend or family member of location, partner name, and expected return time.',
      checked: false,
      required: true,
    },
    {
      id: 'gear-check',
      label: 'Both partners bringing appropriate gear (mouthguard, wraps, gloves, shin guards if doing partner drills).',
      checked: false,
      required: true,
    },
    {
      id: 'light-agreement',
      label: 'Agreed upfront: technical pad/shadow/light-control drills ONLY — zero hard sparring or ego fighting.',
      checked: false,
      required: true,
    },
    {
      id: 'stop-rule',
      label: 'Agreed that either partner can pause or end the session instantly with zero pressure.',
      checked: false,
      required: true,
    },
    {
      id: 'no-unsupervised-subs',
      label: 'Committed to zero unsupervised chokes, joint locks, or throws on concrete/thin mats.',
      checked: false,
      required: true,
    },
  ];
}
