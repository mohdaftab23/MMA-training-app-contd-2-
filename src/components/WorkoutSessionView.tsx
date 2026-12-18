import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Plus,
  Minus,
  Volume2,
  VolumeX,
  MessageSquare,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react';
import type {
  ActiveSessionState,
  DailyWorkout,
  WorkoutFeedback,
} from '../types';
import { EXERCISE_MAP } from '../data/exercises';
import { ExerciseAnimation } from './ExerciseAnimation';
import { speakText, stopSpeaking, isSpeechSynthesisSupported } from '../lib/speech';

interface WorkoutSessionViewProps {
  workout: DailyWorkout;
  session: ActiveSessionState;
  speechRate: number;
  onUpdateSession: (next: ActiveSessionState) => void;
  onCompleteWorkout: (feedback: WorkoutFeedback, durationSeconds: number, completionPercent: number, exercisesCompleted: number) => void;
  onDiscardSession: () => void;
  onOpenCoachWithPrompt: (prompt: string) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const PAIN_OPTIONS = ['Shoulders', 'Wrists', 'Lower back', 'Knees', 'Ankles', 'Neck', 'Other'];

export const WorkoutSessionView: React.FC<WorkoutSessionViewProps> = ({
  workout,
  session,
  speechRate,
  onUpdateSession,
  onCompleteWorkout,
  onDiscardSession,
  onOpenCoachWithPrompt,
}) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Feedback form state
  const [feedback, setFeedback] = useState<WorkoutFeedback>({
    completedAll: true,
    difficultyRating: 3,
    fatigueRating: 3,
    breathingStaminaRating: 3,
    motivationRating: 4,
    painReported: false,
    painAreas: [],
    painNotes: '',
    difficultExercises: [],
    notes: '',
  });

  // Main live 1s session & rest ticker
  useEffect(() => {
    if (showFeedback || session.isPaused) return;
    const id = setInterval(() => {
      const nextRest =
        session.isResting && session.restRemainingSeconds > 0
          ? session.restRemainingSeconds - 1
          : 0;
      const stillResting = session.isResting && nextRest > 0;
      onUpdateSession({
        ...session,
        elapsedSeconds: session.elapsedSeconds + 1,
        restRemainingSeconds: nextRest,
        isResting: stillResting,
      });
    }, 1000);
    return () => clearInterval(id);
  }, [session, showFeedback, onUpdateSession]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const currentIdx = Math.min(session.currentExerciseIndex, workout.exercises.length - 1);
  const currentItem = workout.exercises[currentIdx];
  const currentDef = EXERCISE_MAP[currentItem.exerciseId];
  const currentExState = session.exerciseStates[currentIdx];
  const nextItem = workout.exercises[currentIdx + 1];

  const completedSetsTotal = session.exerciseStates.reduce(
    (sum, st) => sum + (st.skipped ? 0 : st.completedSets),
    0
  );
  const plannedSetsTotal = workout.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completionPercent = Math.min(
    100,
    Math.round((completedSetsTotal / Math.max(1, plannedSetsTotal)) * 100)
  );
  const exercisesCompletedCount = session.exerciseStates.filter(
    (st, i) => !st.skipped && st.completedSets >= (workout.exercises[i]?.sets ?? 1)
  ).length;

  const handleCompleteSet = () => {
    const updatedStates = session.exerciseStates.map((st, idx) =>
      idx === currentIdx ? { ...st, completedSets: st.completedSets + 1, skipped: false } : st
    );
    const doneWithExercise = updatedStates[currentIdx].completedSets >= currentItem.sets;

    if (doneWithExercise && currentIdx === workout.exercises.length - 1) {
      onUpdateSession({ ...session, exerciseStates: updatedStates, isResting: false });
      setShowFeedback(true);
      return;
    }

    if (doneWithExercise) {
      onUpdateSession({
        ...session,
        exerciseStates: updatedStates,
        currentExerciseIndex: currentIdx + 1,
        currentSet: 1,
        isResting: currentItem.restSec > 0,
        restRemainingSeconds: currentItem.restSec,
      });
    } else {
      onUpdateSession({
        ...session,
        exerciseStates: updatedStates,
        currentSet: updatedStates[currentIdx].completedSets + 1,
        isResting: currentItem.restSec > 0,
        restRemainingSeconds: currentItem.restSec,
      });
    }
  };

  const handleSkip = () => {
    const updatedStates = session.exerciseStates.map((st, idx) =>
      idx === currentIdx ? { ...st, skipped: true } : st
    );
    if (currentIdx >= workout.exercises.length - 1) {
      onUpdateSession({ ...session, exerciseStates: updatedStates });
      setShowFeedback(true);
      return;
    }
    onUpdateSession({
      ...session,
      exerciseStates: updatedStates,
      currentExerciseIndex: currentIdx + 1,
      currentSet: 1,
      isResting: false,
      restRemainingSeconds: 0,
    });
  };

  const handleRepeat = () => {
    const updatedStates = session.exerciseStates.map((st, idx) =>
      idx === currentIdx ? { ...st, completedSets: 0, skipped: false } : st
    );
    onUpdateSession({
      ...session,
      exerciseStates: updatedStates,
      currentSet: 1,
      isResting: false,
      restRemainingSeconds: 0,
    });
  };

  const handleAdjustReps = (delta: number) => {
    const baseLabel = currentExState.adjustedReps || currentItem.reps || `${currentItem.durationSec ?? 30}s`;
    const match = baseLabel.match(/(\d+)/);
    if (!match) return;
    const currentNum = parseInt(match[1], 10);
    const nextNum = Math.max(1, currentNum + delta);
    const nextLabel = baseLabel.replace(/\d+/, String(nextNum));
    const updatedStates = session.exerciseStates.map((st, idx) =>
      idx === currentIdx ? { ...st, adjustedReps: nextLabel } : st
    );
    onUpdateSession({ ...session, exerciseStates: updatedStates });
  };

  const handleSpeakInstructions = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const target = currentExState.adjustedReps || currentItem.reps || `${currentItem.durationSec ?? 30} seconds`;
    const text = `Next exercise: ${currentItem.name}. Set ${Math.min(
      currentExState.completedSets + 1,
      currentItem.sets
    )} of ${currentItem.sets}. Aim for ${target}. ${currentItem.techniqueNote} ${currentDef?.breathing ?? ''}`;
    speakText(text, {
      rate: speechRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  if (showFeedback) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-view-in">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Session Finished</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
              How did that feel?
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {workout.title} · {formatTimer(session.elapsedSeconds)} elapsed · {completionPercent}% completed
            </p>
          </div>

          {/* Ratings */}
          <div className="space-y-4">
            {(
              [
                ['difficultyRating', 'Workout difficulty', ['Too easy', 'Comfortable', 'Just right', 'Hard', 'Too hard']],
                ['fatigueRating', 'Current fatigue level', ['Fresh', 'Light', 'Moderate', 'Tired', 'Exhausted']],
                ['breathingStaminaRating', 'Breathing & stamina', ['Struggled', 'Heavy', 'Steady', 'Strong', 'Effortless']],
                ['motivationRating', 'Motivation after session', ['Low', 'Fair', 'Good', 'High', 'Great']],
              ] as const
            ).map(([key, label, anchors]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                  <span className="text-slate-800">{label}</span>
                  <span className="text-slate-500">
                    {feedback[key]}/5 · {anchors[feedback[key] - 1]}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFeedback({ ...feedback, [key]: n })}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-colors font-mono-num ${
                        feedback[key] === n
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Pain check */}
          <div className="p-4 rounded-xl border border-slate-200 bg-[#F7F8FA] space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={feedback.painReported}
                onChange={(e) => setFeedback({ ...feedback, painReported: e.target.checked })}
                className="w-4 h-4 accent-[#D9381E]"
              />
              Did you feel any unusual pain or joint discomfort?
            </label>

            {feedback.painReported && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {PAIN_OPTIONS.map((area) => {
                    const active = feedback.painAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() =>
                          setFeedback((prev) => ({
                            ...prev,
                            painAreas: active
                              ? prev.painAreas.filter((a) => a !== area)
                              : [...prev.painAreas, area],
                          }))
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border ${
                          active
                            ? 'border-amber-700 bg-amber-100 text-amber-950 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  value={feedback.painNotes}
                  onChange={(e) => setFeedback({ ...feedback, painNotes: e.target.value })}
                  placeholder="Describe where it hurt so FightLab pauses those movements safely."
                  className="w-full px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white text-slate-900"
                />
                <p className="text-xs text-amber-900">
                  We will automatically lower training intensity and pause flagged drills. Stop painful movements and seek medical assessment if discomfort persists.
                </p>
              </div>
            )}
          </div>

          {/* Difficult exercises */}
          <div>
            <span className="text-xs font-medium text-slate-700 block mb-2">
              Which exercises felt hardest? (optional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {workout.exercises.map((ex) => {
                const flagged = feedback.difficultExercises.includes(ex.exerciseId);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() =>
                      setFeedback((prev) => ({
                        ...prev,
                        difficultExercises: flagged
                          ? prev.difficultExercises.filter((id) => id !== ex.exerciseId)
                          : [...prev.difficultExercises, ex.exerciseId],
                      }))
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      flagged
                        ? 'border-[#D9381E] bg-[#FDF2F0] text-[#B91C1C] font-medium'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {ex.name}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">Session notes (optional)</span>
            <textarea
              rows={2}
              value={feedback.notes}
              onChange={(e) => setFeedback({ ...feedback, notes: e.target.value })}
              placeholder="e.g., Balance felt steadier on my teeps today."
              className="mt-1.5 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </label>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowFeedback(false)}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Back to Workout
            </button>
            <button
              type="button"
              onClick={() =>
                onCompleteWorkout(
                  { ...feedback, completedAll: completionPercent >= 95 },
                  session.elapsedSeconds,
                  completionPercent,
                  exercisesCompletedCount
                )
              }
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors"
            >
              <Check className="w-4 h-4" />
              Save Workout & Adapt Plan
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-view-in max-w-4xl mx-auto">
      {/* Top session status bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 font-medium">
            Active Session · Exercise {currentIdx + 1} of {workout.exercises.length}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 truncate">
            {workout.title}
          </h1>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Elapsed</p>
            <p className="font-mono-num text-xl font-bold text-slate-900">
              {formatTimer(session.elapsedSeconds)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Completed</p>
            <p className="font-mono-num text-xl font-bold text-[#D9381E]">
              {completionPercent}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSession({ ...session, isPaused: !session.isPaused })}
            aria-label={session.isPaused ? 'Resume timer' : 'Pause timer'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50"
          >
            {session.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {session.isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#D9381E] transition-all duration-300"
          style={{ width: `${completionPercent}%` }}
        />
      </div>

      {/* Rest overlay banner */}
      {session.isResting && (
        <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-300">Rest Interval — breathe calmly and shake out shoulders</p>
            <p className="font-mono-num text-4xl font-bold mt-0.5">
              {formatTimer(session.restRemainingSeconds)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSession({
                  ...session,
                  restRemainingSeconds: session.restRemainingSeconds + 15,
                })
              }
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white"
            >
              +15s Rest
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSession({ ...session, isResting: false, restRemainingSeconds: 0 })
              }
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] hover:bg-[#BE2F18] text-white"
            >
              Skip Rest
            </button>
          </div>
        </div>
      )}

      {/* Main current exercise workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          {currentDef ? (
            <ExerciseAnimation
              animationId={currentDef.animationId}
              phases={currentDef.phases}
              exerciseName={currentDef.name}
              defaultView={currentDef.defaultView}
              supportedViews={currentDef.supportedViews}
            />
          ) : (
            <div className="p-6 min-h-64 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-center gap-2 text-slate-700">
              <p className="text-xs font-semibold text-slate-500">Instructional Guide</p>
              <p className="text-base font-bold text-slate-900">{currentItem.name}</p>
              <p className="text-xs leading-relaxed">{currentItem.techniqueNote}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Visual demonstration unavailable for this custom entry — follow the written cues carefully.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {currentDef?.discipline ?? 'Training'} · Set{' '}
              <span className="font-mono-num font-semibold text-slate-900">
                {Math.min(currentExState.completedSets + 1, currentItem.sets)} / {currentItem.sets}
              </span>
            </p>
            <h2 className="font-display text-3xl font-bold text-slate-900 mt-1 leading-tight">
              {currentItem.name}
            </h2>
          </div>

          {/* Target reps/duration adjuster */}
          <div className="flex items-center justify-between py-3 border-y border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500 font-medium">Target per set</p>
              <p className="font-mono-num text-xl font-bold text-slate-900">
                {currentExState.adjustedReps ||
                  currentItem.reps ||
                  `${currentItem.durationSec ?? 30}s`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustReps(-1)}
                aria-label="Decrease repetitions or seconds"
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleAdjustReps(1)}
                aria-label="Increase repetitions or seconds"
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
            <p>
              <strong className="text-slate-900">Cue:</strong> {currentItem.techniqueNote}
            </p>
            {currentDef?.breathing && (
              <p>
                <strong className="text-slate-900">Breathing:</strong> {currentDef.breathing}
              </p>
            )}
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{currentItem.safetyNote}</span>
            </div>
          </div>

          {/* Primary action */}
          <button
            type="button"
            onClick={handleCompleteSet}
            className="w-full py-3.5 px-4 text-sm font-bold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            {currentExState.completedSets + 1 >= currentItem.sets &&
            currentIdx === workout.exercises.length - 1
              ? 'Finish Final Set'
              : `Complete Set ${Math.min(currentExState.completedSets + 1, currentItem.sets)}`}
          </button>

          {/* Secondary controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRepeat}
              className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Repeat
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Skip Exercise
            </button>
            {isSpeechSynthesisSupported() && (
              <button
                type="button"
                onClick={handleSpeakInstructions}
                className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                {isSpeaking ? 'Stop Voice' : 'Read Cues'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onOpenCoachWithPrompt(
                  `I am doing "${currentItem.name}" right now as a beginner. Give me 3 very quick, simple form cues and what mistake to avoid.`
                )
              }
              className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#D9381E]" />
              Ask Coach
            </button>
          </div>
        </div>
      </div>

      {/* Footer: next preview + end session */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-slate-600">
          {nextItem ? (
            <>
              <span className="font-semibold text-slate-900">Up next:</span> {nextItem.name} ·{' '}
              <span className="font-mono-num">
                {nextItem.sets} × {nextItem.durationSec ? `${nextItem.durationSec}s` : nextItem.reps}
              </span>
            </>
          ) : (
            <span className="font-semibold text-emerald-700">
              Final exercise — finish strong with clean control!
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFeedback(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            End & Log Session
          </button>
          <button
            type="button"
            onClick={onDiscardSession}
            aria-label="Discard unfinished session"
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
