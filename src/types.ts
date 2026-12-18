export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type NavSection =
  | 'dashboard'
  | 'plan'
  | 'workout'
  | 'exercises'
  | 'coach'
  | 'partners'
  | 'progress'
  | 'nutrition'
  | 'settings';

export type ExerciseCategory =
  | 'general-fitness'
  | 'striking'
  | 'wrestling-grappling'
  | 'mobility-recovery';

export type ExerciseDiscipline =
  | 'Muay Thai'
  | 'Boxing'
  | 'Kickboxing'
  | 'MMA Striking'
  | 'Wrestling'
  | 'BJJ Concept'
  | 'Judo Concept'
  | 'Footwork'
  | 'Conditioning'
  | 'Strength'
  | 'Mobility'
  | 'Flexibility'
  | 'Recovery';

export type LibraryGroupCategory =
  | 'strength'
  | 'core'
  | 'conditioning'
  | 'muay-thai'
  | 'boxing'
  | 'kickboxing'
  | 'wrestling'
  | 'bjj'
  | 'judo'
  | 'footwork'
  | 'mobility'
  | 'flexibility'
  | 'recovery';

export type PurposeTag =
  | 'strength'
  | 'endurance'
  | 'technique'
  | 'mobility'
  | 'balance'
  | 'core'
  | 'recovery'
  | 'self-defence';

export type FormFaultVariant =
  | 'hips-sag'
  | 'hips-high'
  | 'knees-in'
  | 'back-round'
  | 'guard-drop'
  | 'chin-up'
  | 'lean-forward'
  | 'feet-cross'
  | 'shrug-shoulders'
  | 'overreach'
  | 'slam-hips'
  | 'stiff-leg';

export type DifficultyLevel = 'beginner' | 'foundation' | 'developing';

export type AnimationId =
  | 'pushup'
  | 'wall-pushup'
  | 'incline-pushup'
  | 'knee-pushup'
  | 'pike-pushup'
  | 'shoulder-tap'
  | 'hindu-pushup'
  | 'squat'
  | 'sumo-squat'
  | 'wall-sit'
  | 'lunge'
  | 'forward-lunge'
  | 'plank'
  | 'knee-plank'
  | 'side-plank'
  | 'side-plank-knee'
  | 'bear-hold'
  | 'crab-walk'
  | 'bird-dog'
  | 'reverse-crunch'
  | 'heel-tap'
  | 'hollow-hold'
  | 'standing-knee-raise'
  | 'mountain-climber'
  | 'jumping-jack'
  | 'low-impact-jack'
  | 'march-in-place'
  | 'high-knees'
  | 'butt-kicks'
  | 'lateral-shuffle'
  | 'fast-feet'
  | 'squat-thrust'
  | 'squat-jump'
  | 'burpee'
  | 'glute-bridge'
  | 'single-leg-bridge'
  | 'dead-bug'
  | 'calf-raise'
  | 'hip-mobility'
  | 'shoulder-circle'
  | 'wrist-mobility'
  | 'neck-mobility'
  | 'ankle-mobility'
  | 'cat-cow'
  | 'thoracic-rotation'
  | 'hip-flexor-stretch'
  | 'hamstring-stretch'
  | 'calf-stretch'
  | 'glute-stretch'
  | 'deep-squat-hold'
  | 'worlds-greatest-stretch'
  | 'leg-swing'
  | 'skipping-rope'
  | 'fighting-stance'
  | 'guard-position'
  | 'high-guard'
  | 'footwork'
  | 'jab'
  | 'cross'
  | 'lead-hook'
  | 'rear-hook'
  | 'jab-cross-combo'
  | 'jab-cross-hook'
  | 'slip-defense'
  | 'duck-level-change'
  | 'teep'
  | 'roundhouse-prep'
  | 'knee-strike'
  | 'balance-pivot'
  | 'wrestling-stance'
  | 'stance-motion'
  | 'level-change'
  | 'penetration-step'
  | 'hip-escape'
  | 'technical-standup'
  | 'tai-sabaki'
  | 'judo-stance'
  | 'sprawl-slow'
  | 'walking-recovery';

export interface ExercisePhase {
  label: string;
  cue: string;
  progress: number; // 0..1 normalized position in cycle
  detail?: string;
}

export interface IncorrectFormInfo {
  title: string;
  variant: FormFaultVariant;
  mistakes: string[];
  howToFix: string;
}

export interface UnderstandingCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ExercisePracticeRecord {
  count: number;
  lastPracticedAt: string;
  familiarity: 'learning' | 'practicing' | 'familiar';
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: ExerciseCategory;
  discipline: ExerciseDiscipline;
  difficulty: DifficultyLevel;
  animationId: AnimationId;
  equipment: ('mat' | 'skipping-rope' | 'none')[];
  soloSafe: boolean;
  requiresCoachNotice?: string;
  objective: string;
  explanation: string;
  positioning: string[];
  breathing: string;
  cues: string[];
  commonMistakes: string[];
  safetyWarning: string;
  defaultSets: number;
  defaultReps?: string;
  defaultDurationSec?: number;
  defaultRestSec: number;
  phases: ExercisePhase[];
  // Backward-compatible educational & library extensions
  libraryCategory?: LibraryGroupCategory;
  purposeTags?: PurposeTag[];
  impactLevel?: 'low' | 'moderate' | 'high';
  warmupOrCooldown?: 'warm-up' | 'main' | 'cooldown' | 'anytime';
  defaultView?: 'side' | 'front';
  supportedViews?: Array<'side' | 'front'>;
  whatShouldIFeel?: string;
  beginnerVariation?: string;
  progression?: string;
  disciplineNote?: string;
  relatedIds?: string[];
  incorrectForm?: IncorrectFormInfo;
  understandingCheck?: UnderstandingCheck;
}

export type WorkoutSectionType =
  | 'warm-up'
  | 'mobility'
  | 'technical'
  | 'main'
  | 'conditioning'
  | 'cooldown';

export interface WorkoutExerciseItem {
  id: string;
  exerciseId: string;
  name: string;
  section: WorkoutSectionType;
  objective: string;
  sets: number;
  reps?: string;
  durationSec?: number;
  restSec: number;
  difficulty: DifficultyLevel;
  techniqueNote: string;
  safetyNote: string;
  completedSets: number;
}

export interface DailyWorkout {
  id: string;
  day: DayOfWeek;
  title: string;
  focus: string;
  disciplines: ExerciseDiscipline[];
  intensity: 'Low' | 'Light-Moderate' | 'Moderate' | 'Moderate-High' | 'Active Recovery';
  durationMinutes: number;
  isActiveRecovery: boolean;
  recoveryGuidance: string;
  exercises: WorkoutExerciseItem[];
}

export interface WeeklyPlan {
  id: string;
  version: number;
  weekLabel: string;
  createdAt: string;
  updatedAt: string;
  source: 'local-structured' | 'ai-generated';
  isDeloadWeek: boolean;
  difficultyScale: number; // 0.7 to 1.4
  targetDurationMinutes: number;
  coachNote: string;
  days: DailyWorkout[];
}

export interface DietaryPreferences {
  dietType: 'vegetarian' | 'eggetarian' | 'non-vegetarian' | 'vegan';
  allergies: string;
  budget: 'low' | 'moderate' | 'flexible';
  preferIndianFoods: boolean;
  mealsPerDay: number;
  dailyWaterLitersTarget: number;
}

export interface VoicePreferences {
  speechOutputEnabled: boolean;
  speechRate: number;
  autoReadResponses: boolean;
  selectedVoiceURI: string;
}

export interface AIPreferences {
  coachingStyle: 'encouraging-beginner' | 'technical-detailed' | 'concise-direct';
  includeTerminologyBreakdowns: boolean;
}

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  experience: 'complete-beginner' | 'some-basics';
  fitnessLevel: 'beginner' | 'building-base';
  trainingLocation: 'home' | 'home-and-gym';
  equipment: {
    exerciseMat: boolean;
    skippingRope: boolean;
    punchingBag: boolean;
    gymEquipment: boolean;
    trainingPartner: boolean;
  };
  dailyTimeMinutes: 30 | 45 | 60;
  trainingDaysPerWeek: number;
  goals: string[];
  primaryFocus: string[];
  secondaryFocus: string[];
  injuriesOrLimitations: string;
  currentPainAreas: string[];
  medicalClearanceAcknowledged: boolean;
  safetyDisclaimerAccepted: boolean;
  onboardingCompleted: boolean;
  dietary: DietaryPreferences;
  voice: VoicePreferences;
  ai: AIPreferences;
  updatedAt: string;
}

export interface ActiveSessionState {
  sessionId: string;
  workoutId: string;
  day: DayOfWeek;
  workoutTitle: string;
  startedAt: string;
  elapsedSeconds: number;
  currentExerciseIndex: number;
  currentSet: number;
  restRemainingSeconds: number;
  isResting: boolean;
  isPaused: boolean;
  exerciseStates: Array<{
    itemId: string;
    exerciseId: string;
    completedSets: number;
    skipped: boolean;
    adjustedReps?: string;
    adjustedDurationSec?: number;
  }>;
}

export interface WorkoutFeedback {
  completedAll: boolean;
  difficultyRating: 1 | 2 | 3 | 4 | 5; // 1 too easy, 5 too hard
  fatigueRating: 1 | 2 | 3 | 4 | 5;
  breathingStaminaRating: 1 | 2 | 3 | 4 | 5; // 1 struggled badly, 5 felt great
  motivationRating: 1 | 2 | 3 | 4 | 5;
  painReported: boolean;
  painAreas: string[];
  painNotes: string;
  difficultExercises: string[];
  notes: string;
}

export interface CompletedSession {
  id: string;
  workoutId: string;
  day: DayOfWeek;
  title: string;
  disciplines: ExerciseDiscipline[];
  date: string; // ISO
  durationSeconds: number;
  exercisesCompleted: number;
  totalExercises: number;
  completionPercent: number;
  xpEarned: number;
  feedback: WorkoutFeedback;
}

export interface ProgressMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg?: number;
  restingHeartRate?: number;
  maxPushups?: number;
  maxSquats60s?: number;
  plankSeconds?: number;
  skippingRounds?: number;
  // Self-reported ratings (1-5) — clearly labeled separately from measured metrics
  selfReportedStamina?: number;
  selfReportedStrength?: number;
  selfReportedSpeed?: number;
  selfReportedMobility?: number;
  selfReportedFlexibility?: number;
  selfReportedStrikingConfidence?: number;
  selfReportedGrapplingAwareness?: number;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  kind?: 'chat' | 'video-analysis' | 'plan-tip';
  videoAnalysis?: VideoFormAnalysis;
}

export interface VideoFormAnalysis {
  id: string;
  fileName: string;
  analyzedAt: string;
  durationSec: number;
  focusMovement: string;
  summary: string;
  confidenceNote: string;
  guardCheck: string;
  stanceAndFootwork: string;
  hipRotationAndBalance: string;
  breathingAndTempo: string;
  strengths: string[];
  priorityCorrections: string[];
  recommendedDrills: string[];
  safetyNotes: string[];
  timestampedObservations: Array<{
    timeLabel: string;
    observation: string;
    cue: string;
  }>;
  frameCountAnalyzed: number;
}

export interface HydrationLog {
  date: string; // YYYY-MM-DD
  glasses: number; // 250ml each
  liters: number;
  sleepHours?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
}

export interface NutritionGuidance {
  updatedAt: string;
  source: 'ai-generated' | 'local-default';
  summary: string;
  dailyHydrationNote: string;
  sleepGuidance: string;
  recoveryRecommendation: string;
  preWorkoutIdeas: string[];
  postWorkoutIdeas: string[];
  sampleDayMeals: Array<{
    meal: string;
    timing: string;
    suggestion: string;
    purpose: string;
  }>;
  educationPoints: string[];
  disclaimer: string;
}

export interface PartnerCardProfile {
  id: string;
  displayName: string;
  cityArea: string;
  searchRadiusKm: number;
  experienceLevel: 'complete-beginner' | 'foundation-3-6m' | 'beginner-6-12m';
  disciplines: string[];
  preferredDays: DayOfWeek[];
  preferredTimeWindow: string;
  venuePreference: 'supervised-gym' | 'martial-arts-studio' | 'community-sport-hall';
  equipmentAvailable: string[];
  bio: string;
  updatedAt: string;
}

export interface MeetingChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  required: boolean;
}

export interface PartnerConnection {
  id: string;
  partner: PartnerCardProfile;
  status: 'saved' | 'request-prepared' | 'connected' | 'meetup-scheduled' | 'archived';
  meetupVenue?: string;
  meetupDate?: string;
  meetupNotes?: string;
  trustedContactInformed: boolean;
  safetyChecklist: MeetingChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlockedAt?: string;
  progressCurrent: number;
  progressTarget: number;
  category: 'consistency' | 'discipline' | 'milestone' | 'safety';
}

export interface AppDataSnapshot {
  schemaVersion: number;
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  activeSession: ActiveSessionState | null;
  completedSessions: CompletedSession[];
  measurements: ProgressMeasurement[];
  chatMessages: ChatMessage[];
  hydrationLogs: HydrationLog[];
  nutritionGuidance: NutritionGuidance | null;
  partnerProfile: PartnerCardProfile | null;
  partnerConnections: PartnerConnection[];
  videoAnalyses: VideoFormAnalysis[];
  avoidedExercises: string[];
  favoriteExerciseIds?: string[];
  practicedExercises?: Record<string, ExercisePracticeRecord>;
  lastExportAt?: string;
}
