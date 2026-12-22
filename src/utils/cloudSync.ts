import {
  ActivityLogEntry,
  ActivitySeverity,
  AppSettings,
  AppThemeId,
  EmergencyContact,
  FontScaleLevel,
  GlucoseCategory,
  GlucoseRecord,
  Medication,
  MedicationMealTiming,
  MedicationShape,
  MedicationSoundTone,
  PersistedHealthState,
  SymptomLog,
  SymptomType,
  WaterState,
} from '../types/health';
import { normalizeThemeId } from './theme';
import {
  ALL_DAYS,
  CATEGORY_LABELS,
  createSeedState,
  evaluateGlucose,
  getDateKey,
  inferPeriodFromTime,
  MEAL_TIMING_LABELS,
  STORAGE_KEY,
  SYMPTOM_META,
} from './healthLogic';
import { appendActivity } from './activityLogic';

export type CloudSyncStatus = 'syncing' | 'cloud' | 'offline';

export const OFFLINE_QUEUE_KEY = 'sahabat_sehat_ibu_offline_queue_v1';

export interface MedicationPref {
  shape: MedicationShape;
  enabled: boolean;
  repeatDays: number[];
  soundTone: MedicationSoundTone;
  reminderOffsetMinutes: 0 | 5 | 10 | 15;
}

export interface CloudSettingsDocument {
  fontScale: FontScaleLevel;
  theme?: AppThemeId;
  alarmSoundEnabled: boolean;
  waterReminderEnabled: boolean;
  waterIntervalHours: 2 | 3;
  motherPhotoDataUrl?: string;
  contact: EmergencyContact;
  medicationPrefs?: Record<string, MedicationPref>;
}

export interface OfflineMutation {
  id: string;
  endpoint: '/api/health' | '/api/medications' | '/api/settings';
  method: 'POST' | 'PUT' | 'DELETE';
  body?: Record<string, unknown>;
  queryId?: number;
  createdAt: string;
}

export interface D1HealthLogRow {
  id: number;
  category: string;
  value_primary: number;
  value_secondary?: number | null;
  unit: string;
  note?: string | null;
  symptom?: string | null;
  recorded_at: string;
}

export interface D1MedicationRow {
  id: number;
  name: string;
  dosage: string;
  schedule_time: string;
  meal_note?: string | null;
  active?: number;
}

export interface D1MedicationLogRow {
  id: number;
  medication_id: number;
  taken_at: string;
  status: string;
}

export interface HealthApiPayload {
  category: string;
  value_primary: number;
  value_secondary: number | null;
  unit: string;
  note: string;
  symptom: string;
}

const VALID_SYMPTOMS: SymptomType[] = ['sehat', 'pusing', 'lemas', 'gemetar'];
const SYMPTOM_SCORES: Record<SymptomType, number> = {
  sehat: 1,
  lemas: 2,
  pusing: 3,
  gemetar: 4,
};

function isJsonResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') || '';
  return contentType.toLowerCase().includes('application/json');
}

export function parseD1NumericId(id: string): number | null {
  if (!/^\d+$/.test(id.trim())) return null;
  const num = Number(id);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function extractD1HealthLogId(id: string): number | null {
  const match = /^(?:d1-rec-|d1-sym-|d1-health-)(\d+)$/.exec(id.trim());
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function normalizeGlucoseCategory(raw: string): GlucoseCategory | null {
  const key = raw.trim().toLowerCase();
  if (key === 'gula_puasa' || key === 'puasa') return 'puasa';
  if (key === 'gula_setelah_makan' || key === 'setelah_makan') return 'setelah_makan';
  if (key === 'gula_sewaktu' || key === 'sewaktu' || key === 'gula' || key === 'glucose') {
    return 'sewaktu';
  }
  return null;
}

function normalizeMealTiming(raw?: string | null): MedicationMealTiming {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('sebelum')) return 'sebelum_makan';
  if (lower.includes('saat')) return 'saat_makan';
  return 'sesudah_makan';
}

function normalizeSymptom(raw?: string | null): SymptomType | null {
  const key = (raw || '').trim().toLowerCase();
  return VALID_SYMPTOMS.includes(key as SymptomType) ? (key as SymptomType) : null;
}

function normalizeSeverity(raw?: string | null): ActivitySeverity {
  const key = (raw || '').trim().toLowerCase();
  if (key === 'ok' || key === 'warn' || key === 'urgent' || key === 'info') return key;
  return 'info';
}

function splitActivityNote(note?: string | null): { title: string; detail?: string } {
  const clean = (note || '').trim();
  if (!clean) return { title: 'Aktivitas kesehatan tercatat' };
  const sepIdx = clean.indexOf(' | ');
  if (sepIdx === -1) return { title: clean };
  return {
    title: clean.slice(0, sepIdx).trim() || 'Aktivitas kesehatan tercatat',
    detail: clean.slice(sepIdx + 3).trim() || undefined,
  };
}

/** Load cached UI settings for fast initial paint / offline fallback (D1 /api/settings overrides on mount). */
export function loadSettingsOnly(): AppSettings {
  const defaultSettings = createSeedState().settings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw) as Partial<PersistedHealthState>;
    if (!parsed.settings) return defaultSettings;
    return {
      ...defaultSettings,
      ...parsed.settings,
      contact: {
        ...defaultSettings.contact,
        ...(parsed.settings.contact ?? {}),
      },
    };
  } catch {
    return defaultSettings;
  }
}

export function createEmptyClinicalState(
  settings: AppSettings = createSeedState().settings,
  now: Date = new Date(),
): PersistedHealthState {
  return {
    records: [],
    medications: [],
    symptoms: [],
    activities: [],
    water: {
      dateKey: getDateKey(now),
      glassesTaken: 0,
      dailyGoal: 8,
      intervalHours: 2,
    },
    settings,
  };
}

export function buildCloudSettingsPayload(
  settings: AppSettings,
  waterIntervalHours: 2 | 3,
  medications: Medication[],
): CloudSettingsDocument {
  const medicationPrefs: Record<string, MedicationPref> = {};
  for (const m of medications) {
    if (parseD1NumericId(m.id) !== null) {
      medicationPrefs[m.id] = {
        shape: m.shape,
        enabled: m.enabled,
        repeatDays: m.repeatDays?.length ? m.repeatDays : [...ALL_DAYS],
        soundTone: m.soundTone,
        reminderOffsetMinutes: m.reminderOffsetMinutes,
      };
    }
  }

  return {
    fontScale: settings.fontScale,
    theme: normalizeThemeId(settings.theme),
    alarmSoundEnabled: settings.alarmSoundEnabled,
    waterReminderEnabled: settings.waterReminderEnabled,
    waterIntervalHours: waterIntervalHours === 3 ? 3 : 2,
    ...(settings.motherPhotoDataUrl ? { motherPhotoDataUrl: settings.motherPhotoDataUrl } : {}),
    contact: {
      motherName: settings.contact.motherName || 'Ibu',
      childName: settings.contact.childName || 'Anak',
      childPhone: settings.contact.childPhone || '',
      doctorName: settings.contact.doctorName || '',
      doctorPhone: settings.contact.doctorPhone || '',
      homeAddress: settings.contact.homeAddress || '',
    },
    medicationPrefs,
  };
}

export function applyCloudSettingsToState(
  prev: PersistedHealthState,
  doc: CloudSettingsDocument,
): PersistedHealthState {
  const nextSettings: AppSettings = {
    fontScale: doc.fontScale || prev.settings.fontScale,
    theme: doc.theme ? normalizeThemeId(doc.theme) : normalizeThemeId(prev.settings.theme),
    alarmSoundEnabled:
      typeof doc.alarmSoundEnabled === 'boolean'
        ? doc.alarmSoundEnabled
        : prev.settings.alarmSoundEnabled,
    waterReminderEnabled:
      typeof doc.waterReminderEnabled === 'boolean'
        ? doc.waterReminderEnabled
        : prev.settings.waterReminderEnabled,
    contact: {
      motherName: doc.contact?.motherName ?? prev.settings.contact.motherName,
      childName: doc.contact?.childName ?? prev.settings.contact.childName,
      childPhone: doc.contact?.childPhone ?? prev.settings.contact.childPhone,
      doctorName: doc.contact?.doctorName ?? prev.settings.contact.doctorName,
      doctorPhone: doc.contact?.doctorPhone ?? prev.settings.contact.doctorPhone,
      homeAddress: doc.contact?.homeAddress ?? prev.settings.contact.homeAddress,
    },
  };
  if (doc.motherPhotoDataUrl) {
    nextSettings.motherPhotoDataUrl = doc.motherPhotoDataUrl;
  }

  const nextMedications = doc.medicationPrefs
    ? prev.medications.map((m) => {
        const pref = doc.medicationPrefs?.[m.id];
        if (!pref) return m;
        return {
          ...m,
          shape: pref.shape ?? m.shape,
          enabled: typeof pref.enabled === 'boolean' ? pref.enabled : m.enabled,
          repeatDays: pref.repeatDays?.length ? pref.repeatDays : m.repeatDays,
          soundTone: pref.soundTone ?? m.soundTone,
          reminderOffsetMinutes: pref.reminderOffsetMinutes ?? m.reminderOffsetMinutes,
        };
      })
    : prev.medications;

  return {
    ...prev,
    water: {
      ...prev.water,
      intervalHours: doc.waterIntervalHours === 3 ? 3 : 2,
    },
    medications: nextMedications,
    settings: nextSettings,
  };
}

export function buildGlucosePayload(
  value: number,
  category: GlucoseCategory,
  note?: string,
): HealthApiPayload {
  return {
    category: `gula_${category}`,
    value_primary: value,
    value_secondary: null,
    unit: 'mg/dL',
    note: note?.trim() || '',
    symptom: '',
  };
}

export function buildWaterPayload(glassesTaken: number, dailyGoal: number): HealthApiPayload {
  return {
    category: 'water',
    value_primary: glassesTaken,
    value_secondary: dailyGoal,
    unit: 'gelas',
    note:
      glassesTaken >= dailyGoal
        ? `Target harian ${dailyGoal} gelas tercapai!`
        : `Minum air putih (${glassesTaken}/${dailyGoal} gelas)`,
    symptom: '',
  };
}

export function buildSymptomPayload(symptom: SymptomType): HealthApiPayload {
  const meta = SYMPTOM_META[symptom];
  return {
    category: 'symptom',
    value_primary: SYMPTOM_SCORES[symptom],
    value_secondary: null,
    unit: 'status',
    note: meta.label,
    symptom,
  };
}

export function buildActivityPayload(
  title: string,
  detail: string | undefined,
  severity: ActivitySeverity,
): HealthApiPayload {
  const combinedNote = detail?.trim() ? `${title.trim()} | ${detail.trim()}` : title.trim();
  return {
    category: 'activity',
    value_primary: 1,
    value_secondary: null,
    unit: 'kegiatan',
    note: combinedNote,
    symptom: severity,
  };
}

export function buildSosPayload(): HealthApiPayload {
  return {
    category: 'sos',
    value_primary: 1,
    value_secondary: null,
    unit: 'kali',
    note: 'Membuka Bantuan Darurat (SOS) | Tercatat otomatis untuk pemantauan keluarga',
    symptom: 'urgent',
  };
}

export function buildAddMedicationPayload(med: Omit<Medication, 'id' | 'takenDates'>) {
  return {
    name: med.name.trim(),
    dosage: med.dose.trim() || '1 tablet',
    schedule_time: med.time.trim() || '08:00',
    meal_note: MEAL_TIMING_LABELS[med.mealTiming] || '',
  };
}

export function buildUpdateMedicationPayload(
  medId: string,
  med: Omit<Medication, 'id' | 'takenDates'>,
): Record<string, unknown> | null {
  const numericId = parseD1NumericId(medId);
  if (numericId === null) return null;
  return {
    id: numericId,
    name: med.name.trim(),
    dosage: med.dose.trim() || '1 tablet',
    schedule_time: med.time.trim() || '08:00',
    meal_note: MEAL_TIMING_LABELS[med.mealTiming] || '',
    active: 1,
  };
}

export function buildMedicationTakenPayload(medId: string, taken: boolean) {
  const numericId = parseD1NumericId(medId);
  if (numericId === null) return null;
  return {
    action: 'log_taken' as const,
    medication_id: numericId,
    status: taken ? 'taken' : 'untaken',
  };
}

export function mapHealthLogsToState(
  rows: D1HealthLogRow[],
  currentWater: Pick<WaterState, 'dailyGoal' | 'intervalHours'>,
  now: Date = new Date(),
): Pick<PersistedHealthState, 'records' | 'symptoms' | 'water' | 'activities'> {
  const todayKey = getDateKey(now);
  const dailyGoal = Math.max(1, currentWater.dailyGoal || 8);
  const baseWater: WaterState = {
    dateKey: todayKey,
    glassesTaken: 0,
    dailyGoal,
    intervalHours: currentWater.intervalHours || 2,
  };

  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      records: [],
      symptoms: [],
      water: baseWater,
      activities: [],
    };
  }

  const sortedRows = [...rows].sort(
    (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
  );

  const glucoseRecords: GlucoseRecord[] = [];
  const symptomLogs: SymptomLog[] = [];
  const activities: ActivityLogEntry[] = [];
  let latestWaterToday: D1HealthLogRow | null = null;

  for (const row of sortedRows) {
    const rawCategory = (row.category || '').trim().toLowerCase();
    const glucoseCategory = normalizeGlucoseCategory(rawCategory);
    if (glucoseCategory && Number.isFinite(Number(row.value_primary))) {
      const value = Math.round(Number(row.value_primary));
      const ev = evaluateGlucose(value, glucoseCategory);
      const note = row.note?.trim() || undefined;
      glucoseRecords.push({
        id: `d1-rec-${row.id}`,
        value,
        category: glucoseCategory,
        timestamp: row.recorded_at,
        note,
      });
      activities.push({
        id: `d1-health-${row.id}`,
        type: 'gula',
        title: `Cek gula darah ${value} mg/dL (${CATEGORY_LABELS[glucoseCategory]})`,
        detail: note ? `${ev.shortLabel} · ${note}` : ev.shortLabel,
        timestamp: row.recorded_at,
        severity: ev.level === 'normal' ? 'ok' : ev.level === 'waspada' ? 'warn' : 'urgent',
        meta: {
          glucoseValue: value,
          glucoseLevel: ev.level,
          categoryLabel: CATEGORY_LABELS[glucoseCategory],
        },
      });
      continue;
    }

    if (rawCategory === 'water' || rawCategory === 'air') {
      const rowDateKey = getDateKey(new Date(row.recorded_at));
      if (rowDateKey === todayKey && !latestWaterToday) {
        latestWaterToday = row;
      }
      const glasses = Math.max(0, Math.round(Number(row.value_primary) || 0));
      const goal = Math.max(1, Math.round(Number(row.value_secondary) || dailyGoal));
      activities.push({
        id: `d1-health-${row.id}`,
        type: 'air',
        title: `Minum air putih (${glasses}/${goal} gelas)`,
        detail:
          row.note?.trim() ||
          (glasses >= goal ? 'Target harian tercapai!' : 'Tetap terhidrasi ya Bu'),
        timestamp: row.recorded_at,
        severity: glasses >= goal ? 'ok' : 'info',
        meta: { waterGlasses: glasses },
      });
      continue;
    }

    if (rawCategory === 'symptom' || rawCategory === 'gejala') {
      const symptom = normalizeSymptom(row.symptom);
      if (symptom) {
        const meta = SYMPTOM_META[symptom];
        symptomLogs.push({
          id: `d1-sym-${row.id}`,
          symptom,
          timestamp: row.recorded_at,
        });
        activities.push({
          id: `d1-health-${row.id}`,
          type: 'gejala',
          title: `Merasa ${meta.label}`,
          detail: meta.advice,
          timestamp: row.recorded_at,
          severity: meta.severity === 'urgent' ? 'urgent' : meta.severity === 'warn' ? 'warn' : 'ok',
          meta: { symptom },
        });
      }
      continue;
    }

    if (rawCategory === 'sos') {
      const parsed = splitActivityNote(row.note);
      activities.push({
        id: `d1-health-${row.id}`,
        type: 'sos',
        title: parsed.title || 'Membuka Bantuan Darurat (SOS)',
        detail: parsed.detail || 'Tercatat otomatis untuk pemantauan keluarga',
        timestamp: row.recorded_at,
        severity: 'urgent',
      });
      continue;
    }

    const parsed = splitActivityNote(row.note);
    activities.push({
      id: `d1-health-${row.id}`,
      type: 'aktivitas',
      title: parsed.title,
      detail: parsed.detail || (row.unit ? `${row.value_primary} ${row.unit}` : undefined),
      timestamp: row.recorded_at,
      severity: normalizeSeverity(row.symptom),
    });
  }

  const nextWater: WaterState = latestWaterToday
    ? {
        ...baseWater,
        glassesTaken: Math.min(
          dailyGoal,
          Math.max(0, Math.round(Number(latestWaterToday.value_primary) || 0)),
        ),
        lastDrinkAt: latestWaterToday.recorded_at,
      }
    : baseWater;

  return {
    records: glucoseRecords,
    symptoms: symptomLogs.slice(0, 20),
    water: nextWater,
    activities,
  };
}

export function mapMedicationsToState(
  medRows: D1MedicationRow[],
  logRows: D1MedicationLogRow[],
  previousMeds: Medication[] = [],
  cloudPrefs?: Record<string, MedicationPref>,
): { medications: Medication[]; logActivities: ActivityLogEntry[] } {
  if (!Array.isArray(medRows) || medRows.length === 0) {
    return { medications: [], logActivities: [] };
  }

  const takenByMedId = new Map<string, Record<string, boolean>>();
  const sortedLogsAsc = [...(Array.isArray(logRows) ? logRows : [])].sort(
    (a, b) => new Date(a.taken_at).getTime() - new Date(b.taken_at).getTime(),
  );

  for (const log of sortedLogsAsc) {
    const key = String(log.medication_id);
    const existing = takenByMedId.get(key) ?? {};
    const dateKey = getDateKey(new Date(log.taken_at));
    existing[dateKey] = log.status === 'taken';
    takenByMedId.set(key, existing);
  }

  const medications: Medication[] = medRows.map((row) => {
    const id = String(row.id);
    const time = row.schedule_time || '08:00';
    const cloudPref = cloudPrefs?.[id];
    const prefMatch = previousMeds.find((m) => m.id === id);

    return {
      id,
      name: row.name,
      dose: row.dosage || '1 tablet',
      time,
      period: inferPeriodFromTime(time),
      mealTiming: normalizeMealTiming(row.meal_note),
      shape: cloudPref?.shape ?? prefMatch?.shape ?? 'tablet',
      enabled:
        typeof cloudPref?.enabled === 'boolean'
          ? cloudPref.enabled
          : (prefMatch?.enabled ?? true),
      repeatDays: cloudPref?.repeatDays?.length
        ? cloudPref.repeatDays
        : prefMatch?.repeatDays?.length
          ? prefMatch.repeatDays
          : [...ALL_DAYS],
      soundTone: cloudPref?.soundTone ?? prefMatch?.soundTone ?? 'lembut',
      reminderOffsetMinutes:
        cloudPref?.reminderOffsetMinutes ?? prefMatch?.reminderOffsetMinutes ?? 0,
      takenDates: takenByMedId.get(id) ?? {},
    };
  });

  const medById = new Map(medications.map((m) => [m.id, m]));
  const logActivities: ActivityLogEntry[] = sortedLogsAsc
    .slice(-60)
    .reverse()
    .map((log) => {
      const med = medById.get(String(log.medication_id));
      const isTaken = log.status === 'taken';
      return {
        id: `d1-medlog-${log.id}`,
        type: 'obat',
        title: isTaken
          ? `Minum ${med?.name || 'Obat'} (${med?.dose || ''})`.replace(' ()', '')
          : `Batal centang ${med?.name || 'Obat'}`,
        detail: isTaken
          ? `Jadwal ${med?.time || '-'} selesai diminum`
          : 'Status dikembalikan ke belum diminum',
        timestamp: log.taken_at,
        severity: isTaken ? 'ok' : 'info',
        meta: { medicationId: String(log.medication_id) },
      };
    });

  return { medications, logActivities };
}

export function mergeCloudActivities(
  healthActivities: ActivityLogEntry[],
  medLogActivities: ActivityLogEntry[],
): ActivityLogEntry[] {
  const combined = [...healthActivities, ...medLogActivities];
  if (combined.length === 0) return [];
  let merged: ActivityLogEntry[] = [];
  for (const item of combined) {
    merged = appendActivity(merged, item);
  }
  return merged;
}

export function loadOfflineQueue(): OfflineMutation[] {
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMutation[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: OfflineMutation[]): void {
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function enqueueOfflineMutation(
  mutation: Omit<OfflineMutation, 'id' | 'createdAt'>,
): OfflineMutation[] {
  // Coalesce repeated /api/settings writes so only the newest settings snapshot waits in queue
  const filtered =
    mutation.endpoint === '/api/settings'
      ? loadOfflineQueue().filter((item) => item.endpoint !== '/api/settings')
      : loadOfflineQueue();
  const next: OfflineMutation[] = [
    ...filtered,
    {
      ...mutation,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    },
  ];
  saveOfflineQueue(next);
  return next;
}

export async function executeMutationRequest(
  mutation: Pick<OfflineMutation, 'endpoint' | 'method' | 'body' | 'queryId'>,
): Promise<boolean> {
  const url =
    mutation.method === 'DELETE' && mutation.queryId
      ? `${mutation.endpoint}?id=${mutation.queryId}`
      : mutation.endpoint;

  try {
    const res = await fetch(url, {
      method: mutation.method,
      cache: 'no-store',
      headers: {
        ...(mutation.body ? { 'Content-Type': 'application/json' } : {}),
        Accept: 'application/json',
      },
      body: mutation.body ? JSON.stringify(mutation.body) : undefined,
    });
    if (!res.ok || !isJsonResponse(res)) return false;
    const json = (await res.json()) as { ok?: boolean };
    return json?.ok === true;
  } catch {
    return false;
  }
}

export async function flushOfflineQueue(
  queue: OfflineMutation[] = loadOfflineQueue(),
  executor: (m: OfflineMutation) => Promise<boolean> = executeMutationRequest,
): Promise<{ flushedCount: number; remaining: OfflineMutation[]; hadError: boolean }> {
  let flushedCount = 0;
  for (let i = 0; i < queue.length; i += 1) {
    const ok = await executor(queue[i]);
    if (!ok) {
      const remaining = queue.slice(i);
      return { flushedCount, remaining, hadError: true };
    }
    flushedCount += 1;
  }
  return { flushedCount, remaining: [], hadError: false };
}

export async function fetchCloudHealth(): Promise<D1HealthLogRow[] | null> {
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    const json = (await res.json()) as { ok?: boolean; data?: D1HealthLogRow[] };
    if (json?.ok !== true || !Array.isArray(json.data)) return null;
    return json.data;
  } catch {
    return null;
  }
}

export async function fetchCloudMedications(): Promise<{
  medications: D1MedicationRow[];
  logs: D1MedicationLogRow[];
} | null> {
  try {
    const res = await fetch('/api/medications', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    const json = (await res.json()) as {
      ok?: boolean;
      medications?: D1MedicationRow[];
      logs?: D1MedicationLogRow[];
    };
    if (json?.ok !== true || !Array.isArray(json.medications)) return null;
    return {
      medications: json.medications,
      logs: Array.isArray(json.logs) ? json.logs : [],
    };
  } catch {
    return null;
  }
}

export async function fetchCloudSettings(): Promise<{
  settings: CloudSettingsDocument | null;
} | null> {
  try {
    const res = await fetch('/api/settings', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    const json = (await res.json()) as { ok?: boolean; settings?: CloudSettingsDocument | null };
    if (json?.ok !== true) return null;
    return { settings: json.settings ?? null };
  } catch {
    return null;
  }
}

export async function postCloudSettings(doc: CloudSettingsDocument): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/settings',
    method: 'POST',
    body: doc as unknown as Record<string, unknown>,
  });
}

export async function postCloudHealth(payload: HealthApiPayload): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/health',
    method: 'POST',
    body: payload as unknown as Record<string, unknown>,
  });
}

export async function deleteCloudHealth(id: number): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/health',
    method: 'DELETE',
    queryId: id,
  });
}

export async function postCloudMedication(payload: Record<string, unknown>): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/medications',
    method: 'POST',
    body: payload,
  });
}

export async function putCloudMedication(payload: Record<string, unknown>): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/medications',
    method: 'PUT',
    body: payload,
  });
}

export async function deleteCloudMedication(id: number): Promise<boolean> {
  return executeMutationRequest({
    endpoint: '/api/medications',
    method: 'DELETE',
    queryId: id,
  });
}
