import React, { useState } from 'react';
import { ShieldAlert, ArrowRight, Check } from 'lucide-react';
import type { UserProfile } from '../types';

interface OnboardingViewProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
}

const PAIN_AREAS = ['Shoulders', 'Wrists', 'Lower back', 'Knees', 'Ankles', 'Neck'];

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  initialProfile,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<UserProfile>({ ...initialProfile });
  const [imgFailed, setImgFailed] = useState(false);

  const togglePainArea = (area: string) => {
    setDraft((prev) => {
      const exists = prev.currentPainAreas.includes(area);
      return {
        ...prev,
        currentPainAreas: exists
          ? prev.currentPainAreas.filter((a) => a !== area)
          : [...prev.currentPainAreas, area],
      };
    });
  };

  const canFinish = draft.safetyDisclaimerAccepted && draft.medicalClearanceAcknowledged;

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left editorial photo panel */}
        <div className="lg:col-span-5 relative bg-slate-100 flex flex-col justify-between min-h-[260px] lg:min-h-[600px]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/fightlab_onboarding_gear_1797612513361.jpg"
              alt="Minimalist home training mat, skipping rope, cotton hand wraps, and water bottle"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 via-transparent to-slate-900/80" />

          <div className="relative z-10 p-6 sm:p-8">
            <span className="font-display text-3xl font-bold tracking-tight text-white drop-shadow-sm">
              FightLab
            </span>
          </div>

          <div className="relative z-10 p-6 sm:p-8 text-white">
            <p className="text-xs font-medium text-white/80 mb-2">
              Personal home MMA training system
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-balance">
              Build calm, safe fundamentals from day one.
            </h1>
            <p className="mt-3 text-sm text-white/85 leading-relaxed">
              Muay Thai, boxing, and kickboxing foundations paired with solo wrestling movement, animated form guides, and safety-first AI coaching.
            </p>
          </div>
        </div>

        {/* Right setup form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Step indicator */}
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                Step {step} of 3
                <span className="mx-2 text-slate-300">·</span>
                {step === 1
                  ? 'Athlete Profile'
                  : step === 2
                  ? 'Equipment & Nutrition'
                  : 'Safety & Readiness'}
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={`h-1.5 w-7 rounded-full transition-colors ${
                      n <= step ? 'bg-[#D9381E]' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {step === 1 && (
              <div className="mt-6 space-y-5 animate-view-in">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Confirm your starting profile
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Pre-filled with your beginner home setup. You can edit any value anytime in Settings.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Display name</span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Age</span>
                    <input
                      type="number"
                      min={13}
                      max={80}
                      value={draft.age}
                      onChange={(e) =>
                        setDraft({ ...draft, age: Math.max(13, Number(e.target.value) || 19) })
                      }
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Height (cm)</span>
                    <input
                      type="number"
                      min={120}
                      max={230}
                      value={draft.heightCm}
                      onChange={(e) =>
                        setDraft({ ...draft, heightCm: Number(e.target.value) || 178 })
                      }
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Weight (kg)</span>
                    <input
                      type="number"
                      min={35}
                      max={180}
                      value={draft.weightKg}
                      onChange={(e) =>
                        setDraft({ ...draft, weightKg: Number(e.target.value) || 72 })
                      }
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 tabular-nums"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-700 block mb-2">
                    Default daily workout length
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([30, 45, 60] as const).map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setDraft({ ...draft, dailyTimeMinutes: min })}
                        className={`py-2.5 px-3 text-sm font-semibold rounded-lg border transition-colors tabular-nums ${
                          draft.dailyTimeMinutes === min
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {min} min
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-5 animate-view-in">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Home equipment & dietary preference
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    FightLab never assumes equipment or foods you do not use.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      ['exerciseMat', 'Exercise mat'],
                      ['skippingRope', 'Skipping rope'],
                      ['punchingBag', 'Punching bag'],
                      ['gymEquipment', 'Gym equipment'],
                      ['trainingPartner', 'Regular training partner'],
                    ] as const
                  ).map(([key, label]) => {
                    const checked = draft.equipment[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            equipment: { ...draft.equipment, [key]: !checked },
                          })
                        }
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                          checked
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{label}</span>
                        {checked && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-4">
                  <div>
                    <span className="text-xs font-medium text-slate-700 block mb-2">
                      Dietary preference
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['vegetarian', 'Vegetarian'],
                          ['eggetarian', 'Eggetarian'],
                          ['non-vegetarian', 'Non-veg'],
                          ['vegan', 'Vegan'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, dietary: { ...draft.dietary, dietType: val } })
                          }
                          className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                            draft.dietary.dietType === val
                              ? 'border-[#D9381E] bg-[#FDF2F0] text-[#B91C1C]'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">
                        Food allergies (optional)
                      </span>
                      <input
                        type="text"
                        placeholder="e.g., peanuts, lactose, none"
                        value={draft.dietary.allergies}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            dietary: { ...draft.dietary, allergies: e.target.value },
                          })
                        }
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">Meal budget</span>
                      <select
                        value={draft.dietary.budget}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            dietary: {
                              ...draft.dietary,
                              budget: e.target.value as UserProfile['dietary']['budget'],
                            },
                          })
                        }
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      >
                        <option value="low">Budget-friendly everyday staples</option>
                        <option value="moderate">Moderate balanced home meals</option>
                        <option value="flexible">Flexible</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.dietary.preferIndianFoods}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          dietary: { ...draft.dietary, preferIndianFoods: e.target.checked },
                        })
                      }
                      className="w-4 h-4 accent-[#D9381E]"
                    />
                    Include commonly available Indian foods (roti, rice, dal, curd, paneer, eggs, soy)
                  </label>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 space-y-5 animate-view-in">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Safety check before your first session
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Training alone requires extra discipline around joint care, space, and knowing when to stop.
                  </p>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-700 block mb-2">
                    Any current pain or sensitive areas? (optional)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PAIN_AREAS.map((area) => {
                      const active = draft.currentPainAreas.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => togglePainArea(area)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            active
                              ? 'border-amber-600 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {area}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">
                    Past injuries or physical limitations (optional)
                  </span>
                  <textarea
                    rows={2}
                    placeholder="Mention sprains, asthma, dizziness history, or leave blank if none."
                    value={draft.injuriesOrLimitations}
                    onChange={(e) =>
                      setDraft({ ...draft, injuriesOrLimitations: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                  />
                </label>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Key solo-training rules
                  </div>
                  <p>
                    No unsupervised sparring, no punching walls or hard objects, and no solo throws, takedowns, chokes, or joint locks. Stop immediately if you experience sharp pain, dizziness, or chest discomfort.
                  </p>
                </div>

                <div className="space-y-2.5 text-sm text-slate-800">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.safetyDisclaimerAccepted}
                      onChange={(e) =>
                        setDraft({ ...draft, safetyDisclaimerAccepted: e.target.checked })
                      }
                      className="w-4 h-4 mt-0.5 accent-[#D9381E] shrink-0"
                    />
                    <span>
                      I understand FightLab is an educational training assistant, not a replacement for a qualified MMA coach, and supervised gym coaching is required before competition.
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.medicalClearanceAcknowledged}
                      onChange={(e) =>
                        setDraft({ ...draft, medicalClearanceAcknowledged: e.target.checked })
                      }
                      className="w-4 h-4 mt-0.5 accent-[#D9381E] shrink-0"
                    />
                    <span>
                      I will listen to my body, stop if unwell, and consult a medical professional if I have health concerns or persistent pain.
                    </span>
                  </label>
                </div>

                <p className="text-[11px] text-slate-500">
                  Privacy note: All your profile, workout history, and preferences stay saved locally inside this browser via IndexedDB. They do not automatically sync across devices.
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onComplete({
                    ...draft,
                    safetyDisclaimerAccepted: true,
                    medicalClearanceAcknowledged: true,
                    onboardingCompleted: true,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="text-xs font-medium text-slate-500 hover:text-slate-900 underline-offset-4 hover:underline"
              >
                Use default setup & start
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] transition-colors whitespace-nowrap"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canFinish}
                onClick={() =>
                  onComplete({
                    ...draft,
                    onboardingCompleted: true,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                Enter FightLab
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
