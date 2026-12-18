import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  PlayCircle,
  BookOpen,
  MessageSquare,
  Users,
  TrendingUp,
  Apple,
  Settings as SettingsIcon,
  Menu,
  X,
} from 'lucide-react';
import type {
  ActiveSessionState,
  AppDataSnapshot,
  ChatMessage,
  CompletedSession,
  DailyWorkout,
  HydrationLog,
  NavSection,
  PartnerCardProfile,
  PartnerConnection,
  ProgressMeasurement,
  UserProfile,
  VideoFormAnalysis,
  WeeklyPlan,
  WorkoutFeedback,
} from './types';
import {
  buildDefaultNutritionGuidance,
  buildStructuredWeeklyPlan,
  calculateSessionXP,
  computeAchievements,
  evaluateDifficultyAdaptation,
  getTodayDayName,
} from './lib/progression';
import {
  createInitialSnapshot,
  deleteAllAppData,
  exportSnapshotAsJson,
  loadAppData,
  parseImportedSnapshot,
  saveAppData,
} from './lib/storage';
import {
  fetchHealthStatus,
  generateAINutrition,
  generateAIPlan,
} from './lib/apiClient';
import { EXERCISES, EXERCISE_MAP } from './data/exercises';
import { OnboardingView } from './components/OnboardingView';
import { DashboardView } from './components/DashboardView';
import { TrainingPlanView } from './components/TrainingPlanView';
import { WorkoutSessionView } from './components/WorkoutSessionView';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { AICoachView } from './components/AICoachView';
import { PartnerFinderView } from './components/PartnerFinderView';
import { ProgressView } from './components/ProgressView';
import { NutritionRecoveryView } from './components/NutritionRecoveryView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'plan', label: 'Training Plan', shortLabel: 'Plan', icon: CalendarDays },
  { id: 'workout', label: 'Start Training', shortLabel: 'Train', icon: PlayCircle },
  { id: 'exercises', label: 'Exercise Library', shortLabel: 'Library', icon: BookOpen },
  { id: 'coach', label: 'AI Coach', shortLabel: 'Coach', icon: MessageSquare },
  { id: 'partners', label: 'Partner Finder', shortLabel: 'Partners', icon: Users },
  { id: 'progress', label: 'Progress', shortLabel: 'Progress', icon: TrendingUp },
  { id: 'nutrition', label: 'Nutrition & Recovery', shortLabel: 'Fuel', icon: Apple },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const [data, setData] = useState<AppDataSnapshot | null>(null);
  const [section, setSection] = useState<NavSection>('dashboard');
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Load IndexedDB state + check backend health
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    void loadAppData().then((loaded) => {
      if (!active) return;
      if (autostart && !loaded.profile.onboardingCompleted) {
        loaded = {
          ...loaded,
          profile: {
            ...loaded.profile,
            onboardingCompleted: true,
            safetyDisclaimerAccepted: true,
            medicalClearanceAcknowledged: true,
          },
        };
        void saveAppData(loaded);
      }
      setData(loaded);
    });

    void fetchHealthStatus().then((res) => {
      if (!active) return;
      setGeminiConfigured(res.geminiConfigured);
    });

    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((updater: (prev: AppDataSnapshot) => AppDataSnapshot) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void saveAppData(next);
      return next;
    });
  }, []);

  const todayName = getTodayDayName();
  const todayKey = new Date().toISOString().slice(0, 10);

  const adaptation = useMemo(() => {
    if (!data) return null;
    return evaluateDifficultyAdaptation(
      data.weeklyPlan.difficultyScale,
      data.completedSessions,
      data.avoidedExercises
    );
  }, [data]);

  const achievements = useMemo(() => {
    if (!data) return [];
    return computeAchievements(
      data.completedSessions,
      data.profile.safetyDisclaimerAccepted
    );
  }, [data]);

  if (!data || !adaptation) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-bold text-slate-900">FightLab</p>
          <p className="text-xs text-slate-500">Loading your local training system...</p>
        </div>
      </div>
    );
  }

  if (!data.profile.onboardingCompleted) {
    return (
      <OnboardingView
        initialProfile={data.profile}
        onComplete={(profile) => {
          persist((prev) => ({
            ...prev,
            profile,
            weeklyPlan: buildStructuredWeeklyPlan(profile, {
              version: prev.weeklyPlan.version,
              avoidedExercises: profile.currentPainAreas.length > 0 ? [] : prev.avoidedExercises,
            }),
            nutritionGuidance: buildDefaultNutritionGuidance(profile),
          }));
        }}
      />
    );
  }

  const todayWorkout =
    data.weeklyPlan.days.find((d) => d.day === todayName) ?? data.weeklyPlan.days[0];

  const activeWorkout: DailyWorkout = data.activeSession
    ? data.weeklyPlan.days.find((d) => d.id === data.activeSession?.workoutId) ??
      data.weeklyPlan.days.find((d) => d.day === data.activeSession?.day) ??
      todayWorkout
    : todayWorkout;

  const todayHydration: HydrationLog =
    data.hydrationLogs.find((h) => h.date === todayKey) ?? {
      date: todayKey,
      glasses: 0,
      liters: 0,
    };

  const handleStartWorkout = (workout: DailyWorkout) => {
    const newSession: ActiveSessionState = {
      sessionId: `sess-${Date.now()}`,
      workoutId: workout.id,
      day: workout.day,
      workoutTitle: workout.title,
      startedAt: new Date().toISOString(),
      elapsedSeconds: 0,
      currentExerciseIndex: 0,
      currentSet: 1,
      restRemainingSeconds: 0,
      isResting: false,
      isPaused: false,
      exerciseStates: workout.exercises.map((ex) => ({
        itemId: ex.id,
        exerciseId: ex.exerciseId,
        completedSets: 0,
        skipped: false,
      })),
    };
    persist((prev) => ({ ...prev, activeSession: newSession }));
    setSection('workout');
  };

  const handleNavClick = (id: NavSection) => {
    setMobileMenuOpen(false);
    if (id === 'workout' && !data.activeSession) {
      handleStartWorkout(todayWorkout);
      return;
    }
    setSection(id);
  };

  const handleCompleteWorkout = (
    feedback: WorkoutFeedback,
    durationSeconds: number,
    completionPercent: number,
    exercisesCompleted: number
  ) => {
    const xpEarned = calculateSessionXP(
      durationSeconds,
      completionPercent,
      feedback.difficultyRating
    );
    const completed: CompletedSession = {
      id: `done-${Date.now()}`,
      workoutId: activeWorkout.id,
      day: activeWorkout.day,
      title: activeWorkout.title,
      disciplines: activeWorkout.disciplines,
      date: new Date().toISOString(),
      durationSeconds,
      exercisesCompleted,
      totalExercises: activeWorkout.exercises.length,
      completionPercent,
      xpEarned,
      feedback,
    };

    persist((prev) => {
      const updatedSessions = [completed, ...prev.completedSessions];
      const nextAdapt = evaluateDifficultyAdaptation(
        prev.weeklyPlan.difficultyScale,
        updatedSessions,
        prev.avoidedExercises
      );
      const nextPlan =
        nextAdapt.newDifficultyScale !== prev.weeklyPlan.difficultyScale ||
        nextAdapt.isDeloadWeek !== prev.weeklyPlan.isDeloadWeek ||
        nextAdapt.updatedAvoidedExercises.length !== prev.avoidedExercises.length
          ? buildStructuredWeeklyPlan(prev.profile, {
              difficultyScale: nextAdapt.newDifficultyScale,
              isDeloadWeek: nextAdapt.isDeloadWeek,
              avoidedExercises: nextAdapt.updatedAvoidedExercises,
              version: prev.weeklyPlan.version + 1,
              coachNote: nextAdapt.coachAdvice,
            })
          : prev.weeklyPlan;

      return {
        ...prev,
        activeSession: null,
        completedSessions: updatedSessions,
        avoidedExercises: nextAdapt.updatedAvoidedExercises,
        weeklyPlan: nextPlan,
      };
    });

    setSection('dashboard');
  };

  const handleRegenerateAIPlan = async (requestNote: string) => {
    const recentSummary = data.completedSessions
      .slice(0, 6)
      .map(
        (s) =>
          `${s.date.slice(0, 10)} ${s.title}: ${s.completionPercent}%, diff ${s.feedback.difficultyRating}/5, fatigue ${s.feedback.fatigueRating}/5, pain=${s.feedback.painReported}`
      )
      .join('\n');

    const res = await generateAIPlan({
      profile: {
        age: data.profile.age,
        heightCm: data.profile.heightCm,
        weightKg: data.profile.weightKg,
        experience: data.profile.experience,
        fitnessLevel: data.profile.fitnessLevel,
        equipment: data.profile.equipment,
        dailyTimeMinutes: data.profile.dailyTimeMinutes,
        primaryFocus: data.profile.primaryFocus,
        secondaryFocus: data.profile.secondaryFocus,
        injuriesOrLimitations: data.profile.injuriesOrLimitations,
      },
      targetDurationMinutes: data.profile.dailyTimeMinutes,
      recentFeedbackSummary: recentSummary || undefined,
      avoidedExercises: data.avoidedExercises,
      difficultyScale: adaptation.newDifficultyScale,
      isDeloadWeek: adaptation.isDeloadWeek,
      allowedExerciseIds: EXERCISES.map((e) => e.id),
      exerciseCatalog: EXERCISES.map((e) => ({
        id: e.id,
        name: e.name,
        discipline: e.discipline,
        difficulty: e.difficulty,
        equipment: e.equipment,
        soloSafe: e.soloSafe,
      })),
      requestNote: requestNote || undefined,
    });

    const now = new Date().toISOString();
    const mappedPlan: WeeklyPlan = {
      id: `ai-plan-${Date.now()}`,
      version: data.weeklyPlan.version + 1,
      weekLabel: res.plan.weekLabel,
      createdAt: now,
      updatedAt: now,
      source: 'ai-generated',
      isDeloadWeek: res.plan.isDeloadWeek,
      difficultyScale: adaptation.newDifficultyScale,
      targetDurationMinutes: data.profile.dailyTimeMinutes,
      coachNote: res.plan.coachNote,
      days: res.plan.days.map((d) => ({
        id: `ai-day-${d.day.toLowerCase()}-${Date.now()}`,
        day: d.day as DailyWorkout['day'],
        title: d.title,
        focus: d.focus,
        disciplines: d.disciplines as DailyWorkout['disciplines'],
        intensity: d.intensity as DailyWorkout['intensity'],
        durationMinutes: d.durationMinutes,
        isActiveRecovery: d.isActiveRecovery,
        recoveryGuidance: d.recoveryGuidance,
        exercises: d.exercises.map((ex, i) => {
          const def = EXERCISE_MAP[ex.exerciseId];
          return {
            id: `ai-ex-${d.day.toLowerCase()}-${i}-${ex.exerciseId}`,
            exerciseId: ex.exerciseId,
            name: def?.name ?? ex.exerciseId,
            section: ex.section as DailyWorkout['exercises'][number]['section'],
            objective: def?.objective ?? 'Controlled beginner practice',
            sets: ex.sets,
            reps: ex.reps,
            durationSec: ex.durationSec,
            restSec: ex.restSec,
            difficulty: def?.difficulty ?? 'beginner',
            techniqueNote: ex.techniqueNote,
            safetyNote: def?.safetyWarning ?? 'Move smoothly under control; stop if painful.',
            completedSets: 0,
          };
        }),
      })),
    };

    persist((prev) => ({ ...prev, weeklyPlan: mappedPlan }));
  };

  const handleRefreshAINutrition = async (goalNote: string) => {
    const recentFatigue = data.completedSessions[0]?.feedback.fatigueRating;
    const res = await generateAINutrition({
      profile: {
        age: data.profile.age,
        heightCm: data.profile.heightCm,
        weightKg: data.profile.weightKg,
        dietary: data.profile.dietary,
        dailyTimeMinutes: data.profile.dailyTimeMinutes,
      },
      goalNote: goalNote || undefined,
      recentFatigueLevel: recentFatigue,
    });
    persist((prev) => ({
      ...prev,
      nutritionGuidance: {
        ...res.guidance,
        updatedAt: new Date().toISOString(),
        source: 'ai-generated',
      },
    }));
  };

  const handleSaveProfile = (nextProfile: UserProfile, rebuildPlan: boolean) => {
    persist((prev) => ({
      ...prev,
      profile: nextProfile,
      weeklyPlan: rebuildPlan
        ? buildStructuredWeeklyPlan(nextProfile, {
            difficultyScale: prev.weeklyPlan.difficultyScale,
            isDeloadWeek: prev.weeklyPlan.isDeloadWeek,
            avoidedExercises: prev.avoidedExercises,
            version: prev.weeklyPlan.version + 1,
          })
        : prev.weeklyPlan,
      nutritionGuidance:
        prev.nutritionGuidance?.source === 'ai-generated'
          ? prev.nutritionGuidance
          : buildDefaultNutritionGuidance(nextProfile),
    }));
  };

  const handleExport = () => {
    const json = exportSnapshotAsJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fightlab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (jsonText: string) => {
    const imported = parseImportedSnapshot(jsonText);
    void saveAppData(imported);
    setData(imported);
  };

  const handleDeleteAll = () => {
    void deleteAllAppData().then((fresh) => {
      setData(fresh ?? createInitialSnapshot());
      setSection('dashboard');
    });
  };

  const mobilePrimaryTabs = NAV_ITEMS.slice(0, 4); // Home, Plan, Train, Library (+ Coach inside More or swap)
  const mobileBottomTabs: typeof NAV_ITEMS = [
    NAV_ITEMS[0],
    NAV_ITEMS[1],
    NAV_ITEMS[2],
    NAV_ITEMS[4],
    NAV_ITEMS[5],
  ];
  void mobilePrimaryTabs;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSection('dashboard')}
            className="font-display text-3xl font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            FightLab
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F87171]' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
          <p className="font-semibold text-slate-800">{data.profile.name}</p>
          <p className="mt-0.5 tabular-nums">
            {data.profile.heightCm} cm · {data.profile.weightKg} kg · Home
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSection('dashboard')}
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            FightLab
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Slide-down Drawer for all 9 sections */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-14 z-40 bg-white border-b border-slate-200 shadow-lg p-3 grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg ${
                    active ? 'bg-slate-900 text-white' : 'bg-[#F7F8FA] text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {section === 'dashboard' && (
            <DashboardView
              profile={data.profile}
              weeklyPlan={data.weeklyPlan}
              completedSessions={data.completedSessions}
              activeSession={data.activeSession}
              achievements={achievements}
              recoveryStatus={adaptation.recoveryStatus}
              recoveryAdvice={adaptation.coachAdvice}
              onStartWorkout={handleStartWorkout}
              onResumeWorkout={() => setSection('workout')}
              onNavigate={setSection}
            />
          )}

          {section === 'plan' && (
            <TrainingPlanView
              profile={data.profile}
              weeklyPlan={data.weeklyPlan}
              avoidedExercises={data.avoidedExercises}
              onStartWorkout={handleStartWorkout}
              onChangeDuration={(minutes) =>
                persist((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, dailyTimeMinutes: minutes },
                  weeklyPlan: buildStructuredWeeklyPlan(
                    { ...prev.profile, dailyTimeMinutes: minutes },
                    {
                      difficultyScale: prev.weeklyPlan.difficultyScale,
                      isDeloadWeek: prev.weeklyPlan.isDeloadWeek,
                      avoidedExercises: prev.avoidedExercises,
                      version: prev.weeklyPlan.version + 1,
                    }
                  ),
                }))
              }
              onRegenerateAI={handleRegenerateAIPlan}
              onResetStructured={() =>
                persist((prev) => ({
                  ...prev,
                  weeklyPlan: buildStructuredWeeklyPlan(prev.profile, {
                    difficultyScale: adaptation.newDifficultyScale,
                    isDeloadWeek: adaptation.isDeloadWeek,
                    avoidedExercises: prev.avoidedExercises,
                    version: prev.weeklyPlan.version + 1,
                  }),
                }))
              }
            />
          )}

          {section === 'workout' && data.activeSession && (
            <WorkoutSessionView
              workout={activeWorkout}
              session={data.activeSession}
              speechRate={data.profile.voice.speechRate}
              onUpdateSession={(next) => persist((prev) => ({ ...prev, activeSession: next }))}
              onCompleteWorkout={handleCompleteWorkout}
              onDiscardSession={() => {
                persist((prev) => ({ ...prev, activeSession: null }));
                setSection('dashboard');
              }}
              onOpenCoachWithPrompt={(prompt) => {
                setPendingCoachPrompt(prompt);
                setSection('coach');
              }}
            />
          )}

          {section === 'exercises' && (
            <ExerciseLibraryView
              favoriteIds={data.favoriteExerciseIds ?? []}
              practicedMap={data.practicedExercises ?? {}}
              onToggleFavorite={(exerciseId) =>
                persist((prev) => {
                  const current = prev.favoriteExerciseIds ?? [];
                  const next = current.includes(exerciseId)
                    ? current.filter((id) => id !== exerciseId)
                    : [exerciseId, ...current];
                  return { ...prev, favoriteExerciseIds: next };
                })
              }
              onMarkPracticed={(exerciseId) =>
                persist((prev) => {
                  const map = prev.practicedExercises ?? {};
                  const existing = map[exerciseId];
                  const count = (existing?.count ?? 0) + 1;
                  const familiarity =
                    count >= 5 ? 'familiar' : count >= 2 ? 'practicing' : 'learning';
                  return {
                    ...prev,
                    practicedExercises: {
                      ...map,
                      [exerciseId]: {
                        count,
                        lastPracticedAt: new Date().toISOString(),
                        familiarity,
                      },
                    },
                  };
                })
              }
              onAskCoachAboutExercise={(name) => {
                setPendingCoachPrompt(
                  `Explain "${name}" step-by-step for a complete beginner training at home without a punching bag. Include 1 common mistake and a breathing cue.`
                );
                setSection('coach');
              }}
            />
          )}

          {section === 'coach' && (
            <AICoachView
              profile={data.profile}
              todayWorkout={todayWorkout}
              recentSessions={data.completedSessions}
              avoidedExercises={data.avoidedExercises}
              recoveryStatus={adaptation.recoveryStatus}
              messages={data.chatMessages}
              videoAnalyses={data.videoAnalyses}
              geminiConfigured={geminiConfigured}
              pendingPrompt={pendingCoachPrompt}
              onClearPendingPrompt={() => setPendingCoachPrompt(null)}
              onAddMessage={(msg: ChatMessage) =>
                persist((prev) => ({
                  ...prev,
                  chatMessages: [...prev.chatMessages, msg].slice(-60),
                }))
              }
              onClearMessages={() => persist((prev) => ({ ...prev, chatMessages: [] }))}
              onSaveVideoAnalysis={(analysis: VideoFormAnalysis) =>
                persist((prev) => ({
                  ...prev,
                  videoAnalyses: [analysis, ...prev.videoAnalyses].slice(0, 15),
                }))
              }
            />
          )}

          {section === 'partners' && (
            <PartnerFinderView
              partnerProfile={data.partnerProfile}
              connections={data.partnerConnections}
              defaultName={data.profile.name}
              onSavePartnerProfile={(partnerProfile: PartnerCardProfile) =>
                persist((prev) => ({ ...prev, partnerProfile }))
              }
              onAddConnection={(conn: PartnerConnection) =>
                persist((prev) => ({
                  ...prev,
                  partnerConnections: [conn, ...prev.partnerConnections],
                }))
              }
              onUpdateConnection={(updated: PartnerConnection) =>
                persist((prev) => ({
                  ...prev,
                  partnerConnections: prev.partnerConnections.map((c) =>
                    c.id === updated.id ? updated : c
                  ),
                }))
              }
              onRemoveConnection={(id) =>
                persist((prev) => ({
                  ...prev,
                  partnerConnections: prev.partnerConnections.filter((c) => c.id !== id),
                }))
              }
            />
          )}

          {section === 'progress' && (
            <ProgressView
              profile={data.profile}
              completedSessions={data.completedSessions}
              measurements={data.measurements}
              achievements={achievements}
              onAddMeasurement={(m: ProgressMeasurement) =>
                persist((prev) => ({
                  ...prev,
                  measurements: [m, ...prev.measurements],
                  profile:
                    typeof m.weightKg === 'number'
                      ? { ...prev.profile, weightKg: m.weightKg }
                      : prev.profile,
                }))
              }
            />
          )}

          {section === 'nutrition' && (
            <NutritionRecoveryView
              profile={data.profile}
              guidance={data.nutritionGuidance}
              todayHydration={todayHydration}
              onUpdateHydration={(log) =>
                persist((prev) => {
                  const others = prev.hydrationLogs.filter((h) => h.date !== log.date);
                  return { ...prev, hydrationLogs: [log, ...others].slice(0, 60) };
                })
              }
              onRefreshAINutrition={handleRefreshAINutrition}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              profile={data.profile}
              onSaveProfile={handleSaveProfile}
              onExportData={handleExport}
              onImportData={handleImport}
              onDeleteAllData={handleDeleteAll}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 h-16"
          aria-label="Mobile navigation"
        >
          {mobileBottomTabs.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                  active ? 'text-[#D9381E]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
