import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { ExerciseDefinition } from '../types';
import { getPoseForView } from '../lib/exerciseVisuals';
import { BodyFigureSvg } from './BodyFigureSvg';

interface FormComparisonProps {
  exercise: ExerciseDefinition;
}

export const FormComparison: React.FC<FormComparisonProps> = ({ exercise }) => {
  if (!exercise.incorrectForm) return null;

  const view = exercise.defaultView ?? 'side';
  // Snapshot at the key mid-movement phase (~50% or phase[2]) so errors are crystal clear
  const keyProgress =
    exercise.phases.length >= 3
      ? exercise.phases[Math.min(2, exercise.phases.length - 1)].progress
      : 0.5;

  const correctPose = getPoseForView(exercise.animationId, keyProgress, view);
  const wrongPose = getPoseForView(
    exercise.animationId,
    keyProgress,
    view,
    exercise.incorrectForm.variant
  );

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">
          Correct Form vs Common Incorrect Form
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Compare the safe alignment on the left with the mistake to avoid on the right.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Correct card */}
        <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl overflow-hidden">
          <div className="px-3.5 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Correct Form
          </div>
          <div className="bg-[#F6F9F7]">
            <BodyFigureSvg
              pose={correctPose}
              ariaLabel={`Correct form illustration for ${exercise.name}`}
              className="w-full h-48 block"
              tone="correct"
              showGuides
            />
          </div>
          <ul className="p-3.5 space-y-1 text-xs text-emerald-950 leading-relaxed">
            {exercise.positioning.slice(0, 3).map((item) => (
              <li key={item} className="flex items-start gap-1.5">
                <span className="text-emerald-600 font-bold">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Incorrect card */}
        <div className="bg-red-50/40 border border-red-200 rounded-xl overflow-hidden">
          <div className="px-3.5 py-2 bg-red-50 border-b border-red-200 flex items-center gap-2 text-xs font-semibold text-red-900">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            Avoid: {exercise.incorrectForm.title}
          </div>
          <div className="bg-[#FAF5F5]">
            <BodyFigureSvg
              pose={wrongPose}
              ariaLabel={`Common incorrect form for ${exercise.name}: ${exercise.incorrectForm.title}`}
              className="w-full h-48 block"
              tone="incorrect"
              showGuides
            />
          </div>
          <div className="p-3.5 space-y-2 text-xs text-red-950 leading-relaxed">
            <ul className="space-y-1">
              {exercise.incorrectForm.mistakes.map((m) => (
                <li key={m} className="flex items-start gap-1.5">
                  <span className="text-red-600 font-bold">•</span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
            <p className="pt-1.5 border-t border-red-200/80 text-slate-800">
              <strong className="text-emerald-800">How to fix:</strong>{' '}
              {exercise.incorrectForm.howToFix}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
