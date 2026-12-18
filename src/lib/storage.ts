import type { AppDataSnapshot } from '../types';
import {
  DEFAULT_USER_PROFILE,
  buildDefaultNutritionGuidance,
  buildStructuredWeeklyPlan,
} from './progression';

const DB_NAME = 'fightlab-local-db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const SNAPSHOT_KEY = 'snapshot';
export const CURRENT_SCHEMA_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export function createInitialSnapshot(): AppDataSnapshot {
  const profile = { ...DEFAULT_USER_PROFILE, updatedAt: new Date().toISOString() };
  const weeklyPlan = buildStructuredWeeklyPlan(profile, { version: 1 });
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile,
    weeklyPlan,
    activeSession: null,
    completedSessions: [],
    measurements: [],
    chatMessages: [],
    hydrationLogs: [],
    nutritionGuidance: buildDefaultNutritionGuidance(profile),
    partnerProfile: null,
    partnerConnections: [],
    videoAnalyses: [],
    avoidedExercises: [],
    favoriteExerciseIds: [],
    practicedExercises: {},
  };
}

function migrateSnapshot(raw: Partial<AppDataSnapshot> | null | undefined): AppDataSnapshot {
  const base = createInitialSnapshot();
  if (!raw || typeof raw !== 'object') return base;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      ...base.profile,
      ...(raw.profile ?? {}),
      equipment: {
        ...base.profile.equipment,
        ...(raw.profile?.equipment ?? {}),
      },
      dietary: {
        ...base.profile.dietary,
        ...(raw.profile?.dietary ?? {}),
      },
      voice: {
        ...base.profile.voice,
        ...(raw.profile?.voice ?? {}),
      },
      ai: {
        ...base.profile.ai,
        ...(raw.profile?.ai ?? {}),
      },
    },
    weeklyPlan: raw.weeklyPlan?.days?.length === 7 ? raw.weeklyPlan : base.weeklyPlan,
    activeSession: raw.activeSession ?? null,
    completedSessions: Array.isArray(raw.completedSessions) ? raw.completedSessions : [],
    measurements: Array.isArray(raw.measurements) ? raw.measurements : [],
    chatMessages: Array.isArray(raw.chatMessages) ? raw.chatMessages : [],
    hydrationLogs: Array.isArray(raw.hydrationLogs) ? raw.hydrationLogs : [],
    nutritionGuidance: raw.nutritionGuidance ?? base.nutritionGuidance,
    partnerProfile: raw.partnerProfile ?? null,
    partnerConnections: Array.isArray(raw.partnerConnections) ? raw.partnerConnections : [],
    videoAnalyses: Array.isArray(raw.videoAnalyses) ? raw.videoAnalyses : [],
    avoidedExercises: Array.isArray(raw.avoidedExercises) ? raw.avoidedExercises : [],
    favoriteExerciseIds: Array.isArray(raw.favoriteExerciseIds) ? raw.favoriteExerciseIds : [],
    practicedExercises:
      raw.practicedExercises && typeof raw.practicedExercises === 'object'
        ? raw.practicedExercises
        : {},
    lastExportAt: raw.lastExportAt,
  };
}

export async function loadAppData(): Promise<AppDataSnapshot> {
  try {
    const db = await openDatabase();
    return await new Promise<AppDataSnapshot>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        if (!req.result) {
          resolve(createInitialSnapshot());
        } else {
          resolve(migrateSnapshot(req.result as Partial<AppDataSnapshot>));
        }
      };
    });
  } catch (err) {
    console.warn('IndexedDB load failed, falling back to local memory snapshot:', err);
    return createInitialSnapshot();
  }
}

export async function saveAppData(snapshot: AppDataSnapshot): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(
        { ...snapshot, schemaVersion: CURRENT_SCHEMA_VERSION },
        SNAPSHOT_KEY
      );
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
    });
  } catch (err) {
    console.warn('IndexedDB save failed:', err);
  }
}

export async function deleteAllAppData(): Promise<AppDataSnapshot> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
    });
  } catch (err) {
    console.warn('IndexedDB clear failed:', err);
  }
  return createInitialSnapshot();
}

export function exportSnapshotAsJson(snapshot: AppDataSnapshot): string {
  return JSON.stringify(
    { ...snapshot, schemaVersion: CURRENT_SCHEMA_VERSION, lastExportAt: new Date().toISOString() },
    null,
    2
  );
}

export function parseImportedSnapshot(jsonString: string): AppDataSnapshot {
  const parsed = JSON.parse(jsonString) as Partial<AppDataSnapshot>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.weeklyPlan) {
    throw new Error('Invalid FightLab backup file. Expected profile and weeklyPlan data.');
  }
  return migrateSnapshot(parsed);
}
