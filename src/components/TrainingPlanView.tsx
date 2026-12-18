import React, { useState } from 'react';
import {
  Play,
  RefreshCw,
  Clock,
  AlertCircle,
  Eye,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import type {
  DailyWorkout,
  DayOfWeek,
  ExerciseDefinition,
  UserProfile,
  WeeklyPlan,
} from '../types';
import { DAYS_OF_WEEK, getTodayDayName } from '../lib/progression';
import { EXERCISE_MAP } from '../data/exercises';
import { ExerciseAnimation } from './ExerciseAnimation';

interface TrainingPlanViewProps {
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  avoidedExercises: string[];
  onStartWorkout: (workout: DailyWorkout) => void;
  onChangeDuration: (minutes: 30 | 45 | 60) => void;
  onRegenerateAI: (requestNote: string) => Promise<void>;
  onResetStructured: () => void;
}

const SECTION_LABELS: Record<string, string> = {
  'warm-up': 'Warm-Up',
  mobility: 'Mobility',
  technical: 'Technical Training',
  main: 'Main Workout',
  conditioning: 'Strength & Conditioning',
  cooldown: 'Cooldown',
};

export const TrainingPlanView: React.FC<TrainingPlanViewProps> = ({
  profile,
  weeklyPlan,
  avoidedExercises,
  onStartWorkout,
  onChangeDuration,
  onRegenerateAI,
  onResetStructured,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayDayName());
  const [previewEx, setPreviewEx] = useState<ExerciseDefinition | null>(null);
  const [requestNote, setRequestNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const dayPlan = weeklyPlan.days.find((d) => d.day === selectedDay) ?? weeklyPlan.days[0];

  const handleGenerate = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsGenerating(true);
    try {
      await onRegenerateAI(requestNote);
      setSuccessMsg('New personalized 7-day plan generated and saved locally.');
      setRequestNote('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not generate an AI plan right now. Your existing saved plan was preserved.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {weeklyPlan.source === 'ai-generated' ? 'AI-personalized schedule' : 'Structured beginner schedule'}
            <span className="mx-2 text-slate-300">·</span>
            Difficulty scale <span className="font-mono-num">{weeklyPlan.difficultyScale.toFixed(2)}×</span>
            {weeklyPlan.isDeloadWeek && (
              <>
                <span className="mx-2 text-slate-300">·</span>
                <span className="text-emerald-700 font-semibold">Deload week active</span>
              </>
            )}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            {weeklyPlan.weekLabel}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{weeklyPlan.coachNote}</p>
        </div>

        {/* Duration selector */}
        <div className="flex items-center gap-2 shrink-0">
          <Clock className="w-4 h-4 text-slate-400" />
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            {([30, 45, 60] as const).map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => onChangeDuration(min)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors tabular-nums ${
                  profile.dailyTimeMinutes === min
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {min} min
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Plan generator bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <input
            type="text"
            value={requestNote}
            onChange={(e) => setRequestNote(e.target.value)}
            placeholder="Optional focus note (e.g., extra Muay Thai teep balance, lighter knees this week)..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F7F8FA] text-slate-900 placeholder:text-slate-400"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#F87171]" />
              )}
              {isGenerating ? 'Building plan...' : 'Generate AI Plan'}
            </button>
            <button
              type="button"
              onClick={onResetStructured}
              aria-label="Rebuild local structured plan"
              title="Rebuild structured local plan using your current settings"
              className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {avoidedExercises.length > 0 && (
          <p className="text-xs text-amber-800">
            Pain-caution active: paused movements ({avoidedExercises.join(', ')}) are automatically excluded from generated sessions.
          </p>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            {successMsg}
          </div>
        )}
      </div>

      {/* Day tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {DAYS_OF_WEEK.map((day) => {
          const item = weeklyPlan.days.find((d) => d.day === day);
          const active = day === selectedDay;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2.5 rounded-lg border text-left transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-semibold">{day}</div>
              <div
                className={`text-[11px] font-mono-num ${
                  active ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {item?.isActiveRecovery ? 'Recovery' : `${item?.durationMinutes ?? 45} min`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Detail */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 font-medium">
              {dayPlan.day}
              <span className="mx-2 text-slate-300">·</span>
              {dayPlan.disciplines.join(' + ')}
              <span className="mx-2 text-slate-300">·</span>
              {dayPlan.intensity}
              <span className="mx-2 text-slate-300">·</span>
              <span className="font-mono-num">{dayPlan.durationMinutes} min</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {dayPlan.title}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{dayPlan.recoveryGuidance}</p>
          </div>
          <button
            type="button"
            onClick={() => onStartWorkout(dayPlan)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Play className="w-4 h-4 fill-current" />
            Start {dayPlan.day}
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {dayPlan.exercises.map((item, idx) => {
            const def = EXERCISE_MAP[item.exerciseId];
            return (
              <div
                key={item.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-slate-500">
                    <span className="font-mono-num">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>{SECTION_LABELS[item.section] ?? item.section}</span>
                    <span className="text-slate-300">·</span>
                    <span>{def?.discipline ?? 'Training'}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{item.name}</h3>
                  <p className="text-xs text-slate-600 mt-1">{item.techniqueNote}</p>
                  <p className="text-[11px] text-amber-800/90 mt-1">{item.safetyNote}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right text-xs font-mono-num">
                    <div className="font-semibold text-slate-900">
                      {item.sets} ×{' '}
                      {item.durationSec ? `${item.durationSec}s` : item.reps ?? 'Controlled'}
                    </div>
                    <div className="text-slate-500">Rest {item.restSec}s</div>
                  </div>
                  {def && (
                    <button
                      type="button"
                      onClick={() => setPreviewEx(def)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-white transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Demo
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inline Demo Modal */}
      {previewEx && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setPreviewEx(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {previewEx.discipline} · {previewEx.difficulty}
                </p>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {previewEx.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEx(null)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <ExerciseAnimation
              animationId={previewEx.animationId}
              phases={previewEx.phases}
              exerciseName={previewEx.name}
              defaultView={previewEx.defaultView}
              supportedViews={previewEx.supportedViews}
            />
            <p className="text-sm text-slate-700 leading-relaxed">{previewEx.explanation}</p>
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <strong>Safety:</strong> {previewEx.safetyWarning}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
