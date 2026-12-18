import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Gauge,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Eye,
  Undo2,
} from 'lucide-react';
import type { AnimationId, ExercisePhase } from '../types';
import { getPoseForView } from '../lib/exerciseVisuals';
import { BodyFigureSvg } from './BodyFigureSvg';

interface ExerciseAnimationProps {
  animationId: AnimationId;
  phases: ExercisePhase[];
  exerciseName: string;
  compact?: boolean;
  defaultView?: 'side' | 'front';
  supportedViews?: Array<'side' | 'front'>;
  externalPhaseIndex?: number;
  onPhaseChange?: (index: number) => void;
}

export const ExerciseAnimation: React.FC<ExerciseAnimationProps> = ({
  animationId,
  phases,
  exerciseName,
  compact = false,
  defaultView = 'side',
  supportedViews,
  externalPhaseIndex,
  onPhaseChange,
}) => {
  const views = supportedViews && supportedViews.length > 0 ? supportedViews : [defaultView];
  const [view, setView] = useState<'side' | 'front'>(defaultView);
  const [isPlaying, setIsPlaying] = useState(true);
  const [stepMode, setStepMode] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const cycleMs =
    animationId === 'skipping-rope'
      ? 900
      : animationId === 'walking-recovery'
      ? 2000
      : 3200;

  useEffect(() => {
    setView(defaultView);
    setProgress(0);
    setActivePhaseIndex(0);
    setStepMode(false);
    setIsPlaying(true);
  }, [animationId, defaultView]);

  // Allow Learn-Before-Training stepper to drive exact phase
  useEffect(() => {
    if (typeof externalPhaseIndex === 'number' && phases[externalPhaseIndex]) {
      setIsPlaying(false);
      setStepMode(true);
      setActivePhaseIndex(externalPhaseIndex);
      setProgress(phases[externalPhaseIndex].progress);
    }
  }, [externalPhaseIndex, phases]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced && isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (!isPlaying || stepMode) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = now - lastTimeRef.current;
      lastTimeRef.current = now;
      const speed = slowMo ? 0.4 : 1.0;
      setProgress((prev) => (prev + (dt * speed) / cycleMs) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, stepMode, slowMo, cycleMs]);

  useEffect(() => {
    if (!phases.length || stepMode) return;
    let idx = 0;
    for (let i = 0; i < phases.length; i++) {
      if (progress >= phases[i].progress - 0.025) idx = i;
    }
    if (idx !== activePhaseIndex) {
      setActivePhaseIndex(idx);
      onPhaseChange?.(idx);
    }
  }, [progress, phases, stepMode, activePhaseIndex, onPhaseChange]);

  const pose = useMemo(
    () => getPoseForView(animationId, progress, view),
    [animationId, progress, view]
  );

  const activePhase = phases[activePhaseIndex] ?? phases[0];

  const jumpToPhase = (index: number) => {
    const bounded = Math.max(0, Math.min(phases.length - 1, index));
    setIsPlaying(false);
    setActivePhaseIndex(bounded);
    setProgress(phases[bounded].progress);
    onPhaseChange?.(bounded);
  };

  const handlePlayToggle = () => {
    if (isPlaying && !stepMode) {
      setIsPlaying(false);
    } else {
      setStepMode(false);
      setIsPlaying(true);
    }
  };

  const handleReplay = () => {
    setStepMode(false);
    setProgress(0);
    setActivePhaseIndex(0);
    setIsPlaying(true);
    onPhaseChange?.(0);
  };

  const handleReset = () => {
    setStepMode(false);
    setSlowMo(false);
    setIsPlaying(false);
    setProgress(0);
    setActivePhaseIndex(0);
    onPhaseChange?.(0);
  };

  const handleToggleStepMode = () => {
    setStepMode((prev) => {
      const next = !prev;
      if (next) {
        setIsPlaying(false);
        setProgress(phases[activePhaseIndex]?.progress ?? 0);
      } else {
        setIsPlaying(true);
      }
      return next;
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Top phase bar + camera view switch */}
      {!compact && activePhase && (
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-mono-num font-semibold shrink-0">
              Step {activePhaseIndex + 1} of {phases.length}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
              {activePhase.label}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {views.length > 1 && (
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
                role="group"
                aria-label="Camera viewing angle"
              >
                {views.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    aria-pressed={view === v}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                      view === v
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {v === 'front' ? 'Front View' : 'Side View'}
                  </button>
                ))}
              </div>
            )}
            <span className="font-mono-num text-[11px] text-slate-500">
              {stepMode ? 'Step Mode' : slowMo ? '0.4×' : '1.0×'}
            </span>
          </div>
        </div>
      )}

      {/* Main anatomical illustration stage */}
      <div className="relative bg-[#F3F5F8] border-b border-slate-200">
        <BodyFigureSvg
          pose={pose}
          ariaLabel={`Illustrated demonstration of ${exerciseName} (${view} view) — ${activePhase?.label ?? ''}`}
          className={`w-full block ${compact ? 'h-48' : 'h-64 sm:h-80'}`}
          showGuides
        />

        {/* Phase-specific instructional box */}
        {activePhase && (
          <div className="px-4 py-3 bg-white/95 border-t border-slate-200 text-xs leading-relaxed">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold text-slate-900">
                  {activePhase.label}
                  {compact && (
                    <span className="ml-2 font-mono-num text-[11px] font-normal text-slate-500">
                      ({activePhaseIndex + 1}/{phases.length})
                    </span>
                  )}
                </p>
                <p className="text-slate-700">{activePhase.cue}</p>
                {!compact && activePhase.detail && (
                  <p className="text-slate-500 text-[11px] pt-0.5">{activePhase.detail}</p>
                )}
              </div>
              <span className="font-mono-num text-[10px] text-slate-400 shrink-0 uppercase">
                {view}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive control bar */}
      <div className="p-3 flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            aria-label={isPlaying && !stepMode ? 'Pause animation' : 'Play animation'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {isPlaying && !stepMode ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {isPlaying && !stepMode ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay animation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay
          </button>

          <button
            type="button"
            onClick={() => {
              setStepMode(false);
              setSlowMo((s) => !s);
            }}
            aria-pressed={slowMo}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              slowMo
                ? 'border-[#D9381E] text-[#D9381E] bg-[#FDF2F0]'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            Slow Mo
          </button>

          {!compact && (
            <>
              <button
                type="button"
                onClick={handleToggleStepMode}
                aria-pressed={stepMode}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  stepMode
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" />
                Step Mode
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset animation to start"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Reset
              </button>
            </>
          )}
        </div>

        {/* Prev / Next Step buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => jumpToPhase(activePhaseIndex - 1)}
            disabled={activePhaseIndex === 0}
            aria-label="Previous movement step"
            className="inline-flex items-center gap-0.5 px-2 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {!compact && <span className="hidden sm:inline">Prev</span>}
          </button>
          <span className="px-2 text-xs font-mono-num text-slate-600 whitespace-nowrap">
            {activePhaseIndex + 1} / {phases.length}
          </span>
          <button
            type="button"
            onClick={() => jumpToPhase(activePhaseIndex + 1)}
            disabled={activePhaseIndex >= phases.length - 1}
            aria-label="Next movement step"
            className="inline-flex items-center gap-0.5 px-2 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35 transition-colors"
          >
            {!compact && <span className="hidden sm:inline">Next</span>}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Phase timeline pills for direct scrubbing */}
      {!compact && phases.length > 1 && (
        <div className="px-3 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {phases.map((phase, idx) => (
            <button
              key={`${phase.label}-${idx}`}
              type="button"
              onClick={() => jumpToPhase(idx)}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 border ${
                idx === activePhaseIndex
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {idx + 1}. {phase.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
