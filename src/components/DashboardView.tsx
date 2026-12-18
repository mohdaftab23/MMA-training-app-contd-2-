import React, { useState } from 'react';
import {
  Play,
  MessageSquare,
  Calendar,
  Award,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import type {
  ActiveSessionState,
  AchievementBadge,
  CompletedSession,
  DailyWorkout,
  NavSection,
  UserProfile,
  WeeklyPlan,
} from '../types';
import {
  DAYS_OF_WEEK,
  calculateStreak,
  getLevelInfo,
  getTodayDayName,
  getTotalXP,
} from '../lib/progression';

interface DashboardViewProps {
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  completedSessions: CompletedSession[];
  activeSession: ActiveSessionState | null;
  achievements: AchievementBadge[];
  recoveryStatus: string;
  recoveryAdvice: string;
  onStartWorkout: (workout: DailyWorkout) => void;
  onResumeWorkout: () => void;
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  weeklyPlan,
  completedSessions,
  activeSession,
  achievements,
  recoveryStatus,
  recoveryAdvice,
  onStartWorkout,
  onResumeWorkout,
  onNavigate,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const todayName = getTodayDayName();
  const todayWorkout =
    weeklyPlan.days.find((d) => d.day === todayName) ?? weeklyPlan.days[0];

  const totalXP = getTotalXP(completedSessions);
  const levelInfo = getLevelInfo(totalXP);
  const streak = calculateStreak(completedSessions);

  // Weekly sessions completed (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const sevenDaysAgoKey = sevenDaysAgo.toISOString().slice(0, 10);
  const weekSessions = completedSessions.filter(
    (s) => s.date.slice(0, 10) >= sevenDaysAgoKey
  );
  const weeklyPercent = Math.min(100, Math.round((weekSessions.length / 6) * 100));

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCompleted = completedSessions.find((s) => s.date.slice(0, 10) === todayKey);

  const completedDaysThisWeek = new Set(weekSessions.map((s) => s.day));

  const totalMinutes = Math.round(
    completedSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
  );

  const upcomingBadges = achievements.filter((a) => !a.unlockedAt).slice(0, 3);
  const recentSessions = completedSessions.slice(0, 3);

  return (
    <div className="space-y-6 animate-view-in">
      {/* Greeting & level bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {todayName}
            <span className="mx-2 text-slate-300">·</span>
            Level {levelInfo.level}: {levelInfo.title}
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono-num">{levelInfo.totalXP} XP</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mt-0.5">
            Welcome back, {profile.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('coach')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <MessageSquare className="w-4 h-4 text-[#D9381E]" />
          Open AI Coach
        </button>
      </div>

      {/* Resume active session banner if refreshed mid-workout */}
      {activeSession && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-950">
              Unfinished session saved: {activeSession.workoutTitle}
            </p>
            <p className="text-xs text-amber-800 mt-0.5 tabular-nums">
              Exercise {activeSession.currentExerciseIndex + 1} · {Math.floor(activeSession.elapsedSeconds / 60)}m{' '}
              {activeSession.elapsedSeconds % 60}s elapsed · Progress preserved automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onResumeWorkout}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-900 text-white hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resume Session
          </button>
        </div>
      )}

      {/* TODAY'S MISSION — Dominant hero anchor */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#D9381E]">Today&apos;s Mission</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1.5 leading-tight text-balance">
              {todayWorkout.title}
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-xl">
              {todayWorkout.focus}. {todayWorkout.recoveryGuidance}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-700">
              <span>{todayWorkout.disciplines.join(' + ')}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono-num">{todayWorkout.durationMinutes} min</span>
              <span className="text-slate-300">·</span>
              <span>Intensity: {todayWorkout.intensity}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono-num">{todayWorkout.exercises.length} drills</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartWorkout(todayWorkout)}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              {todayCompleted ? 'Train Again' : 'Start Training'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              View Weekly Plan
            </button>
            {todayCompleted && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Logged today ({todayCompleted.completionPercent}%)
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-full bg-slate-100">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/fightlab_hero_studio_1797612514126.jpg"
              alt="Sunlit home training space with dark exercise mat, skipping rope, and hand wraps"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 flex items-center justify-center text-slate-400 text-xs">
              Home Training Studio
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-white/10 lg:via-transparent lg:to-slate-900/20" />
          <div className="relative z-10 h-full p-5 flex items-end justify-end">
            <div className="bg-white/95 border border-slate-200 rounded-lg px-3.5 py-2 text-right">
              <p className="text-[11px] font-medium text-slate-500">Recovery status</p>
              <p className="text-xs font-semibold text-slate-900">{recoveryStatus}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Primary real metrics strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Completed workouts</p>
          <p className="font-mono-num text-3xl font-semibold text-slate-900 mt-1">
            {completedSessions.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            <span className="font-mono-num">{totalMinutes}</span> total min saved
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Training streak</p>
          <p className="font-mono-num text-3xl font-semibold text-slate-900 mt-1">
            {streak} <span className="text-base font-normal text-slate-500">days</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Never train through pain</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Weekly progress</p>
          <p className="font-mono-num text-3xl font-semibold text-slate-900 mt-1">
            {weeklyPercent}%
          </p>
          <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D9381E] transition-all duration-300"
              style={{ width: `${weeklyPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">Level progress</p>
          <p className="font-mono-num text-3xl font-semibold text-slate-900 mt-1">
            Lv {levelInfo.level}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {levelInfo.nextLevelXP
              ? `${levelInfo.nextLevelXP - levelInfo.totalXP} XP to Lv ${levelInfo.level + 1}`
              : 'Max foundation level'}
          </p>
        </div>
      </section>

      {/* Weekly Calendar Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Weekly Training Calendar</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {weeklyPlan.weekLabel}
              <span className="mx-2 text-slate-300">·</span>
              {weeklyPlan.isDeloadWeek ? 'Lighter recovery week' : '6 training days · Sunday active recovery'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="text-xs font-semibold text-[#D9381E] hover:underline whitespace-nowrap"
          >
            Edit plan
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {DAYS_OF_WEEK.map((day) => {
            const planDay = weeklyPlan.days.find((d) => d.day === day);
            const isToday = day === todayName;
            const isDone = completedDaysThisWeek.has(day);
            const isSunday = day === 'Sunday';
            return (
              <button
                key={day}
                type="button"
                onClick={() => planDay && onStartWorkout(planDay)}
                className={`text-left p-3 rounded-lg border transition-colors ${
                  isToday
                    ? 'border-[#D9381E] bg-[#FDF2F0]/60'
                    : isDone
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className={isToday ? 'text-[#B91C1C]' : 'text-slate-600'}>
                    {day.slice(0, 3)}
                  </span>
                  <span className="font-mono-num text-slate-400">
                    {isDone ? 'Done' : `${planDay?.durationMinutes ?? 45}m`}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900 mt-1.5 line-clamp-2 leading-snug">
                  {planDay?.disciplines[0] ?? (isSunday ? 'Recovery' : 'Training')}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  {isSunday ? 'Active recovery' : planDay?.intensity}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column grid: Recent performance + Milestones & recovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Performance</h3>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View progress
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
              <p className="text-sm font-semibold text-slate-800">No workouts logged yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Your dashboard only shows real saved data. Complete Today&apos;s Mission to record your first session and start adapting difficulty.
              </p>
              <button
                type="button"
                onClick={() => onStartWorkout(todayWorkout)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start First Session
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentSessions.map((session) => (
                <div key={session.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{session.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(session.date).toLocaleDateString()}
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-mono-num">
                        {Math.round(session.durationSeconds / 60)} min
                      </span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      Difficulty {session.feedback.difficultyRating}/5
                      {session.feedback.painReported && (
                        <>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-amber-700 font-medium">Pain noted</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-sm font-semibold text-slate-900">
                      {session.completionPercent}%
                    </p>
                    <p className="font-mono-num text-[11px] text-emerald-700">
                      +{session.xpEarned} XP
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <h3 className="text-base font-semibold text-slate-900">Recovery Guidance</h3>
            </div>
            <p className="text-xs font-semibold text-slate-700">{recoveryStatus}</p>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{recoveryAdvice}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-[#D9381E]" />
              <h3 className="text-base font-semibold text-slate-900">Upcoming Milestones</h3>
            </div>
            <div className="space-y-3">
              {upcomingBadges.map((badge) => {
                const pct = Math.min(
                  100,
                  Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
                );
                return (
                  <div key={badge.id}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 truncate">{badge.title}</span>
                      <span className="font-mono-num text-slate-500 shrink-0">
                        {badge.progressCurrent}/{badge.progressTarget}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-800 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
