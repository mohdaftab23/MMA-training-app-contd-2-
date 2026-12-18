import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Award, Plus, CheckCircle2 } from 'lucide-react';
import type {
  AchievementBadge,
  CompletedSession,
  ProgressMeasurement,
  UserProfile,
} from '../types';
import { calculateStreak, getLevelInfo, getTotalXP } from '../lib/progression';

interface ProgressViewProps {
  profile: UserProfile;
  completedSessions: CompletedSession[];
  measurements: ProgressMeasurement[];
  achievements: AchievementBadge[];
  onAddMeasurement: (m: ProgressMeasurement) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  completedSessions,
  measurements,
  achievements,
  onAddMeasurement,
}) => {
  const [range, setRange] = useState<'week' | 'month'>('week');
  const [showForm, setShowForm] = useState(false);

  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [maxPushups, setMaxPushups] = useState('');
  const [maxSquats60s, setMaxSquats60s] = useState('');
  const [plankSeconds, setPlankSeconds] = useState('');
  const [selfStamina, setSelfStamina] = useState(3);
  const [selfStrength, setSelfStrength] = useState(3);
  const [selfSpeed, setSelfSpeed] = useState(3);
  const [selfMobility, setSelfMobility] = useState(3);
  const [selfFlexibility, setSelfFlexibility] = useState(3);
  const [selfStriking, setSelfStriking] = useState(2);
  const [selfGrappling, setSelfGrappling] = useState(2);
  const [notes, setNotes] = useState('');

  const totalXP = getTotalXP(completedSessions);
  const levelInfo = getLevelInfo(totalXP);
  const streak = calculateStreak(completedSessions);
  const totalHours =
    Math.round((completedSessions.reduce((s, x) => s + x.durationSeconds, 0) / 3600) * 10) / 10;

  const sessionChartData = useMemo(() => {
    const daysBack = range === 'week' ? 7 : 30;
    const rows: Array<{ label: string; minutes: number; completion: number }> = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const matching = completedSessions.filter((s) => s.date.slice(0, 10) === key);
      const minutes = Math.round(matching.reduce((sum, s) => sum + s.durationSeconds, 0) / 60);
      const completion = matching.length
        ? Math.round(matching.reduce((sum, s) => sum + s.completionPercent, 0) / matching.length)
        : 0;
      rows.push({
        label:
          range === 'week'
            ? d.toLocaleDateString(undefined, { weekday: 'short' })
            : `${d.getMonth() + 1}/${d.getDate()}`,
        minutes,
        completion,
      });
    }
    return rows;
  }, [completedSessions, range]);

  const weightChartData = useMemo(() => {
    return measurements
      .filter((m) => typeof m.weightKg === 'number')
      .slice()
      .sort((a, b) => (a.date > b.date ? 1 : -1))
      .map((m) => ({ date: m.date.slice(5), weightKg: m.weightKg }));
  }, [measurements]);

  const skillChartData = useMemo(() => {
    return measurements
      .filter((m) => typeof m.selfReportedStamina === 'number')
      .slice()
      .sort((a, b) => (a.date > b.date ? 1 : -1))
      .map((m) => ({
        date: m.date.slice(5),
        stamina: m.selfReportedStamina,
        mobility: m.selfReportedMobility,
        striking: m.selfReportedStrikingConfidence,
      }));
  }, [measurements]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: ProgressMeasurement = {
      id: `meas-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      weightKg: weightKg ? Number(weightKg) : undefined,
      maxPushups: maxPushups ? Number(maxPushups) : undefined,
      maxSquats60s: maxSquats60s ? Number(maxSquats60s) : undefined,
      plankSeconds: plankSeconds ? Number(plankSeconds) : undefined,
      selfReportedStamina: selfStamina,
      selfReportedStrength: selfStrength,
      selfReportedSpeed: selfSpeed,
      selfReportedMobility: selfMobility,
      selfReportedFlexibility: selfFlexibility,
      selfReportedStrikingConfidence: selfStriking,
      selfReportedGrapplingAwareness: selfGrappling,
      notes: notes.trim() || undefined,
    };
    onAddMeasurement(entry);
    setMaxPushups('');
    setMaxSquats60s('');
    setPlankSeconds('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Real logged data · Measured metrics separated from self-reported ratings
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            Progress & Milestones
          </h1>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['week', 'month'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                  range === r ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {r === 'week' ? 'Weekly' : 'Monthly'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Check-In
          </button>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Current Level</p>
          <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
            Lv {levelInfo.level} · {levelInfo.totalXP} XP
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{levelInfo.title}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Workouts</p>
          <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
            {completedSessions.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Streak: {streak} days</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Training Hours</p>
          <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1">{totalHours}h</p>
          <p className="text-xs text-slate-500 mt-0.5">Logged home practice</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Measurements Logged</p>
          <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
            {measurements.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Check-ins saved locally</p>
        </div>
      </div>

      {/* Manual measurement entry form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 animate-view-in"
        >
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Log Physical Check-In
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Measured results and self-reported skill assessments are stored and labeled separately.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800">Measured Numbers (Optional)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block text-xs">
                <span className="text-slate-600">Body weight (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
                />
              </label>
              <label className="block text-xs">
                <span className="text-slate-600">Max clean push-ups</span>
                <input
                  type="number"
                  value={maxPushups}
                  onChange={(e) => setMaxPushups(e.target.value)}
                  placeholder="e.g. 12"
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
                />
              </label>
              <label className="block text-xs">
                <span className="text-slate-600">Squats in 60s</span>
                <input
                  type="number"
                  value={maxSquats60s}
                  onChange={(e) => setMaxSquats60s(e.target.value)}
                  placeholder="e.g. 30"
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
                />
              </label>
              <label className="block text-xs">
                <span className="text-slate-600">Plank hold (sec)</span>
                <input
                  type="number"
                  value={plankSeconds}
                  onChange={(e) => setPlankSeconds(e.target.value)}
                  placeholder="e.g. 45"
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">
              Self-Reported Ratings (1–5, subjective personal feel)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(
                [
                  ['Stamina', selfStamina, setSelfStamina],
                  ['Strength', selfStrength, setSelfStrength],
                  ['Speed feel', selfSpeed, setSelfSpeed],
                  ['Mobility', selfMobility, setSelfMobility],
                  ['Flexibility', selfFlexibility, setSelfFlexibility],
                  ['Striking confidence', selfStriking, setSelfStriking],
                  ['Grappling awareness', selfGrappling, setSelfGrappling],
                ] as const
              ).map(([label, val, setter]) => (
                <label key={label} className="block text-xs">
                  <div className="flex justify-between text-slate-700 mb-1">
                    <span>{label}</span>
                    <span className="font-mono-num font-semibold">{val}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[#D9381E]"
                  />
                </label>
              ))}
            </div>
          </div>

          <label className="block text-xs">
            <span className="text-slate-600">Notes (optional)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Energy, sleep, soreness, or form observations..."
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            />
          </label>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
            >
              Save Check-In
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-600"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Training Minutes ({range === 'week' ? 'Last 7 Days' : 'Last 30 Days'})
          </h3>
          <p className="text-xs text-slate-500 mb-4">Measured directly from logged workouts</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="minutes" name="Minutes" fill="#D9381E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Body Weight Trend (Measured)</h3>
          <p className="text-xs text-slate-500 mb-4">Manual weigh-in entries in kg</p>
          {weightChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center border border-dashed border-slate-200 rounded-lg bg-[#F7F8FA] text-xs text-slate-500 text-center px-4">
              Log your first check-in to start tracking body weight over time.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Area type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#0F172A" fill="#CBD5E1" fillOpacity={0.35} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Self-reported skill chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Self-Reported Confidence & Conditioning (Subjective 1–5)
          </h3>
          <p className="text-xs text-slate-500">
            These ratings reflect your personal perception — FightLab never claims to objectively measure fighting ability or competition readiness.
          </p>
        </div>
        {skillChartData.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg bg-[#F7F8FA] text-xs text-slate-500">
            No self-reported check-ins yet. Click &ldquo;Log Check-In&rdquo; above to add your baseline.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={skillChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Line type="monotone" dataKey="stamina" name="Stamina (self)" stroke="#D9381E" strokeWidth={2} />
                <Line type="monotone" dataKey="mobility" name="Mobility (self)" stroke="#16A34A" strokeWidth={2} />
                <Line type="monotone" dataKey="striking" name="Striking confidence (self)" stroke="#0F172A" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Achievement Badges */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-[#D9381E]" />
          <h2 className="font-display text-2xl font-bold text-slate-900">Achievement Badges</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {achievements.map((badge) => {
            const unlocked = Boolean(badge.unlockedAt);
            const pct = Math.min(
              100,
              Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
            );
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border ${
                  unlocked
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-[#F7F8FA]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{badge.title}</h3>
                  {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] font-mono-num text-slate-500">
                  <span>{unlocked ? 'Unlocked' : 'In progress'}</span>
                  <span>
                    {badge.progressCurrent}/{badge.progressTarget}
                  </span>
                </div>
                <div className="mt-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${unlocked ? 'bg-emerald-600' : 'bg-slate-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
