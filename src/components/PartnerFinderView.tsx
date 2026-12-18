import React, { useState } from 'react';
import {
  ShieldCheck,
  Copy,
  UserPlus,
  Check,
  Trash2,
  MapPin,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import type { DayOfWeek, PartnerCardProfile, PartnerConnection } from '../types';
import { DAYS_OF_WEEK, createDefaultMeetingChecklist } from '../lib/progression';
import { PartnerCardSchema } from '../lib/validation';

interface PartnerFinderViewProps {
  partnerProfile: PartnerCardProfile | null;
  connections: PartnerConnection[];
  defaultName: string;
  onSavePartnerProfile: (profile: PartnerCardProfile) => void;
  onAddConnection: (connection: PartnerConnection) => void;
  onUpdateConnection: (connection: PartnerConnection) => void;
  onRemoveConnection: (id: string) => void;
}

const DISCIPLINES = ['Muay Thai', 'Boxing', 'Kickboxing', 'MMA Striking', 'Wrestling Basics', 'BJJ Basics'];
const GEAR_OPTIONS = ['Hand wraps', 'Boxing gloves', 'Thai pads / mitts', 'Mouthguard', 'Shin guards', 'Headgear'];

function encodeInvite(profile: PartnerCardProfile): string {
  const json = JSON.stringify(profile);
  return `FIGHTLAB-PARTNER:${btoa(unescape(encodeURIComponent(json)))}`;
}

function decodeInvite(code: string): PartnerCardProfile {
  const cleaned = code.trim();
  const payload = cleaned.startsWith('FIGHTLAB-PARTNER:')
    ? cleaned.slice('FIGHTLAB-PARTNER:'.length)
    : cleaned;
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeURIComponent(escape(atob(payload))));
  } catch {
    parsed = JSON.parse(payload);
  }
  const result = PartnerCardSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('Invalid invite code format. Ask your training partner to copy their full FightLab invite code.');
  }
  return result.data;
}

export const PartnerFinderView: React.FC<PartnerFinderViewProps> = ({
  partnerProfile,
  connections,
  defaultName,
  onSavePartnerProfile,
  onAddConnection,
  onUpdateConnection,
  onRemoveConnection,
}) => {
  const [editingProfile, setEditingProfile] = useState(!partnerProfile);
  const [draft, setDraft] = useState<PartnerCardProfile>(
    partnerProfile ?? {
      id: `partner-${Date.now()}`,
      displayName: defaultName,
      cityArea: '',
      searchRadiusKm: 10,
      experienceLevel: 'complete-beginner',
      disciplines: ['Muay Thai', 'Boxing'],
      preferredDays: ['Saturday'],
      preferredTimeWindow: 'Morning (8–11 AM)',
      venuePreference: 'supervised-gym',
      equipmentAvailable: ['Hand wraps'],
      bio: 'Complete beginner looking for light, respectful, supervised technical drills only.',
      updatedAt: new Date().toISOString(),
    }
  );

  const [inviteInput, setInviteInput] = useState('');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [selectedConnId, setSelectedConnId] = useState<string | null>(connections[0]?.id ?? null);
  const [filterDiscipline, setFilterDiscipline] = useState<string>('all');

  const selectedConn = connections.find((c) => c.id === selectedConnId) ?? null;

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.displayName.trim() || !draft.cityArea.trim()) return;
    onSavePartnerProfile({
      ...draft,
      updatedAt: new Date().toISOString(),
    });
    setEditingProfile(false);
  };

  const handleCopyInvite = async () => {
    if (!partnerProfile) return;
    try {
      await navigator.clipboard.writeText(encodeInvite(partnerProfile));
      setCopyStatus('Invite code copied! Share it directly with a trusted local beginner.');
      setTimeout(() => setCopyStatus(null), 3500);
    } catch {
      setCopyStatus('Could not copy automatically. Please copy manually.');
    }
  };

  const handleImportPartner = (e: React.FormEvent) => {
    e.preventDefault();
    setImportError(null);
    try {
      const partner = decodeInvite(inviteInput);
      const exists = connections.find((c) => c.partner.id === partner.id);
      if (exists) {
        setSelectedConnId(exists.id);
        setInviteInput('');
        return;
      }
      const next: PartnerConnection = {
        id: `conn-${Date.now()}`,
        partner,
        status: 'saved',
        trustedContactInformed: false,
        safetyChecklist: createDefaultMeetingChecklist(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onAddConnection(next);
      setSelectedConnId(next.id);
      setInviteInput('');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not read partner invite code.');
    }
  };

  const toggleChecklistItem = (conn: PartnerConnection, itemId: string) => {
    const updatedChecklist = conn.safetyChecklist.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    const trustedChecked = updatedChecklist.find((i) => i.id === 'trusted-contact')?.checked ?? false;
    onUpdateConnection({
      ...conn,
      safetyChecklist: updatedChecklist,
      trustedContactInformed: trustedChecked,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleArrayItem = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const filteredConnections = connections.filter(
    (c) => filterDiscipline === 'all' || c.partner.disciplines.includes(filterDiscipline)
  );

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Supervised gym meetups · Invite-code matching · Pre-meeting safety checklists
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            Local Sparring Partner Finder
          </h1>
        </div>
        {partnerProfile && !editingProfile && (
          <button
            type="button"
            onClick={() => setEditingProfile(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
          >
            Edit My Partner Card
          </button>
        )}
      </div>

      {/* Honest local-first privacy notice + non-negotiable safety rules */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 space-y-2.5 text-xs text-amber-950">
        <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Safety-First Partner Rules (Mandatory)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 leading-relaxed">
          <p>• Always meet ONLY at a supervised MMA gym, martial arts studio, or public sport hall — never at private homes.</p>
          <p>• Tell a trusted friend or family member where you are going and when you will return.</p>
          <p>• Beginners should start with light pad/mitt or controlled technical drills — zero hard sparring or ego fighting.</p>
          <p>• Both partners must bring proper protective gear and agree either person can stop immediately.</p>
        </div>
        <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/70">
          Privacy note: FightLab stores data locally in your browser without exposing your home address or phone number to strangers. Exchange secure <strong>FightLab Invite Codes</strong> directly with verified local beginners from your gym, college, or community.
        </p>
      </div>

      {/* Two-column layout: My Partner Card + Import Partner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: My Partner Card */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            My Partner Profile Card
          </h2>

          {editingProfile || !partnerProfile ? (
            <form onSubmit={handleSaveCard} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">First name / Alias</span>
                  <input
                    required
                    type="text"
                    value={draft.displayName}
                    onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">City / Neighborhood (general area only)</span>
                  <input
                    required
                    type="text"
                    placeholder="e.g., South Bengaluru / Indiranagar"
                    value={draft.cityArea}
                    onChange={(e) => setDraft({ ...draft, cityArea: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Travel radius (km)</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={draft.searchRadiusKm}
                    onChange={(e) =>
                      setDraft({ ...draft, searchRadiusKm: Math.max(1, Number(e.target.value) || 5) })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Preferred public venue</span>
                  <select
                    value={draft.venuePreference}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        venuePreference: e.target.value as PartnerCardProfile['venuePreference'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                  >
                    <option value="supervised-gym">Supervised MMA/Boxing Gym</option>
                    <option value="martial-arts-studio">Martial Arts Studio Open Mat</option>
                    <option value="community-sport-hall">Public Community Sports Hall</option>
                  </select>
                </label>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 block mb-1.5">
                  Practice focus
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DISCIPLINES.map((d) => {
                    const active = draft.disciplines.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, disciplines: toggleArrayItem(draft.disciplines, d) })
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 font-medium'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 block mb-1.5">
                  Preferred training days
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((day) => {
                    const active = draft.preferredDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            preferredDays: active
                              ? draft.preferredDays.filter((x) => x !== day)
                              : ([...draft.preferredDays, day] as DayOfWeek[]),
                          })
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border ${
                          active
                            ? 'bg-[#FDF2F0] text-[#B91C1C] border-[#D9381E] font-medium'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-slate-700 block mb-1.5">
                  Gear you can bring
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GEAR_OPTIONS.map((g) => {
                    const active = draft.equipmentAvailable.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            equipmentAvailable: toggleArrayItem(draft.equipmentAvailable, g),
                          })
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border ${
                          active
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300 font-medium'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Short intro note</span>
                <textarea
                  rows={2}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18]"
                >
                  Save Partner Card
                </button>
                {partnerProfile && (
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    {partnerProfile.displayName}
                  </h3>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {partnerProfile.cityArea} · {partnerProfile.searchRadiusKm} km
                  </span>
                </div>
                <p className="text-xs text-slate-600">{partnerProfile.bio}</p>
                <div className="text-xs text-slate-700 pt-1">
                  <strong>Focus:</strong> {partnerProfile.disciplines.join(', ')}
                </div>
                <div className="text-xs text-slate-700">
                  <strong>Days:</strong> {partnerProfile.preferredDays.join(', ')} ·{' '}
                  {partnerProfile.preferredTimeWindow}
                </div>
                <div className="text-xs text-slate-700">
                  <strong>Gear:</strong> {partnerProfile.equipmentAvailable.join(', ') || 'None yet'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy My FightLab Invite Code
              </button>
              {copyStatus && <p className="text-xs text-emerald-700 font-medium">{copyStatus}</p>}
            </div>
          )}
        </section>

        {/* Right: Connect via Invite Code */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#D9381E]" />
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Connect With a Local Beginner
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Paste a friend&apos;s or gym-mate&apos;s <code className="font-mono">FIGHTLAB-PARTNER:...</code> invite code below to add them to your safe meetup planner and unlock the pre-session safety checklist.
          </p>

          <form onSubmit={handleImportPartner} className="space-y-3">
            <textarea
              rows={3}
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Paste FIGHTLAB-PARTNER:... code here"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-[#F7F8FA] text-slate-900"
            />
            {importError && (
              <p className="text-xs text-red-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {importError}
              </p>
            )}
            <button
              type="submit"
              disabled={!inviteInput.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] disabled:opacity-40"
            >
              Verify & Add Partner
            </button>
          </form>

          {/* How to find verified local beginners safely */}
          <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Recommended places to meet beginners safely</p>
            <ul className="space-y-1">
              <li>• Introductory Muay Thai or boxing trial classes at local gyms.</li>
              <li>• University / college martial arts clubs with faculty oversight.</li>
              <li>• Supervised community sports centers with padded flooring.</li>
            </ul>
          </div>
        </section>
      </div>

      {/* Saved Connections & Interactive Safety Checklists */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Saved Partners & Meetup Safety Checklists ({connections.length})
          </h2>
          {connections.length > 0 && (
            <select
              value={filterDiscipline}
              onChange={(e) => setFilterDiscipline(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All disciplines</option>
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </div>

        {connections.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-[#F7F8FA]">
            <p className="text-sm font-semibold text-slate-800">No training partners added yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              FightLab never lists fabricated strangers. Create your Partner Profile Card above and share your invite code with a local beginner you know from a gym or club.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {filteredConnections.map((conn) => {
                const active = conn.id === selectedConn?.id;
                const checkedCount = conn.safetyChecklist.filter((i) => i.checked).length;
                return (
                  <button
                    key={conn.id}
                    type="button"
                    onClick={() => setSelectedConnId(conn.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      active ? 'bg-[#FDF2F0]/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{conn.partner.displayName}</span>
                      <span className="font-mono-num text-[11px] text-slate-500">
                        Checklist {checkedCount}/{conn.safetyChecklist.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {conn.partner.cityArea} · {conn.partner.disciplines.join(', ')}
                    </p>
                    <p className="text-[11px] font-medium text-[#D9381E] mt-1 capitalize">
                      Status: {conn.status.replace('-', ' ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedConn && (
              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedConn.partner.displayName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedConn.partner.cityArea} · Prefers{' '}
                      {selectedConn.partner.venuePreference.replace(/-/g, ' ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveConnection(selectedConn.id);
                      setSelectedConnId(null);
                    }}
                    aria-label={`Remove ${selectedConn.partner.displayName}`}
                    className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Meetup details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="block">
                    <span className="font-medium text-slate-700">Supervised gym / public venue</span>
                    <input
                      type="text"
                      value={selectedConn.meetupVenue ?? ''}
                      onChange={(e) =>
                        onUpdateConnection({
                          ...selectedConn,
                          meetupVenue: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="Gym name & address"
                      className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="font-medium text-slate-700 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Proposed date & time
                    </span>
                    <input
                      type="text"
                      value={selectedConn.meetupDate ?? ''}
                      onChange={(e) =>
                        onUpdateConnection({
                          ...selectedConn,
                          meetupDate: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="e.g., Saturday 9:30 AM"
                      className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900"
                    />
                  </label>
                </div>

                {/* Interactive Pre-Meeting Safety Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900">
                    Pre-Meeting Safety Checklist (Complete all before meeting)
                  </h4>
                  <div className="space-y-2">
                    {selectedConn.safetyChecklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => toggleChecklistItem(selectedConn, item.id)}
                          className="w-4 h-4 mt-0.5 accent-[#D9381E] shrink-0"
                        />
                        <span className={item.checked ? 'line-through text-slate-400' : ''}>
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {selectedConn.safetyChecklist.every((i) => i.checked) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConnection({
                        ...selectedConn,
                        status: 'meetup-scheduled',
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Confirm Safe Supervised Meetup
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
