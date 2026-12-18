import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_PROFILE,
  buildDefaultNutritionGuidance,
  buildStructuredWeeklyPlan,
  calculateSessionXP,
  calculateStreak,
  computeAchievements,
  evaluateDifficultyAdaptation,
  getLevelInfo,
} from './progression';
import { EXERCISES, EXERCISE_MAP } from '../data/exercises';
import { getPoseForView } from './exerciseVisuals';
import type { CompletedSession, LibraryGroupCategory } from '../types';

function makeSession(overrides: Partial<CompletedSession> = {}): CompletedSession {
  return {
    id: `s-${Math.random()}`,
    workoutId: 'w-1',
    day: 'Monday',
    title: 'Muay Thai Stance, Guard & Teep',
    disciplines: ['Muay Thai', 'Conditioning'],
    date: '2026-12-18T10:00:00.000Z',
    durationSeconds: 2700,
    exercisesCompleted: 8,
    totalExercises: 9,
    completionPercent: 95,
    xpEarned: 110,
    feedback: {
      completedAll: true,
      difficultyRating: 2,
      fatigueRating: 2,
      breathingStaminaRating: 4,
      motivationRating: 4,
      painReported: false,
      painAreas: [],
      painNotes: '',
      difficultExercises: [],
      notes: '',
    },
    ...overrides,
  };
}

test('buildStructuredWeeklyPlan creates 7 days with Sunday reserved for active recovery', () => {
  const plan = buildStructuredWeeklyPlan(DEFAULT_USER_PROFILE);
  assert.equal(plan.days.length, 7);
  const sunday = plan.days.find((d) => d.day === 'Sunday');
  assert.ok(sunday);
  assert.equal(sunday.isActiveRecovery, true);
  assert.equal(sunday.intensity, 'Active Recovery');
});

test('evaluateDifficultyAdaptation pauses painful exercises and lowers intensity when pain is reported', () => {
  const painful = makeSession({
    feedback: {
      ...makeSession().feedback,
      painReported: true,
      painAreas: ['Knees'],
      difficultExercises: ['muay-thai-teep'],
    },
  });
  const res = evaluateDifficultyAdaptation(1.0, [painful], []);
  assert.equal(res.recoveryStatus, 'Pain Caution Active');
  assert.equal(res.isDeloadWeek, true);
  assert.ok(res.newDifficultyScale < 1.0);
  assert.ok(res.updatedAvoidedExercises.includes('muay-thai-teep'));
});

test('evaluateDifficultyAdaptation only increases challenge after 3+ comfortable sessions', () => {
  const sessions = [makeSession(), makeSession(), makeSession()];
  const res = evaluateDifficultyAdaptation(1.0, sessions, []);
  assert.ok(res.newDifficultyScale > 1.0);
  assert.equal(res.isDeloadWeek, false);
});

test('calculateStreak computes consecutive training days accurately', () => {
  const today = new Date('2026-12-18T12:00:00.000Z');
  const sessions = [
    makeSession({ date: '2026-12-18T08:00:00.000Z' }),
    makeSession({ date: '2026-12-17T08:00:00.000Z' }),
    makeSession({ date: '2026-12-16T08:00:00.000Z' }),
    makeSession({ date: '2026-12-13T08:00:00.000Z' }),
  ];
  assert.equal(calculateStreak(sessions, today), 3);
  assert.equal(calculateStreak([], today), 0);
});

test('level and achievements reflect only actual completed workouts', () => {
  assert.equal(getLevelInfo(0).level, 1);
  assert.equal(getLevelInfo(350).level, 2);
  const emptyBadges = computeAchievements([], false);
  assert.equal(emptyBadges.filter((b) => b.unlockedAt).length, 0);
  const oneBadges = computeAchievements([makeSession()], true);
  assert.ok(oneBadges.find((b) => b.id === 'first-workout')?.unlockedAt);
  assert.ok(calculateSessionXP(2700, 100, 3) >= 100);
});

test('buildDefaultNutritionGuidance respects vegetarian preference and Indian staples', () => {
  const vegProfile = {
    ...DEFAULT_USER_PROFILE,
    dietary: { ...DEFAULT_USER_PROFILE.dietary, dietType: 'vegetarian' as const, preferIndianFoods: true },
  };
  const guide = buildDefaultNutritionGuidance(vegProfile);
  assert.ok(guide.summary.includes('72 kg'));
  assert.ok(guide.sampleDayMeals.some((m) => m.suggestion.toLowerCase().includes('dal')));
});

test('expanded exercise library has 95+ unique drills covering all 13 categories and preserving all 30 original IDs', () => {
  assert.ok(EXERCISES.length >= 95, `Expected >= 95 exercises, got ${EXERCISES.length}`);

  const ids = new Set<string>();
  const duplicates: string[] = [];
  for (const ex of EXERCISES) {
    if (ids.has(ex.id)) duplicates.push(ex.id);
    ids.add(ex.id);
  }
  assert.deepEqual(duplicates, [], `Duplicate exercise IDs found: ${duplicates.join(', ')}`);

  const expectedCategories: LibraryGroupCategory[] = [
    'strength',
    'core',
    'conditioning',
    'muay-thai',
    'boxing',
    'kickboxing',
    'wrestling',
    'bjj',
    'judo',
    'footwork',
    'mobility',
    'flexibility',
    'recovery',
  ];
  for (const cat of expectedCategories) {
    const count = EXERCISES.filter((e) => e.libraryCategory === cat).length;
    assert.ok(count >= 1, `Expected category "${cat}" to have at least 1 exercise`);
  }

  const originalIds = [
    'pushups', 'squats', 'lunges', 'plank', 'side-plank', 'mountain-climbers',
    'jumping-jacks', 'burpees', 'glute-bridges', 'dead-bugs', 'calf-raises',
    'skipping-rope', 'hip-mobility', 'shoulder-circles', 'walking-recovery',
    'fighting-stance', 'guard-positioning', 'basic-footwork', 'jab', 'cross',
    'jab-cross-combo', 'slip-defense', 'muay-thai-teep', 'beginner-knee',
    'balance-pivot', 'wrestling-stance', 'stance-and-motion', 'level-change',
    'hip-escape', 'sprawl-slow',
  ];
  for (const id of originalIds) {
    assert.ok(EXERCISE_MAP[id], `Original exercise ID missing: ${id}`);
  }

  // Every relatedIds link must resolve to a valid exercise
  const brokenLinks: string[] = [];
  for (const ex of EXERCISES) {
    for (const rel of ex.relatedIds ?? []) {
      if (!EXERCISE_MAP[rel]) brokenLinks.push(`${ex.id} -> ${rel}`);
    }
  }
  assert.deepEqual(brokenLinks, [], `Broken relatedIds found: ${brokenLinks.join(', ')}`);
});

test('anatomical pose solver emits finite coordinates for every exercise across views and fault variants', () => {
  const isFinitePt = (p: { x: number; y: number }) => Number.isFinite(p.x) && Number.isFinite(p.y);
  const jointKeys = [
    'head', 'neck', 'hip', 'sL', 'eL', 'hL', 'sR', 'eR', 'hR', 'kL', 'fL', 'kR', 'fR',
  ] as const;

  for (const ex of EXERCISES) {
    for (const view of ['side', 'front'] as const) {
      for (const t of [0, 0.5, 1]) {
        const pose = getPoseForView(ex.animationId, t, view);
        for (const key of jointKeys) {
          assert.ok(
            isFinitePt(pose[key]),
            `Non-finite joint ${key} for ${ex.id} (${ex.animationId}) view=${view} t=${t}`
          );
        }
      }
      if (ex.incorrectForm) {
        const badPose = getPoseForView(ex.animationId, 0.5, view, ex.incorrectForm.variant);
        assert.ok(isFinitePt(badPose.head), `Non-finite fault head for ${ex.id}`);
        assert.ok(isFinitePt(badPose.hip), `Non-finite fault hip for ${ex.id}`);
      }
    }
  }
});

test('buildStructuredWeeklyPlan only references valid EXERCISE_MAP IDs', () => {
  const plan = buildStructuredWeeklyPlan(DEFAULT_USER_PROFILE);
  for (const day of plan.days) {
    for (const ex of day.exercises) {
      assert.ok(
        EXERCISE_MAP[ex.exerciseId],
        `Structured plan references unknown exercise ID "${ex.exerciseId}" on ${day.day}`
      );
    }
  }
});
