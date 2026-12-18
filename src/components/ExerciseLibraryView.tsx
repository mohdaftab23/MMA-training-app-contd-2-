import React, { useMemo, useState } from 'react';
import { Search, Star, CheckCircle2, RotateCcw } from 'lucide-react';
import { EXERCISES, GRAPPLING_CONCEPT_GUIDES } from '../data/exercises';
import type {
  DifficultyLevel,
  ExerciseDefinition,
  ExercisePracticeRecord,
  LibraryGroupCategory,
  PurposeTag,
} from '../types';
import { getPoseForView } from '../lib/exerciseVisuals';
import { BodyFigureSvg } from './BodyFigureSvg';
import { ExerciseDetailPanel } from './ExerciseDetailPanel';

interface ExerciseLibraryViewProps {
  onAskCoachAboutExercise: (name: string) => void;
  favoriteIds?: string[];
  practicedMap?: Record<string, ExercisePracticeRecord>;
  onToggleFavorite?: (exerciseId: string) => void;
  onMarkPracticed?: (exerciseId: string) => void;
}

type CategoryTabId = 'all' | 'favorites' | LibraryGroupCategory;
type DurationBucket = 'all' | 'quick' | 'standard' | 'longer';
type EquipmentFilter = 'all' | 'none' | 'mat' | 'skipping-rope';

const CATEGORY_TABS: Array<{ id: CategoryTabId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'strength', label: 'Strength' },
  { id: 'core', label: 'Core' },
  { id: 'conditioning', label: 'Conditioning' },
  { id: 'muay-thai', label: 'Muay Thai' },
  { id: 'boxing', label: 'Boxing' },
  { id: 'kickboxing', label: 'Kickboxing' },
  { id: 'wrestling', label: 'Wrestling' },
  { id: 'bjj', label: 'BJJ' },
  { id: 'judo', label: 'Judo' },
  { id: 'footwork', label: 'Footwork' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'flexibility', label: 'Flexibility' },
  { id: 'recovery', label: 'Recovery' },
];

const DIFFICULTY_OPTIONS: Array<{ value: 'all' | DifficultyLevel; label: string }> = [
  { value: 'all', label: 'All levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'foundation', label: 'Intermediate' },
  { value: 'developing', label: 'Advanced' },
];

const EQUIPMENT_OPTIONS: Array<{ value: EquipmentFilter; label: string }> = [
  { value: 'all', label: 'Any equipment' },
  { value: 'none', label: 'No equipment' },
  { value: 'mat', label: 'Exercise mat' },
  { value: 'skipping-rope', label: 'Skipping rope' },
];

const PURPOSE_OPTIONS: Array<{ value: 'all' | PurposeTag; label: string }> = [
  { value: 'all', label: 'Any purpose' },
  { value: 'strength', label: 'Strength' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'technique', label: 'Technique' },
  { value: 'mobility', label: 'Mobility' },
  { value: 'balance', label: 'Balance' },
  { value: 'core', label: 'Core' },
  { value: 'recovery', label: 'Recovery' },
  { value: 'self-defence', label: 'Self-defence' },
];

const DURATION_OPTIONS: Array<{ value: DurationBucket; label: string }> = [
  { value: 'all', label: 'Any duration' },
  { value: 'quick', label: 'Quick (≤45s)' },
  { value: 'standard', label: 'Standard (46–90s)' },
  { value: 'longer', label: 'Longer (>90s)' },
];

function getDifficultyLabel(level: DifficultyLevel): string {
  if (level === 'foundation') return 'Intermediate';
  if (level === 'developing') return 'Advanced';
  return 'Beginner';
}

function getDurationBucket(ex: ExerciseDefinition): DurationBucket {
  const sec = ex.defaultDurationSec ?? 60;
  if (sec <= 45) return 'quick';
  if (sec <= 90) return 'standard';
  return 'longer';
}

function getEquipmentSummary(eq: ExerciseDefinition['equipment']): string {
  if (eq.includes('skipping-rope')) return 'Rope';
  if (eq.includes('mat')) return 'Mat';
  return 'No gear';
}

const ExerciseThumb: React.FC<{ exercise: ExerciseDefinition }> = ({ exercise }) => {
  const pose = useMemo(() => {
    const view = exercise.defaultView ?? 'side';
    const midProgress =
      exercise.phases.length >= 3
        ? exercise.phases[Math.min(1, exercise.phases.length - 1)].progress
        : 0.35;
    return getPoseForView(exercise.animationId, midProgress, view);
  }, [exercise]);

  return (
    <div className="w-16 h-14 rounded-lg bg-[#F1F4F8] border border-slate-200 overflow-hidden shrink-0">
      <BodyFigureSvg
        pose={pose}
        ariaLabel={`${exercise.name} preview`}
        className="w-full h-full block"
        showGuides={false}
      />
    </div>
  );
};

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  onAskCoachAboutExercise,
  favoriteIds = [],
  practicedMap = {},
  onToggleFavorite = () => undefined,
  onMarkPracticed = () => undefined,
}) => {
  const [categoryTab, setCategoryTab] = useState<CategoryTabId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyLevel>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('all');
  const [purposeFilter, setPurposeFilter] = useState<'all' | PurposeTag>('all');
  const [durationFilter, setDurationFilter] = useState<DurationBucket>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ExerciseDefinition>(
    EXERCISES.find((e) => e.id === 'pushups') ?? EXERCISES[0]
  );

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: EXERCISES.length,
      favorites: EXERCISES.filter((e) => favoriteSet.has(e.id)).length,
    };
    for (const ex of EXERCISES) {
      if (ex.libraryCategory) {
        counts[ex.libraryCategory] = (counts[ex.libraryCategory] ?? 0) + 1;
      }
    }
    return counts;
  }, [favoriteSet]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (categoryTab === 'favorites') {
        if (!favoriteSet.has(ex.id)) return false;
      } else if (categoryTab !== 'all' && ex.libraryCategory !== categoryTab) {
        return false;
      }

      if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) return false;
      if (equipmentFilter !== 'all' && !ex.equipment.includes(equipmentFilter)) return false;
      if (purposeFilter !== 'all' && !ex.purposeTags?.includes(purposeFilter)) return false;
      if (durationFilter !== 'all' && getDurationBucket(ex) !== durationFilter) return false;

      if (q) {
        const hay = [
          ex.name,
          ex.discipline,
          ex.objective,
          ex.explanation,
          ...(ex.purposeTags ?? []),
          ex.libraryCategory ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    categoryTab,
    difficultyFilter,
    equipmentFilter,
    purposeFilter,
    durationFilter,
    query,
    favoriteSet,
  ]);

  const hasActiveFilters =
    categoryTab !== 'all' ||
    difficultyFilter !== 'all' ||
    equipmentFilter !== 'all' ||
    purposeFilter !== 'all' ||
    durationFilter !== 'all' ||
    query.trim().length > 0;

  const resetFilters = () => {
    setCategoryTab('all');
    setDifficultyFilter('all');
    setEquipmentFilter('all');
    setPurposeFilter('all');
    setDurationFilter('all');
    setQuery('');
  };

  return (
    <div className="space-y-5 animate-view-in">
      {/* Header + Search */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Visual learning system · {EXERCISES.length} home-safe exercises across 13 categories
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            Exercise Library
          </h1>
        </div>

        <label className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search exercises"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search push-up, teep, hook, shrimp, hip..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400"
          />
        </label>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_TABS.map((tab) => {
          const count = categoryCounts[tab.id] ?? 0;
          const active = categoryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.id === 'favorites' && (
                <Star className={`w-3 h-3 ${active ? 'fill-amber-300 text-amber-300' : 'text-amber-500'}`} />
              )}
              <span>{tab.label}</span>
              <span
                className={`font-mono-num text-[10px] ${
                  active ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Multi-facet filters */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as 'all' | DifficultyLevel)}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-[#F7F8FA] text-slate-800"
        >
          {DIFFICULTY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by equipment"
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value as EquipmentFilter)}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-[#F7F8FA] text-slate-800"
        >
          {EQUIPMENT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by purpose"
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value as 'all' | PurposeTag)}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-[#F7F8FA] text-slate-800"
        >
          {PURPOSE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by duration"
          value={durationFilter}
          onChange={(e) => setDurationFilter(e.target.value as DurationBucket)}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-[#F7F8FA] text-slate-800"
        >
          {DURATION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
          <span className="font-mono-num">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D9381E] hover:underline whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Two-column explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* List */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-[520px] lg:max-h-[calc(100vh-3rem)] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-slate-600">
                No exercises match your current search or filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50"
              >
                Show all {EXERCISES.length} exercises
              </button>
            </div>
          ) : (
            filtered.map((ex) => {
              const active = ex.id === selected.id;
              const fav = favoriteSet.has(ex.id);
              const practice = practicedMap[ex.id];
              return (
                <div
                  key={ex.id}
                  className={`flex items-center gap-3 p-3 transition-colors ${
                    active ? 'bg-[#FDF2F0]/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(ex)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <ExerciseThumb exercise={ex} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-slate-500">
                        <span className="truncate">
                          {ex.discipline} · {getDifficultyLabel(ex.difficulty)} ·{' '}
                          {getEquipmentSummary(ex.equipment)}
                        </span>
                        <span className="font-mono-num shrink-0">
                          {ex.defaultSets}×
                          {ex.defaultDurationSec ? `${ex.defaultDurationSec}s` : ex.defaultReps}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-semibold mt-0.5 truncate flex items-center gap-1.5 ${
                          active ? 'text-[#B91C1C]' : 'text-slate-900'
                        }`}
                      >
                        <span className="truncate">{ex.name}</span>
                        {practice && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                            aria-label={`Practiced ${practice.count} times`}
                          />
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {ex.objective}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ex.id)}
                    aria-label={fav ? `Remove ${ex.name} from favorites` : `Save ${ex.name}`}
                    className="p-1.5 rounded-lg hover:bg-white shrink-0"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        fav ? 'fill-amber-400 text-amber-500' : 'text-slate-300 hover:text-amber-500'
                      }`}
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Selected detail panel */}
        <div className="lg:col-span-7">
          <ExerciseDetailPanel
            exercise={selected}
            isFavorite={favoriteSet.has(selected.id)}
            practiceRecord={practicedMap[selected.id]}
            onToggleFavorite={onToggleFavorite}
            onMarkPracticed={onMarkPracticed}
            onSelectExercise={(ex) => setSelected(ex)}
            onAskCoach={onAskCoachAboutExercise}
          />
        </div>
      </div>

      {/* Introductory BJJ, Judo & Self-Defence Concepts */}
      <section className="pt-4 space-y-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            BJJ, Judo & Self-Defence Foundations
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Clear separation between solo home mobility drills and skills requiring a qualified
            coach and partner.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {GRAPPLING_CONCEPT_GUIDES.map((guide) => (
            <article
              key={guide.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-[#D9381E]">{guide.discipline}</p>
                <h3 className="text-base font-bold text-slate-900">{guide.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{guide.summary}</p>
                <ul className="space-y-1 text-xs text-slate-700 pt-1">
                  {guide.keyPrinciples.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[11px] leading-relaxed">
                <p className="text-emerald-800">
                  <strong>Solo safe:</strong> {guide.soloPracticeNote}
                </p>
                <p className="text-amber-900">
                  <strong>Coach needed:</strong> {guide.requiresCoachNote}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
