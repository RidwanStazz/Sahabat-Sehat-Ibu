export type AppTab = 'beranda' | 'obat' | 'gula' | 'pengaturan';

export type UserRole = 'ibu' | 'monitoring';

export type GlucoseCategory = 'puasa' | 'setelah_makan' | 'sewaktu';

export type GlucoseStatusLevel = 'normal' | 'waspada' | 'bahaya_tinggi' | 'bahaya_rendah';

export type MedicationPeriod = 'pagi' | 'siang' | 'sore' | 'malam';

export type MedicationMealTiming = 'sebelum_makan' | 'sesudah_makan' | 'saat_makan';

export type MedicationShape = 'tablet' | 'kapsul' | 'sirup' | 'suntik';

export type MedicationSoundTone = 'lembut' | 'lonceng' | 'getar_saja';

export type SymptomType = 'sehat' | 'pusing' | 'lemas' | 'gemetar';

export type FontScaleLevel = 'normal' | 'besar' | 'sangat_besar' | 'ekstra_besar';

export type AppThemeId = 'zamrud' | 'biru_langit' | 'lavender' | 'terakota' | 'zaitun' | 'malam';

export interface GlucoseRecord {
  id: string;
  value: number; // mg/dL
  category: GlucoseCategory;
  timestamp: string; // ISO string
  note?: string;
}

export interface Medication {
  id: string;
  name: string;
  dose: string;
  time: string; // HH:mm
  period: MedicationPeriod;
  mealTiming: MedicationMealTiming;
  shape: MedicationShape;
  enabled: boolean; // Per-medication alarm toggle
  repeatDays: number[]; // 0 = Minggu ... 6 = Sabtu
  soundTone: MedicationSoundTone;
  reminderOffsetMinutes: 0 | 5 | 10 | 15; // 0 = tepat waktu
  takenDates: Record<string, boolean>; // YYYY-MM-DD -> true
}

export interface SymptomLog {
  id: string;
  symptom: SymptomType;
  timestamp: string; // ISO string
}

export interface WaterState {
  dateKey: string; // YYYY-MM-DD
  glassesTaken: number;
  dailyGoal: number;
  intervalHours: 2 | 3;
  lastDrinkAt?: string; // ISO string
}

export interface EmergencyContact {
  motherName: string;
  childName: string;
  childPhone: string; // e.g., 081234567890
  doctorName: string;
  doctorPhone: string;
  homeAddress: string;
}

export interface AppSettings {
  fontScale: FontScaleLevel;
  theme?: AppThemeId;
  alarmSoundEnabled: boolean;
  waterReminderEnabled: boolean;
  motherPhotoDataUrl?: string;
  contact: EmergencyContact;
}

export interface GlucoseEvaluation {
  level: GlucoseStatusLevel;
  label: string;
  shortLabel: string;
  message: string;
  actionHint: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentHex: string;
}

export interface GlucoseStats {
  count: number;
  average: number;
  min: number;
  max: number;
  normalCount: number;
  warningCount: number;
  dangerCount: number;
}

export type ActivityType = 'gula' | 'obat' | 'air' | 'gejala' | 'aktivitas' | 'sos';

export type ActivitySeverity = 'info' | 'ok' | 'warn' | 'urgent';

export interface ActivityLogEntry {
  id: string;
  type: ActivityType;
  title: string;
  detail?: string;
  timestamp: string; // ISO string
  severity: ActivitySeverity;
  meta?: {
    glucoseValue?: number;
    glucoseLevel?: GlucoseStatusLevel;
    medicationId?: string;
    waterGlasses?: number;
    symptom?: SymptomType;
    categoryLabel?: string;
  };
}

export interface DailyActivitySummary {
  dateKey: string;
  label: string;
  glucoseAvg: number | null;
  glucoseCount: number;
  medicationTakenCount: number;
  waterCount: number;
  symptomCount: number;
  manualActivityCount: number;
  totalEvents: number;
}

export interface ActivityInsight {
  id: string;
  title: string;
  message: string;
  severity: ActivitySeverity;
}

export interface ActivityAnalysis {
  days: number;
  totalEvents: number;
  activeDays: number;
  glucoseStats: GlucoseStats;
  medicationTakenCount: number;
  medicationExpectedCount: number;
  medicationAdherencePct: number;
  avgWaterPerDay: number;
  totalWaterLogs: number;
  symptomCounts: Record<SymptomType, number>;
  manualActivityCount: number;
  sosCount: number;
  dailySummaries: DailyActivitySummary[];
  insights: ActivityInsight[];
}

export interface PersistedHealthState {
  records: GlucoseRecord[];
  medications: Medication[];
  symptoms: SymptomLog[];
  activities: ActivityLogEntry[];
  water: WaterState;
  settings: AppSettings;
}
