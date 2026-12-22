import {
  FontScaleLevel,
  GlucoseCategory,
  GlucoseEvaluation,
  GlucoseRecord,
  GlucoseStats,
  Medication,
  MedicationMealTiming,
  MedicationPeriod,
  MedicationSoundTone,
  PersistedHealthState,
  SymptomType,
} from '../types/health';

export const STORAGE_KEY = 'sahabat_gula_ibu_state_v1';

export const FONT_SCALE_OPTIONS: Array<{
  level: FontScaleLevel;
  label: string;
  shortLabel: string;
  scale: number;
  description: string;
}> = [
  { level: 'normal', label: 'Normal', shortLabel: 'Normal', scale: 1.0, description: 'Ukuran standar yang rapi dan jelas' },
  { level: 'besar', label: 'Besar', shortLabel: 'Besar', scale: 1.12, description: 'Lebih nyaman dibaca tanpa kacamata' },
  { level: 'sangat_besar', label: 'Sangat Besar', shortLabel: 'Sangat Besar', scale: 1.24, description: 'Disarankan untuk mata cepat lelah' },
  { level: 'ekstra_besar', label: 'Ekstra Besar', shortLabel: 'Ekstra Besar', scale: 1.36, description: 'Ukuran maksimal kontras tinggi' },
];

export const CATEGORY_LABELS: Record<GlucoseCategory, string> = {
  puasa: 'Puasa',
  setelah_makan: '2 Jam Setelah Makan',
  sewaktu: 'Sewaktu',
};

export const PERIOD_LABELS: Record<MedicationPeriod, string> = {
  pagi: 'Pagi',
  siang: 'Siang',
  sore: 'Sore',
  malam: 'Malam',
};

export const MEAL_TIMING_LABELS: Record<MedicationMealTiming, string> = {
  sebelum_makan: 'Sebelum makan',
  sesudah_makan: 'Sesudah makan',
  saat_makan: 'Saat makan',
};

export const SOUND_TONE_LABELS: Record<MedicationSoundTone, string> = {
  lembut: 'Nada Lembut',
  lonceng: 'Lonceng Hangat',
  getar_saja: 'Getar Saja',
};

export const DAY_SHORT_LABELS: Array<{ day: number; label: string; fullLabel: string }> = [
  { day: 1, label: 'Sen', fullLabel: 'Senin' },
  { day: 2, label: 'Sel', fullLabel: 'Selasa' },
  { day: 3, label: 'Rab', fullLabel: 'Rabu' },
  { day: 4, label: 'Kam', fullLabel: 'Kamis' },
  { day: 5, label: 'Jum', fullLabel: 'Jumat' },
  { day: 6, label: 'Sab', fullLabel: 'Sabtu' },
  { day: 0, label: 'Min', fullLabel: 'Minggu' },
];

export const ALL_DAYS: number[] = [0, 1, 2, 3, 4, 5, 6];

export const OFFSET_MINUTES_OPTIONS: Array<{ value: 0 | 5 | 10 | 15; label: string }> = [
  { value: 0, label: 'Tepat waktu' },
  { value: 5, label: '5 menit sebelum' },
  { value: 10, label: '10 menit sebelum' },
  { value: 15, label: '15 menit sebelum' },
];

export function formatRepeatDaysLabel(days: number[]): string {
  const unique = Array.from(new Set(days)).filter((d) => d >= 0 && d <= 6);
  if (unique.length === 0) return 'Belum dipilih';
  if (unique.length === 7) return 'Setiap hari';
  const isWeekdays =
    unique.length === 5 && [1, 2, 3, 4, 5].every((d) => unique.includes(d));
  if (isWeekdays) return 'Senin – Jumat';
  const isWeekend =
    unique.length === 2 && unique.includes(0) && unique.includes(6);
  if (isWeekend) return 'Akhir pekan';
  return DAY_SHORT_LABELS.filter((item) => unique.includes(item.day))
    .map((item) => item.label)
    .join(', ');
}

export function isMedicationScheduledOnDay(med: Medication, date: Date = new Date()): boolean {
  const days = med.repeatDays?.length ? med.repeatDays : ALL_DAYS;
  return days.includes(date.getDay());
}

export function inferPeriodFromTime(time: string): MedicationPeriod {
  const [hourStr] = time.split(':');
  const hour = Number(hourStr);
  if (!Number.isFinite(hour)) return 'pagi';
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18) return 'sore';
  return 'malam';
}

export const SYMPTOM_META: Record<
  SymptomType,
  { label: string; emoji: string; advice: string; severity: 'ok' | 'warn' | 'urgent' }
> = {
  sehat: {
    label: 'Sehat',
    emoji: '😊',
    advice: 'Alhamdulillah, pertahankan minum air putih dan makan teratur ya Bu.',
    severity: 'ok',
  },
  pusing: {
    label: 'Pusing',
    emoji: '😵‍💫',
    advice: 'Duduk atau berbaring dulu ya Bu. Jika tidak membaik, segera cek gula darah.',
    severity: 'warn',
  },
  lemas: {
    label: 'Lemas',
    emoji: '😴',
    advice: 'Istirahat sejenak, minum air putih hangat, dan hubungi keluarga bila berlanjut.',
    severity: 'warn',
  },
  gemetar: {
    label: 'Gemetar',
    emoji: '😰',
    advice: 'Waspada gula darah rendah! Segera cek gula darah atau tekan tombol SOS di atas.',
    severity: 'urgent',
  },
};

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getGreetingByHour(hour: number, name: string = 'Ibu'): {
  greeting: string;
  subtitle: string;
} {
  if (hour >= 4 && hour < 11) {
    return {
      greeting: `Selamat Pagi, ${name}!`,
      subtitle: 'Semoga hari Ibu penuh berkah dan sehat selalu.',
    };
  }
  if (hour >= 11 && hour < 15) {
    return {
      greeting: `Selamat Siang, ${name}!`,
      subtitle: 'Jangan lupa istirahat sejenak dan minum air putih ya Bu.',
    };
  }
  if (hour >= 15 && hour < 18) {
    return {
      greeting: `Selamat Sore, ${name}!`,
      subtitle: 'Mari cek jadwal obat sore dan kondisi badan Ibu.',
    };
  }
  return {
    greeting: `Selamat Malam, ${name}!`,
    subtitle: 'Pastikan obat malam sudah diminum sebelum tidur ya Bu.',
  };
}

export function getFontScaleValue(level: FontScaleLevel): number {
  return FONT_SCALE_OPTIONS.find((item) => item.level === level)?.scale ?? 1.0;
}

export function evaluateGlucose(value: number, category: GlucoseCategory): GlucoseEvaluation {
  // Severe hypoglycemia (all categories)
  if (value < 70) {
    return {
      level: 'bahaya_rendah',
      label: 'Bahaya — Terlalu Rendah',
      shortLabel: 'Terlalu Rendah',
      message: 'Gula darah Ibu terlalu rendah! Segera makan/minum manis sedikit (seperti teh manis hangat) dan hubungi anak ya Bu.',
      actionHint: 'Tekan tombol SOS bila merasa pusing, lemas berat, atau gemetar.',
      bgClass: 'bg-red-50',
      textClass: 'text-red-800',
      borderClass: 'border-red-200',
      accentHex: '#B91C1C',
    };
  }

  // Category-specific normal and warning thresholds (PERKENI / general elderly guidance)
  const normalMax = category === 'puasa' ? 125 : category === 'setelah_makan' ? 179 : 199;
  const warningMax = category === 'puasa' ? 180 : category === 'setelah_makan' ? 239 : 249;

  if (value <= normalMax) {
    return {
      level: 'normal',
      label: 'Normal — Sangat Bagus',
      shortLabel: 'Normal',
      message: 'Alhamdulillah gula darah Ibu bagus hari ini! Tetap jaga pola makan dan minum air putih ya Bu.',
      actionHint: 'Lanjutkan minum obat sesuai jadwal dokter.',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-900',
      borderClass: 'border-emerald-200',
      accentHex: '#0F766E',
    };
  }

  if (value <= warningMax) {
    return {
      level: 'waspada',
      label: 'Waspada — Sedikit Tinggi',
      shortLabel: 'Waspada',
      message: 'Sedikit tinggi, jangan lupa minum air putih dan istirahat ya Bu. Hindari camilan manis dulu hari ini.',
      actionHint: 'Cek ulang beberapa jam lagi atau kabari anak bila berlanjut.',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-900',
      borderClass: 'border-amber-200',
      accentHex: '#B45309',
    };
  }

  return {
    level: 'bahaya_tinggi',
    label: 'Bahaya — Terlalu Tinggi',
    shortLabel: 'Terlalu Tinggi',
    message: 'Gula darah Ibu tinggi. Mohon segera perbanyak minum air putih, istirahat tenang, dan hubungi anak atau dokter ya Bu.',
    actionHint: 'Gunakan tombol Kirim Laporan WhatsApp atau SOS untuk berkonsultasi.',
    bgClass: 'bg-red-50',
    textClass: 'text-red-900',
    borderClass: 'border-red-200',
    accentHex: '#B91C1C',
  };
}

export function validateGlucoseInput(raw: string): { valid: boolean; value?: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Masukkan angka hasil cek gula darah terlebih dahulu ya Bu.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return { valid: false, error: 'Gunakan angka bulat saja (contoh: 118).' };
  }
  if (num < 20 || num > 600) {
    return { valid: false, error: 'Angka gula darah harus antara 20 sampai 600 mg/dL.' };
  }
  return { valid: true, value: num };
}

export function validateMedicationInput(
  name: string,
  dose: string,
  time: string,
  repeatDays: number[] = ALL_DAYS,
): { valid: boolean; error?: string } {
  if (!name.trim()) {
    return { valid: false, error: 'Nama obat wajib diisi.' };
  }
  if (!dose.trim()) {
    return { valid: false, error: 'Dosis obat wajib diisi (contoh: 1 tablet).' };
  }
  if (!/^\d{2}:\d{2}$/.test(time.trim())) {
    return { valid: false, error: 'Jam minum tidak valid (contoh: 07:00).' };
  }
  if (repeatDays.length === 0) {
    return { valid: false, error: 'Pilih minimal 1 hari pengingat.' };
  }
  return { valid: true };
}

export function sortMedicationsByTime(meds: Medication[]): Medication[] {
  return [...meds].sort((a, b) => a.time.localeCompare(b.time));
}

export function normalizeIndonesianPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  return `62${digits}`;
}

export function formatShortDateId(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDayTimeId(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function calculateGlucoseStats(records: GlucoseRecord[]): GlucoseStats {
  if (records.length === 0) {
    return { count: 0, average: 0, min: 0, max: 0, normalCount: 0, warningCount: 0, dangerCount: 0 };
  }
  let sum = 0;
  let min = records[0].value;
  let max = records[0].value;
  let normalCount = 0;
  let warningCount = 0;
  let dangerCount = 0;

  for (const rec of records) {
    sum += rec.value;
    if (rec.value < min) min = rec.value;
    if (rec.value > max) max = rec.value;
    const ev = evaluateGlucose(rec.value, rec.category);
    if (ev.level === 'normal') normalCount += 1;
    else if (ev.level === 'waspada') warningCount += 1;
    else dangerCount += 1;
  }

  return {
    count: records.length,
    average: Math.round(sum / records.length),
    min,
    max,
    normalCount,
    warningCount,
    dangerCount,
  };
}

export function getRecentRecords(records: GlucoseRecord[], days: number = 7, now: Date = new Date()): GlucoseRecord[] {
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  return [...records]
    .filter((r) => new Date(r.timestamp).getTime() >= cutoff)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function formatWhatsAppReportMessage(
  records: GlucoseRecord[],
  motherName: string,
  days: number = 7,
  now: Date = new Date(),
): string {
  const recent = getRecentRecords(records, days, now);
  const stats = calculateGlucoseStats(recent);
  const header = `Assalamu'alaikum, berikut laporan gula darah *${motherName}* (${days} hari terakhir) dari aplikasi Sahabat Sehat Ibu:`;

  if (recent.length === 0) {
    return `${header}\n\nBelum ada catatan gula darah dalam ${days} hari terakhir.`;
  }

  const lines = recent.slice(0, 12).map((r) => {
    const ev = evaluateGlucose(r.value, r.category);
    const dateStr = formatDayTimeId(r.timestamp);
    return `- ${dateStr} | *${r.value} mg/dL* (${CATEGORY_LABELS[r.category]}) — ${ev.shortLabel}`;
  });

  const summary = [
    '',
    `Ringkasan ${recent.length} kali cek:`,
    `• Rata-rata: *${stats.average} mg/dL*`,
    `• Terendah: ${stats.min} mg/dL | Tertinggi: ${stats.max} mg/dL`,
    `• Normal: ${stats.normalCount}x | Waspada: ${stats.warningCount}x | Bahaya: ${stats.dangerCount}x`,
  ].join('\n');

  return `${header}\n\n${lines.join('\n')}${summary}\n\nTerima kasih.`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeIndonesianPhone(phone);
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function formatSosMessage(
  motherName: string,
  childName: string,
  homeAddress: string,
  latestRecord?: GlucoseRecord,
): string {
  const latestText = latestRecord
    ? `Hasil gula darah terakhir: ${latestRecord.value} mg/dL (${CATEGORY_LABELS[latestRecord.category]}).`
    : 'Belum ada hasil gula darah terbaru hari ini.';
  const addressText = homeAddress.trim() ? `Lokasi rumah: ${homeAddress.trim()}.` : '';
  return `DARURAT! Tolong ${childName || 'keluarga'}, *${motherName}* merasa kurang enak badan (pusing/gemetar/lemas). ${latestText} ${addressText} Mohon segera hubungi Ibu.`;
}

export function createSeedState(now: Date = new Date()): PersistedHealthState {
  const todayKey = getDateKey(now);
  const makeDaysAgo = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  return {
    records: [
      { id: 'rec-1', value: 112, category: 'puasa', timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), note: 'Bangun tidur terasa segar' },
      { id: 'rec-2', value: 162, category: 'setelah_makan', timestamp: makeDaysAgo(1, 13, 30), note: 'Setelah makan siang sayur bening' },
      { id: 'rec-3', value: 118, category: 'puasa', timestamp: makeDaysAgo(2, 6, 50) },
      { id: 'rec-4', value: 194, category: 'setelah_makan', timestamp: makeDaysAgo(3, 19, 45), note: 'Makan buah mangga agak banyak' },
      { id: 'rec-5', value: 109, category: 'puasa', timestamp: makeDaysAgo(4, 7, 5) },
      { id: 'rec-6', value: 145, category: 'sewaktu', timestamp: makeDaysAgo(5, 16, 10) },
      { id: 'rec-7', value: 121, category: 'puasa', timestamp: makeDaysAgo(6, 7, 0) },
    ],
    medications: [
      {
        id: 'med-1',
        name: 'Metformin 500 mg',
        dose: '1 tablet',
        time: '07:00',
        period: 'pagi',
        mealTiming: 'sesudah_makan',
        shape: 'tablet',
        enabled: true,
        repeatDays: [...ALL_DAYS],
        soundTone: 'lembut',
        reminderOffsetMinutes: 0,
        takenDates: {},
      },
      {
        id: 'med-2',
        name: 'Vitamin D3 1000 IU',
        dose: '1 kapsul',
        time: '12:30',
        period: 'siang',
        mealTiming: 'sesudah_makan',
        shape: 'kapsul',
        enabled: true,
        repeatDays: [1, 3, 5],
        soundTone: 'lonceng',
        reminderOffsetMinutes: 5,
        takenDates: {},
      },
      {
        id: 'med-3',
        name: 'Metformin 500 mg',
        dose: '1 tablet',
        time: '19:00',
        period: 'malam',
        mealTiming: 'sesudah_makan',
        shape: 'tablet',
        enabled: true,
        repeatDays: [...ALL_DAYS],
        soundTone: 'lembut',
        reminderOffsetMinutes: 0,
        takenDates: {},
      },
    ],
    symptoms: [
      { id: 'sym-1', symptom: 'sehat', timestamp: makeDaysAgo(0, 7, 30) },
    ],
    activities: [],
    water: {
      dateKey: todayKey,
      glassesTaken: 3,
      dailyGoal: 8,
      intervalHours: 2,
      lastDrinkAt: makeDaysAgo(0, Math.max(8, now.getHours() - 1), 15),
    },
    settings: {
      fontScale: 'besar',
      alarmSoundEnabled: true,
      waterReminderEnabled: true,
      contact: {
        motherName: 'Ibu Siti',
        childName: 'Rini (Anak)',
        childPhone: '081234567890',
        doctorName: 'dr. Hendra Wijaya',
        doctorPhone: '081298765432',
        homeAddress: 'Jl. Melati No. 14, Bandung',
      },
    },
  };
}

export function loadPersistedState(): PersistedHealthState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as PersistedHealthState;
    const todayKey = getDateKey();
    if (!parsed.records || !parsed.medications || !parsed.settings) {
      return createSeedState();
    }
    // Safely fill per-medication reminder fields for older saved data
    parsed.medications = parsed.medications.map((m) => ({
      ...m,
      enabled: m.enabled ?? true,
      repeatDays: Array.isArray(m.repeatDays) && m.repeatDays.length > 0 ? m.repeatDays : [...ALL_DAYS],
      soundTone: m.soundTone ?? 'lembut',
      reminderOffsetMinutes: m.reminderOffsetMinutes ?? 0,
      takenDates: m.takenDates ?? {},
    }));
    // Ensure activities array exists for older saved states
    parsed.activities = Array.isArray(parsed.activities) ? parsed.activities : [];
    // Reset water counter cleanly when a new calendar day starts
    if (!parsed.water || parsed.water.dateKey !== todayKey) {
      parsed.water = {
        dateKey: todayKey,
        glassesTaken: 0,
        dailyGoal: parsed.water?.dailyGoal ?? 8,
        intervalHours: parsed.water?.intervalHours ?? 2,
      };
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function savePersistedState(state: PersistedHealthState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
