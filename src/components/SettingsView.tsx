import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, Check, RefreshCw } from 'lucide-react';
import type { UserProfile } from '../types';

interface SettingsViewProps {
  profile: UserProfile;
  onSaveProfile: (next: UserProfile, rebuildPlan: boolean) => void;
  onExportData: () => void;
  onImportData: (jsonText: string) => void;
  onDeleteAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onSaveProfile,
  onExportData,
  onImportData,
  onDeleteAllData,
}) => {
  const [draft, setDraft] = useState<UserProfile>({ ...profile });
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (rebuildPlan: boolean) => {
    onSaveProfile({ ...draft, updatedAt: new Date().toISOString() }, rebuildPlan);
    setSavedToast(
      rebuildPlan
        ? 'Profile saved and weekly training plan refreshed (history preserved).'
        : 'Settings saved locally.'
    );
    setTimeout(() => setSavedToast(null), 3500);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      onImportData(text);
      setSavedToast('Backup restored successfully.');
      setTimeout(() => setSavedToast(null), 3500);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Invalid backup JSON file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-view-in">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Local-first browser storage · Changes preserve all workout history
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
          Settings
        </h1>
      </div>

      {savedToast && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <Check className="w-4 h-4 shrink-0" />
          {savedToast}
        </div>
      )}

      {/* Profile */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">Athlete Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="block">
            <span className="font-medium text-slate-700">Name</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Age</span>
            <input
              type="number"
              value={draft.age}
              onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 19 })}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-mono-num"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Height (cm)</span>
            <input
              type="number"
              value={draft.heightCm}
              onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) || 178 })}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-mono-num"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Weight (kg)</span>
            <input
              type="number"
              value={draft.weightKg}
              onChange={(e) => setDraft({ ...draft, weightKg: Number(e.target.value) || 72 })}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-mono-num"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
          <label className="block">
            <span className="font-medium text-slate-700">Experience</span>
            <select
              value={draft.experience}
              onChange={(e) =>
                setDraft({ ...draft, experience: e.target.value as UserProfile['experience'] })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="complete-beginner">Complete beginner</option>
              <option value="some-basics">Some basics</option>
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Daily duration</span>
            <select
              value={draft.dailyTimeMinutes}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  dailyTimeMinutes: Number(e.target.value) as 30 | 45 | 60,
                })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-mono-num"
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Location</span>
            <select
              value={draft.trainingLocation}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  trainingLocation: e.target.value as UserProfile['trainingLocation'],
                })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="home">Home</option>
              <option value="home-and-gym">Home & Gym</option>
            </select>
          </label>
        </div>

        <div className="pt-2">
          <span className="text-xs font-medium text-slate-700 block mb-2">Available equipment</span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['exerciseMat', 'Exercise mat'],
                ['skippingRope', 'Skipping rope'],
                ['punchingBag', 'Punching bag'],
                ['gymEquipment', 'Gym equipment'],
                ['trainingPartner', 'Training partner'],
              ] as const
            ).map(([k, label]) => (
              <label
                key={k}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={draft.equipment[k]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      equipment: { ...draft.equipment, [k]: e.target.checked },
                    })
                  }
                  className="accent-[#D9381E]"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Dietary, Voice & AI */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Nutrition, Voice & AI Coach Preferences
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="block">
            <span className="font-medium text-slate-700">Diet type</span>
            <select
              value={draft.dietary.dietType}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  dietary: {
                    ...draft.dietary,
                    dietType: e.target.value as UserProfile['dietary']['dietType'],
                  },
                })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="non-vegetarian">Non-vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">Water target (L/day)</span>
            <input
              type="number"
              step="0.25"
              min="1.5"
              max="6"
              value={draft.dietary.dailyWaterLitersTarget}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  dietary: {
                    ...draft.dietary,
                    dailyWaterLitersTarget: Number(e.target.value) || 3,
                  },
                })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-mono-num"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">AI coaching style</span>
            <select
              value={draft.ai.coachingStyle}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  ai: {
                    ...draft.ai,
                    coachingStyle: e.target.value as UserProfile['ai']['coachingStyle'],
                  },
                })
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="encouraging-beginner">Encouraging beginner</option>
              <option value="technical-detailed">Technical & detailed</option>
              <option value="concise-direct">Concise & direct</option>
            </select>
          </label>
        </div>

        <label className="block text-xs">
          <span className="font-medium text-slate-700">Allergies / foods to avoid</span>
          <input
            type="text"
            value={draft.dietary.allergies}
            onChange={(e) =>
              setDraft({ ...draft, dietary: { ...draft.dietary, allergies: e.target.value } })
            }
            placeholder="e.g., peanuts, shellfish"
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
          />
        </label>

        <div className="flex flex-wrap gap-5 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.dietary.preferIndianFoods}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  dietary: { ...draft.dietary, preferIndianFoods: e.target.checked },
                })
              }
              className="accent-[#D9381E]"
            />
            Prioritize Indian home foods
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.voice.speechOutputEnabled}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  voice: { ...draft.voice, speechOutputEnabled: e.target.checked },
                })
              }
              className="accent-[#D9381E]"
            />
            Enable voice speech playback
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.voice.autoReadResponses}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  voice: { ...draft.voice, autoReadResponses: e.target.checked },
                })
              }
              className="accent-[#D9381E]"
            />
            Auto-read AI Coach replies aloud
          </label>
        </div>

        <label className="block max-w-xs text-xs">
          <div className="flex justify-between mb-1">
            <span className="font-medium text-slate-700">Voice speed</span>
            <span className="font-mono-num">{draft.voice.speechRate.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.8"
            max="1.25"
            step="0.05"
            value={draft.voice.speechRate}
            onChange={(e) =>
              setDraft({
                ...draft,
                voice: { ...draft.voice, speechRate: Number(e.target.value) },
              })
            }
            className="w-full accent-[#D9381E]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            Save Settings
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
            Save & Regenerate Weekly Plan
          </button>
        </div>
      </section>

      {/* Data Backup & Privacy */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Local Data Backup & Privacy
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
          All FightLab data (profile, plans, workouts, measurements, chat history, video reviews, and partner checklists) belongs strictly to this browser using IndexedDB. It does not automatically sync across devices — export a JSON backup anytime.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportData}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Export My Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
          >
            <Upload className="w-4 h-4" />
            Import Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleFileImport(e)}
            className="sr-only"
          />

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
              Delete All Data
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteAllData();
                  setConfirmDelete(false);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-red-700 text-white hover:bg-red-800"
              >
                Confirm Reset Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 text-xs text-slate-600"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {importError && <p className="text-xs text-red-700">{importError}</p>}
      </section>
    </div>
  );
};
