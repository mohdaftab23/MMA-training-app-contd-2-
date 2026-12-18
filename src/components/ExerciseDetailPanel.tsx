import React, { useEffect, useState } from 'react';
import {
  Star,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
  BookOpen,
  GraduationCap,
  Wind,
  Activity,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  MessageSquare,
  Check,
  XCircle,
} from 'lucide-react';
import type { ExerciseDefinition, ExercisePracticeRecord } from '../types';
import { EXERCISE_MAP } from '../data/exercises';
import { ExerciseAnimation } from './ExerciseAnimation';
import { FormComparison } from './FormComparison';

interface ExerciseDetailPanelProps {
  exercise: ExerciseDefinition;
  isFavorite: boolean;
  practiceRecord?: ExercisePracticeRecord;
  onToggleFavorite: (exerciseId: string) => void;
  onMarkPracticed: (exerciseId: string) => void;
  onSelectExercise: (exercise: ExerciseDefinition) => void;
  onAskCoach: (exerciseName: string) => void;
}

const DIFFICULTY_LABELS: Record<ExerciseDefinition['difficulty'], string> = {
  beginner: 'Beginner',
  foundation: 'Intermediate',
  developing: 'Advanced',
};

const EQUIPMENT_LABELS: Record<ExerciseDefinition['equipment'][number], string> = {
  none: 'No equipment',
  mat: 'Exercise mat',
  'skipping-rope': 'Skipping rope',
};

const FAMILIARITY_META: Record<
  ExercisePracticeRecord['familiarity'],
  { label: string; color: string; bg: string }
> = {
  learning: {
    label: 'Learning',
    color: 'text-slate-700',
    bg: 'bg-slate-100 border-slate-200',
  },
  practicing: {
    label: 'Practicing',
    color: 'text-amber-800',
    bg: 'bg-amber-50 border-amber-200',
  },
  familiar: {
    label: 'Familiar',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50 border-emerald-200',
  },
};

export const ExerciseDetailPanel: React.FC<ExerciseDetailPanelProps> = ({
  exercise,
  isFavorite,
  practiceRecord,
  onToggleFavorite,
  onMarkPracticed,
  onSelectExercise,
  onAskCoach,
}) => {
  const [syncedPhaseIndex, setSyncedPhaseIndex] = useState<number | undefined>(undefined);
  const [activePhaseDisplay, setActivePhaseDisplay] = useState(0);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [learnModeOpen, setLearnModeOpen] = useState(false);
  const [learnStep, setLearnStep] = useState(0);
  const [learnPhaseIdx, setLearnPhaseIdx] = useState(0);

  useEffect(() => {
    setSyncedPhaseIndex(undefined);
    setActivePhaseDisplay(0);
    setSelectedQuizOption(null);
    setLearnModeOpen(false);
    setLearnStep(0);
    setLearnPhaseIdx(0);
  }, [exercise.id]);

  const relatedExercises = (exercise.relatedIds ?? [])
    .map((id) => EXERCISE_MAP[id])
    .filter((ex): ex is ExerciseDefinition => Boolean(ex) && ex.id !== exercise.id);

  const equipmentText = exercise.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ');
  const familiarityInfo = practiceRecord
    ? FAMILIARITY_META[practiceRecord.familiarity]
    : FAMILIARITY_META.learning;

  const learnSteps = [
    'Understand',
    'Watch Demo',
    'Step-by-Step',
    ...(exercise.incorrectForm ? ['Form Check'] : []),
    'Safety',
    ...(exercise.understandingCheck ? ['Quick Check'] : []),
    'Ready',
  ];
  const currentLearnTitle = learnSteps[learnStep] ?? 'Ready';

  const handleCompleteLearnMode = () => {
    onMarkPracticed(exercise.id);
    setLearnModeOpen(false);
    setLearnStep(0);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
      {/* 1. Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs font-medium text-slate-500">
            <span>{exercise.discipline}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{DIFFICULTY_LABELS[exercise.difficulty]}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{equipmentText}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{exercise.soloSafe ? 'Solo-safe' : 'Partner required'}</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(exercise.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              aria-pressed={isFavorite}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                isFavorite
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
              {isFavorite ? 'Saved' : 'Favorite'}
            </button>

            <button
              type="button"
              onClick={() => onMarkPracticed(exercise.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${practiceRecord ? 'text-emerald-600' : 'text-slate-400'}`}
              />
              Mark Practiced
            </button>

            <button
              type="button"
              onClick={() => onAskCoach(exercise.name)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#D9381E]" />
              Ask AI Coach
            </button>
          </div>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
          {exercise.name}
        </h2>

        {/* Action & familiarity strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${familiarityInfo.bg} ${familiarityInfo.color}`}
            >
              {familiarityInfo.label}
              <span className="font-mono-num font-normal opacity-80">
                · {practiceRecord?.count ?? 0} logged
              </span>
            </span>
            {exercise.purposeTags && exercise.purposeTags.length > 0 && (
              <span className="text-slate-500">
                Focus: {exercise.purposeTags.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setLearnStep(0);
              setLearnPhaseIdx(0);
              setLearnModeOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4" />
            Learn Before Training
          </button>
        </div>
      </div>

      {/* 2. Large Upgraded Anatomical Animation */}
      <ExerciseAnimation
        animationId={exercise.animationId}
        phases={exercise.phases}
        exerciseName={exercise.name}
        defaultView={exercise.defaultView}
        supportedViews={exercise.supportedViews}
        externalPhaseIndex={syncedPhaseIndex}
        onPhaseChange={setActivePhaseDisplay}
      />

      {/* 3. Clickable Phase-by-Phase Breakdown synced with Animation */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">Step-by-Step Movement Phases</h3>
          <span className="text-[11px] text-slate-500">Click any step to pause & inspect</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {exercise.phases.map((phase, idx) => {
            const active = activePhaseDisplay === idx;
            return (
              <button
                key={`${exercise.id}-phase-${idx}`}
                type="button"
                onClick={() => {
                  setSyncedPhaseIndex(idx);
                  setActivePhaseDisplay(idx);
                }}
                className={`text-left p-3 rounded-lg border transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-[#F7F8FA] text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded ${
                      active ? 'bg-[#D9381E] text-white' : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    Step {idx + 1}
                  </span>
                  <span className="truncate">{phase.label}</span>
                </div>
                <p
                  className={`text-xs mt-1.5 leading-relaxed ${
                    active ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  {phase.cue}
                </p>
                {phase.detail && (
                  <p
                    className={`text-[11px] mt-1 leading-relaxed ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {phase.detail}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Correct vs Incorrect Form Comparison */}
      <FormComparison exercise={exercise} />

      {/* 5. Teaching Panel A–I */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#D9381E]" />
          <h3 className="text-base font-bold text-slate-900">Complete Beginner Teaching Guide</h3>
        </div>

        {exercise.requiresCoachNotice && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              <strong>Solo vs Coach Note:</strong> {exercise.requiresCoachNotice}
            </span>
          </div>
        )}

        {/* A. What is this exercise? */}
        <div className="bg-[#F7F8FA] border border-slate-200 rounded-xl p-4 space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            A · What is this exercise?
          </p>
          <p className="text-sm font-medium text-slate-900">{exercise.objective}</p>
          <p className="text-xs text-slate-600 leading-relaxed">{exercise.explanation}</p>
        </div>

        {/* B & C: Starting Position + How to Perform */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              B · Starting Position
            </p>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {exercise.positioning.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              C · How to Perform It
            </p>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {exercise.cues.map((cue) => (
                <li key={cue} className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* D & E: What Should I Feel? + Breathing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#D9381E]" />
              D · What Should I Feel?
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {exercise.whatShouldIFeel ??
                'Steady muscular control and smooth balance without sharp joint pain or breath-holding.'}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-sky-600" />
              E · Breathing
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">{exercise.breathing}</p>
          </div>
        </div>

        {/* F: Common Mistakes */}
        <div className="border border-amber-200 bg-amber-50/40 rounded-xl p-4 space-y-2">
          <p className="text-[11px] font-semibold text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            F · Common Mistakes
          </p>
          <ul className="space-y-1.5 text-xs text-amber-950 leading-relaxed">
            {exercise.commonMistakes.map((mistake) => (
              <li key={mistake} className="flex items-start gap-2">
                <span className="text-amber-600 font-bold">•</span>
                <span>{mistake}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* G & H: Beginner Variation + Progression */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
            <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wide">
              G · Beginner Variation
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {exercise.beginnerVariation ??
                'Slow the tempo down, reduce range of motion slightly, or take longer rest breaks until movement feels controlled.'}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide">
              H · Progression
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {exercise.progression ??
                'Once you can complete every rep with crisp balance and calm breathing, gradually add 1–2 reps or connect it inside a simple combination.'}
            </p>
          </div>
        </div>

        {/* Discipline note (Muay Thai vs Boxing nuance when applicable) */}
        {exercise.disciplineNote && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Discipline Note:</strong> {exercise.disciplineNote}
          </div>
        )}

        {/* I: Safety */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F0] border border-[#F5C2BA] text-xs text-[#7F1D1D] leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#D9381E]" />
          <span>
            <strong className="uppercase tracking-wide text-[11px] mr-1">I · Safety:</strong>
            {exercise.safetyWarning}
          </span>
        </div>
      </div>

      {/* 6. Sets / Reps / Duration / Rest Strip */}
      <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-slate-900 text-white text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Sets</p>
          <p className="font-mono-num text-xl font-bold mt-0.5">{exercise.defaultSets}</p>
        </div>
        <div className="border-x border-white/10">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            {exercise.defaultDurationSec ? 'Duration' : 'Reps'}
          </p>
          <p className="font-mono-num text-base sm:text-lg font-bold mt-0.5 leading-snug">
            {exercise.defaultDurationSec
              ? `${exercise.defaultDurationSec}s`
              : exercise.defaultReps ?? 'Controlled'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Rest</p>
          <p className="font-mono-num text-xl font-bold mt-0.5">{exercise.defaultRestSec}s</p>
        </div>
      </div>

      {/* 7. Quick Understanding Check + Self-Reported Familiarity Note */}
      <div className="space-y-4 pt-2 border-t border-slate-100">
        {exercise.understandingCheck && (
          <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-[#F7F8FA]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900">Quick Understanding Check</p>
              <span className="text-[11px] text-slate-500">Optional</span>
            </div>
            <p className="text-sm text-slate-800 font-medium">
              {exercise.understandingCheck.question}
            </p>
            <div className="space-y-2">
              {exercise.understandingCheck.options.map((opt, idx) => {
                const picked = selectedQuizOption === idx;
                const isCorrect = idx === exercise.understandingCheck?.correctIndex;
                const revealed = selectedQuizOption !== null;
                let cls = 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50';
                if (revealed && isCorrect) {
                  cls = 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium';
                } else if (revealed && picked && !isCorrect) {
                  cls = 'bg-red-50 border-red-300 text-red-950';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedQuizOption(idx)}
                    className={`w-full text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>{opt}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {revealed && picked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
            {selectedQuizOption !== null && (
              <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3 leading-relaxed">
                <strong>
                  {selectedQuizOption === exercise.understandingCheck.correctIndex
                    ? 'Spot on! '
                    : 'Good try — '}
                </strong>
                {exercise.understandingCheck.explanation}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Self-reported progress: <strong className="text-slate-800">{familiarityInfo.label}</strong>{' '}
            ({practiceRecord?.count ?? 0} practice check-in
            {(practiceRecord?.count ?? 0) === 1 ? '' : 's'}). Familiarity logs only track study &
            repetition — they do not verify physical form.
          </p>
        </div>
      </div>

      {/* 8. Related Exercises */}
      {relatedExercises.length > 0 && (
        <div className="space-y-2.5 pt-4 border-t border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Related Exercises</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {relatedExercises.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectExercise(rel)}
                className="text-left p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <p className="text-[10px] font-medium text-slate-500">
                  {rel.discipline} · {DIFFICULTY_LABELS[rel.difficulty]}
                </p>
                <p className="text-xs font-semibold text-slate-900 mt-0.5 line-clamp-1">
                  {rel.name}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Guided "Learn Before Training" Modal */}
      {learnModeOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setLearnModeOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Learn ${exercise.name}`}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-semibold text-[#D9381E] uppercase tracking-wide">
                  Learn Before Training · Step {learnStep + 1} of {learnSteps.length}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                  {exercise.name} — {currentLearnTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLearnModeOpen(false)}
                aria-label="Close guided learning"
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Progress Dots */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {learnSteps.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setLearnStep(idx)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 ${
                    idx === learnStep
                      ? 'bg-slate-900 text-white border-slate-900'
                      : idx < learnStep
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-white text-slate-500 border-slate-200'
                  }`}
                >
                  {idx + 1}. {label}
                </button>
              ))}
            </div>

            {/* Step Body */}
            <div className="space-y-4">
              {currentLearnTitle === 'Understand' && (
                <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                  <p className="font-semibold text-slate-900">{exercise.objective}</p>
                  <p>{exercise.explanation}</p>
                  <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs">
                    <strong className="text-slate-900">Equipment:</strong> {equipmentText} ·{' '}
                    <strong className="text-slate-900">Breathing:</strong> {exercise.breathing}
                  </div>
                </div>
              )}

              {currentLearnTitle === 'Watch Demo' && (
                <ExerciseAnimation
                  animationId={exercise.animationId}
                  phases={exercise.phases}
                  exerciseName={exercise.name}
                  defaultView={exercise.defaultView}
                  supportedViews={exercise.supportedViews}
                />
              )}

              {currentLearnTitle === 'Step-by-Step' && (
                <div className="space-y-3">
                  <ExerciseAnimation
                    animationId={exercise.animationId}
                    phases={exercise.phases}
                    exerciseName={exercise.name}
                    defaultView={exercise.defaultView}
                    supportedViews={exercise.supportedViews}
                    externalPhaseIndex={learnPhaseIdx}
                    onPhaseChange={setLearnPhaseIdx}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {exercise.phases.map((p, i) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setLearnPhaseIdx(i)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                          learnPhaseIdx === i
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Step {i + 1}: {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {currentLearnTitle === 'Form Check' && <FormComparison exercise={exercise} />}

              {currentLearnTitle === 'Safety' && (
                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5">
                    <p className="font-bold">Mistakes to watch out for:</p>
                    <ul className="space-y-1">
                      {exercise.commonMistakes.map((m) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FDF2F0] border border-[#F5C2BA] text-[#7F1D1D]">
                    <strong>Safety Rule:</strong> {exercise.safetyWarning}
                  </div>
                </div>
              )}

              {currentLearnTitle === 'Quick Check' && exercise.understandingCheck && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {exercise.understandingCheck.question}
                  </p>
                  {exercise.understandingCheck.options.map((opt, idx) => {
                    const picked = selectedQuizOption === idx;
                    const isCorrect = idx === exercise.understandingCheck?.correctIndex;
                    const revealed = selectedQuizOption !== null;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedQuizOption(idx)}
                        className={`w-full text-left px-3.5 py-2.5 text-xs rounded-lg border ${
                          revealed && isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                            : revealed && picked
                            ? 'bg-red-50 border-red-300 text-red-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                  {selectedQuizOption !== null && (
                    <p className="text-xs text-slate-700 bg-[#F7F8FA] border border-slate-200 rounded-lg p-3">
                      {exercise.understandingCheck.explanation}
                    </p>
                  )}
                </div>
              )}

              {currentLearnTitle === 'Ready' && (
                <div className="text-center space-y-3 py-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="font-display text-2xl font-bold text-slate-900">
                    You reviewed {exercise.name}
                  </h4>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    Start slowly with{' '}
                    <strong>
                      {exercise.defaultSets} ×{' '}
                      {exercise.defaultDurationSec
                        ? `${exercise.defaultDurationSec}s`
                        : exercise.defaultReps}
                    </strong>{' '}
                    focusing on balance and calm breathing. Marking practiced logs your self-study
                    locally.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                disabled={learnStep === 0}
                onClick={() => setLearnStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              {learnStep < learnSteps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setLearnStep((s) => Math.min(learnSteps.length - 1, s + 1))}
                  className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                >
                  Next Step
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCompleteLearnMode}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Ready & Practiced
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
