import React, { useState } from 'react';
import {
  Droplets,
  Moon,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Plus,
  Minus,
} from 'lucide-react';
import type { HydrationLog, NutritionGuidance, UserProfile } from '../types';

interface NutritionRecoveryViewProps {
  profile: UserProfile;
  guidance: NutritionGuidance | null;
  todayHydration: HydrationLog;
  onUpdateHydration: (log: HydrationLog) => void;
  onRefreshAINutrition: (goalNote: string) => Promise<void>;
}

export const NutritionRecoveryView: React.FC<NutritionRecoveryViewProps> = ({
  profile,
  guidance,
  todayHydration,
  onUpdateHydration,
  onRefreshAINutrition,
}) => {
  const [goalNote, setGoalNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const glassTarget = Math.max(4, Math.round(profile.dietary.dailyWaterLitersTarget * 4));
  const hydrationPct = Math.min(100, Math.round((todayHydration.glasses / glassTarget) * 100));

  const adjustGlasses = (delta: number) => {
    const nextGlasses = Math.max(0, Math.min(24, todayHydration.glasses + delta));
    onUpdateHydration({
      ...todayHydration,
      glasses: nextGlasses,
      liters: Math.round(nextGlasses * 0.25 * 100) / 100,
    });
  };

  const handleRefresh = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      await onRefreshAINutrition(goalNote);
      setSuccessMsg('Nutrition and recovery guidance refreshed using your saved dietary preferences.');
      setGoalNote('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to refresh AI nutrition guidance right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {profile.dietary.dietType} ·{' '}
            {profile.dietary.preferIndianFoods ? 'Indian home staples enabled' : 'Global staples'} ·{' '}
            Budget: {profile.dietary.budget}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            Nutrition & Recovery
          </h1>
        </div>
      </div>

      {/* Hydration & Sleep strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-sky-600" />
              <h2 className="text-base font-bold text-slate-900">Today&apos;s Hydration</h2>
            </div>
            <span className="font-mono-num text-sm font-semibold text-slate-900">
              {todayHydration.liters.toFixed(2)}L / {profile.dietary.dailyWaterLitersTarget.toFixed(1)}L
            </span>
          </div>

          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${hydrationPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-600 font-mono-num">
              {todayHydration.glasses} of {glassTarget} glasses (250ml each)
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustGlasses(-1)}
                aria-label="Remove one glass of water"
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => adjustGlasses(1)}
                aria-label="Add one glass of water"
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Glass
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Sleep Log</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="text-slate-600">Last night (hours)</span>
              <input
                type="number"
                step="0.5"
                min="3"
                max="14"
                value={todayHydration.sleepHours ?? ''}
                onChange={(e) =>
                  onUpdateHydration({
                    ...todayHydration,
                    sleepHours: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                placeholder="e.g. 8"
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-slate-600">Rest quality</span>
              <select
                value={todayHydration.sleepQuality ?? 4}
                onChange={(e) =>
                  onUpdateHydration({
                    ...todayHydration,
                    sleepQuality: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                  })
                }
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value={1}>1 · Very restless</option>
                <option value={2}>2 · Poor</option>
                <option value={3}>3 · Okay</option>
                <option value={4}>4 · Restful</option>
                <option value={5}>5 · Great recovery</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Aim for 7.5–9 hours nightly so joints, muscles, and coordination skills recover properly.
          </p>
        </div>
      </div>

      {/* Refresh with AI bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <input
            type="text"
            value={goalNote}
            onChange={(e) => setGoalNote(e.target.value)}
            placeholder="Optional note (e.g., quick college breakfast ideas, sore calves recovery)..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F7F8FA]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#F87171]" />
            )}
            {loading ? 'Updating...' : 'Personalize With AI'}
          </button>
        </div>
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

      {guidance && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <p className="text-xs text-slate-500 font-medium">
              {guidance.source === 'ai-generated' ? 'AI-personalized guidance' : 'Balanced baseline guidance'}
            </p>
            <p className="text-sm text-slate-800 leading-relaxed">{guidance.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
              <div>
                <strong className="text-slate-900 block mb-1">Pre-Workout Ideas</strong>
                <ul className="space-y-1">
                  {guidance.preWorkoutIdeas.map((idea) => (
                    <li key={idea}>• {idea}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong className="text-slate-900 block mb-1">Post-Workout Ideas</strong>
                <ul className="space-y-1">
                  {guidance.postWorkoutIdeas.map((idea) => (
                    <li key={idea}>• {idea}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Sample Balanced Day
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {guidance.sampleDayMeals.map((m) => (
                <div
                  key={m.meal}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{m.meal}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-500">{m.timing}</span>
                    <p className="text-sm text-slate-800 mt-0.5">{m.suggestion}</p>
                  </div>
                  <span className="text-slate-500 sm:text-right max-w-xs">{m.purpose}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
            <h3 className="text-sm font-bold text-slate-900">Nutrition & Recovery Notes</h3>
            {guidance.educationPoints.map((pt) => (
              <p key={pt}>• {pt}</p>
            ))}
            <p className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              {guidance.disclaimer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
