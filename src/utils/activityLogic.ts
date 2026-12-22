import {
  ActivityAnalysis,
  ActivityInsight,
  ActivityLogEntry,
  ActivityType,
  DailyActivitySummary,
  GlucoseRecord,
  Medication,
  PersistedHealthState,
  SymptomType,
} from '../types/health';
import {
  calculateGlucoseStats,
  CATEGORY_LABELS,
  evaluateGlucose,
  formatDayTimeId,
  getDateKey,
  getRecentRecords,
  isMedicationScheduledOnDay,
  loadPersistedState,
  SYMPTOM_META,
} from './healthLogic';

export const MAX_ACTIVITY_ENTRIES = 500;

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  gula: 'Gula Darah',
  obat: 'Obat',
  air: 'Air Putih',
  gejala: 'Gejala',
  aktivitas: 'Aktivitas',
  sos: 'SOS Darurat',
};

export const MANUAL_ACTIVITY_PRESETS: Array<{
  id: string;
  label: string;
  defaultDetail: string;
  emoji: string;
}> = [
  { id: 'jalan', label: 'Jalan Pagi / Ringan', defaultDetail: '15–30 menit santai', emoji: '🚶‍♀️' },
  { id: 'makan', label: 'Makan Teratur', defaultDetail: 'Porsi seimbang rendah gula', emoji: '🍽️' },
  { id: 'camilan', label: 'Camilan / Minum Manis', defaultDetail: 'Dicatat untuk pantau gula', emoji: '🍵' },
  { id: 'istirahat', label: 'Istirahat / Tidur', defaultDetail: 'Tidur cukup & rileks', emoji: '🛏️' },
  { id: 'senam', label: 'Senam / Peregangan', defaultDetail: 'Gerak ringan di rumah', emoji: '🧘‍♀️' },
  { id: 'kontrol', label: 'Kontrol Dokter / Lab', defaultDetail: 'Cek kesehatan rutin', emoji: '🩺' },
];

export function formatTimeOnlyId(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateGroupHeading(dateKey: string, now: Date = new Date()): string {
  const todayKey = getDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday);

  if (dateKey === todayKey) return 'Hari Ini';
  if (dateKey === yesterdayKey) return 'Kemarin';

  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  }).format(date);
}

export function createActivityEntry(
  input: Omit<ActivityLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
): ActivityLogEntry {
  return {
    id: input.id ?? `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: input.timestamp ?? new Date().toISOString(),
    type: input.type,
    title: input.title,
    detail: input.detail,
    severity: input.severity,
    meta: input.meta,
  };
}

export function appendActivity(
  existing: ActivityLogEntry[],
  entry: ActivityLogEntry,
): ActivityLogEntry[] {
  return [entry, ...existing]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, MAX_ACTIVITY_ENTRIES);
}

export function filterActivities(
  activities: ActivityLogEntry[],
  options: {
    days: 7 | 30 | 'all';
    type: ActivityType | 'all';
    query?: string;
    now?: Date;
  },
): ActivityLogEntry[] {
  const now = options.now ?? new Date();
  const cutoffMs =
    options.days === 'all' ? 0 : now.getTime() - options.days * 24 * 60 * 60 * 1000;
  const q = (options.query ?? '').trim().toLowerCase();

  return [...activities]
    .filter((entry) => {
      if (options.days !== 'all' && new Date(entry.timestamp).getTime() < cutoffMs) {
        return false;
      }
      if (options.type !== 'all' && entry.type !== options.type) {
        return false;
      }
      if (q) {
        const hay = `${entry.title} ${entry.detail ?? ''} ${ACTIVITY_TYPE_LABELS[entry.type]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function groupActivitiesByDate(
  activities: ActivityLogEntry[],
  now: Date = new Date(),
): Array<{ dateKey: string; heading: string; items: ActivityLogEntry[] }> {
  const map = new Map<string, ActivityLogEntry[]>();
  const sorted = [...activities].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  for (const item of sorted) {
    const key = getDateKey(new Date(item.timestamp));
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dateKey, items]) => ({
      dateKey,
      heading: formatDateGroupHeading(dateKey, now),
      items,
    }));
}

export function analyzeActivities(
  activities: ActivityLogEntry[],
  records: GlucoseRecord[],
  medications: Medication[],
  days: number = 7,
  now: Date = new Date(),
): ActivityAnalysis {
  const cutoffMs = now.getTime() - days * 24 * 60 * 60 * 1000;
  const recentActivities = activities.filter(
    (a) => new Date(a.timestamp).getTime() >= cutoffMs,
  );
  const recentRecords = getRecentRecords(records, days, now);
  const glucoseStats = calculateGlucoseStats(recentRecords);

  // Build daily buckets from oldest -> newest for chart/trend display
  const bucketMap = new Map<string, DailyActivitySummary>();
  const dateKeys: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    dateKeys.push(key);
    const label = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
    }).format(d);
    bucketMap.set(key, {
      dateKey: key,
      label,
      glucoseAvg: null,
      glucoseCount: 0,
      medicationTakenCount: 0,
      waterCount: 0,
      symptomCount: 0,
      manualActivityCount: 0,
      totalEvents: 0,
    });
  }

  // Fill glucose averages per day
  const glucoseSums = new Map<string, { sum: number; count: number }>();
  for (const rec of recentRecords) {
    const key = getDateKey(new Date(rec.timestamp));
    const bucket = bucketMap.get(key);
    if (bucket) {
      const prev = glucoseSums.get(key) ?? { sum: 0, count: 0 };
      prev.sum += rec.value;
      prev.count += 1;
      glucoseSums.set(key, prev);
      bucket.glucoseCount = prev.count;
      bucket.glucoseAvg = Math.round(prev.sum / prev.count);
    }
  }

  const symptomCounts: Record<SymptomType, number> = {
    sehat: 0,
    pusing: 0,
    lemas: 0,
    gemetar: 0,
  };

  let waterLogsTotal = 0;
  let manualActivityCount = 0;
  let sosCount = 0;
  const activeDayKeys = new Set<string>();
  const waterPerDayMax = new Map<string, number>();

  for (const act of recentActivities) {
    const key = getDateKey(new Date(act.timestamp));
    activeDayKeys.add(key);
    const bucket = bucketMap.get(key);
    if (bucket) bucket.totalEvents += 1;

    if (act.type === 'air') {
      waterLogsTotal += 1;
      const glasses = act.meta?.waterGlasses;
      if (typeof glasses === 'number') {
        const prevMax = waterPerDayMax.get(key) ?? 0;
        if (glasses > prevMax) waterPerDayMax.set(key, glasses);
      } else {
        waterPerDayMax.set(key, (waterPerDayMax.get(key) ?? 0) + 1);
      }
      if (bucket) {
        bucket.waterCount = waterPerDayMax.get(key) ?? bucket.waterCount + 1;
      }
    } else if (act.type === 'gejala') {
      if (act.meta?.symptom) {
        symptomCounts[act.meta.symptom] = (symptomCounts[act.meta.symptom] ?? 0) + 1;
      }
      if (bucket) bucket.symptomCount += 1;
    } else if (act.type === 'aktivitas') {
      manualActivityCount += 1;
      if (bucket) bucket.manualActivityCount += 1;
    } else if (act.type === 'sos') {
      sosCount += 1;
    }
  }

  // Medication adherence across scheduled days within the window
  let medicationExpectedCount = 0;
  let medicationTakenCount = 0;
  for (let i = 0; i < days; i += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = getDateKey(d);
    const bucket = bucketMap.get(key);
    for (const med of medications) {
      if (!isMedicationScheduledOnDay(med, d)) continue;
      medicationExpectedCount += 1;
      if (med.takenDates[key]) {
        medicationTakenCount += 1;
        if (bucket) bucket.medicationTakenCount += 1;
      }
    }
  }

  const medicationAdherencePct =
    medicationExpectedCount > 0
      ? Math.round((medicationTakenCount / medicationExpectedCount) * 100)
      : 0;

  const waterDayValues = Array.from(waterPerDayMax.values());
  const avgWaterPerDay =
    waterDayValues.length > 0
      ? Math.round((waterDayValues.reduce((a, b) => a + b, 0) / waterDayValues.length) * 10) / 10
      : 0;

  const dailySummaries = dateKeys.map((key) => bucketMap.get(key)!);

  const insights = buildInsights({
    days,
    glucoseStats,
    medicationTakenCount,
    medicationExpectedCount,
    medicationAdherencePct,
    avgWaterPerDay,
    symptomCounts,
    manualActivityCount,
    sosCount,
  });

  return {
    days,
    totalEvents: recentActivities.length,
    activeDays: activeDayKeys.size,
    glucoseStats,
    medicationTakenCount,
    medicationExpectedCount,
    medicationAdherencePct,
    avgWaterPerDay,
    totalWaterLogs: waterLogsTotal,
    symptomCounts,
    manualActivityCount,
    sosCount,
    dailySummaries,
    insights,
  };
}

function buildInsights(params: {
  days: number;
  glucoseStats: ReturnType<typeof calculateGlucoseStats>;
  medicationTakenCount: number;
  medicationExpectedCount: number;
  medicationAdherencePct: number;
  avgWaterPerDay: number;
  symptomCounts: Record<SymptomType, number>;
  manualActivityCount: number;
  sosCount: number;
}): ActivityInsight[] {
  const insights: ActivityInsight[] = [];
  const {
    days,
    glucoseStats,
    medicationTakenCount,
    medicationExpectedCount,
    medicationAdherencePct,
    avgWaterPerDay,
    symptomCounts,
    manualActivityCount,
    sosCount,
  } = params;

  if (glucoseStats.count > 0) {
    const normalPct = Math.round((glucoseStats.normalCount / glucoseStats.count) * 100);
    if (glucoseStats.dangerCount > 0) {
      insights.push({
        id: 'ins-glucose-danger',
        title: `Perhatian gula darah (${glucoseStats.dangerCount}x di luar batas aman)`,
        message: `Dalam ${days} hari terakhir, ada ${glucoseStats.dangerCount} catatan di kategori Bahaya (rentang ${glucoseStats.min}–${glucoseStats.max} mg/dL). Pertimbangkan konsultasi dengan dokter.`,
        severity: 'urgent',
      });
    } else if (normalPct >= 75) {
      insights.push({
        id: 'ins-glucose-good',
        title: `Gula darah sangat terkendali (${normalPct}% normal)`,
        message: `Alhamdulillah, ${glucoseStats.normalCount} dari ${glucoseStats.count} pemeriksaan dalam ${days} hari berada di rentang normal dengan rata-rata ${glucoseStats.average} mg/dL.`,
        severity: 'ok',
      });
    } else {
      insights.push({
        id: 'ins-glucose-warn',
        title: `Gula darah perlu dipantau (${glucoseStats.warningCount}x waspada)`,
        message: `Rata-rata ${glucoseStats.average} mg/dL dari ${glucoseStats.count} kali cek. Kurangi makanan/minuman manis dan rutin jalan ringan ya Bu.`,
        severity: 'warn',
      });
    }
  } else {
    insights.push({
      id: 'ins-glucose-empty',
      title: 'Belum ada data cek gula darah',
      message: `Mulai catat hasil gula darah agar analisis ${days} hari lebih akurat untuk dokter.`,
      severity: 'info',
    });
  }

  if (medicationExpectedCount > 0) {
    if (medicationAdherencePct >= 80) {
      insights.push({
        id: 'ins-med-good',
        title: `Kepatuhan minum obat bagus (${medicationAdherencePct}%)`,
        message: `Ibu sudah menandai ${medicationTakenCount} dari ${medicationExpectedCount} jadwal obat dalam ${days} hari terakhir.`,
        severity: 'ok',
      });
    } else {
      insights.push({
        id: 'ins-med-warn',
        title: `Kepatuhan minum obat ${medicationAdherencePct}%`,
        message: `Baru ${medicationTakenCount} dari ${medicationExpectedCount} jadwal tercatat diminum. Pastikan alarm per obat sudah aktif agar tidak terlewat.`,
        severity: 'warn',
      });
    }
  }

  const warningSymptoms = symptomCounts.pusing + symptomCounts.lemas + symptomCounts.gemetar;
  if (warningSymptoms > 0 || sosCount > 0) {
    insights.push({
      id: 'ins-symptom-warn',
      title: `Ada ${warningSymptoms} catatan keluhan tubuh${sosCount > 0 ? ` · ${sosCount}x SOS` : ''}`,
      message: `Rincian: Pusing ${symptomCounts.pusing}x, Lemas ${symptomCounts.lemas}x, Gemetar ${symptomCounts.gemetar}x. Cek apakah bertepatan dengan gula terlalu rendah/tinggi.`,
      severity: symptomCounts.gemetar > 0 || sosCount > 0 ? 'urgent' : 'warn',
    });
  } else if (symptomCounts.sehat > 0) {
    insights.push({
      id: 'ins-symptom-ok',
      title: 'Kondisi tubuh cenderung nyaman',
      message: `Tercatat ${symptomCounts.sehat}x merasa Sehat tanpa keluhan pusing, lemas, atau gemetar.`,
      severity: 'ok',
    });
  }

  if (avgWaterPerDay > 0) {
    insights.push({
      id: 'ins-water',
      title: `Rata-rata air putih ${avgWaterPerDay} gelas / hari`,
      message:
        avgWaterPerDay >= 7
          ? `Bagus sekali Bu! Hidrasi terjaga dengan baik${manualActivityCount > 0 ? ` disertai ${manualActivityCount} aktivitas harian tercatat.` : '.'}`
          : `Usahakan menambah sedikit lagi menuju 8 gelas sehari${manualActivityCount > 0 ? `. Sudah ada ${manualActivityCount} aktivitas tercatat.` : '.'}`,
      severity: avgWaterPerDay >= 7 ? 'ok' : 'info',
    });
  } else if (manualActivityCount > 0) {
    insights.push({
      id: 'ins-activity',
      title: `${manualActivityCount} aktivitas harian tercatat`,
      message: 'Terus catat jadwal makan, jalan pagi, atau istirahat agar pola gula darah mudah dianalisis.',
      severity: 'info',
    });
  }

  return insights;
}

export function formatFullAnalysisWhatsApp(
  analysis: ActivityAnalysis,
  motherName: string,
  recentActivities: ActivityLogEntry[],
): string {
  const lines: string[] = [
    `Assalamu'alaikum, berikut ringkasan *Analisis Aktivitas & Kesehatan ${motherName}* (${analysis.days} hari terakhir) dari Sahabat Sehat Ibu:`,
    '',
    `• Gula darah: rata-rata *${analysis.glucoseStats.average || 0} mg/dL* (${analysis.glucoseStats.count}x cek · Normal ${analysis.glucoseStats.normalCount}x · Waspada ${analysis.glucoseStats.warningCount}x · Bahaya ${analysis.glucoseStats.dangerCount}x)`,
    `• Kepatuhan obat: *${analysis.medicationAdherencePct}%* (${analysis.medicationTakenCount}/${analysis.medicationExpectedCount} jadwal)`,
    `• Rata-rata air putih: *${analysis.avgWaterPerDay} gelas/hari*`,
    `• Gejala: Sehat ${analysis.symptomCounts.sehat}x, Pusing ${analysis.symptomCounts.pusing}x, Lemas ${analysis.symptomCounts.lemas}x, Gemetar ${analysis.symptomCounts.gemetar}x`,
    `• Aktivitas harian tercatat: ${analysis.manualActivityCount}x`,
  ];

  if (analysis.insights.length > 0) {
    lines.push('', '*Kesimpulan Singkat:*');
    for (const ins of analysis.insights.slice(0, 3)) {
      lines.push(`- ${ins.title}`);
    }
  }

  if (recentActivities.length > 0) {
    lines.push('', '*Catatan Terbaru:*');
    for (const act of recentActivities.slice(0, 5)) {
      lines.push(`- ${formatDayTimeId(act.timestamp)}: ${act.title}`);
    }
  }

  lines.push('', 'Terima kasih.');
  return lines.join('\n');
}

export function buildSeedActivities(
  records: GlucoseRecord[],
  medications: Medication[],
  now: Date = new Date(),
): ActivityLogEntry[] {
  const entries: ActivityLogEntry[] = [];
  const makeDaysAgo = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  // Mirror glucose records into the activity history
  for (const rec of records) {
    const ev = evaluateGlucose(rec.value, rec.category);
    entries.push(
      createActivityEntry({
        id: `act-${rec.id}`,
        type: 'gula',
        title: `Cek gula darah ${rec.value} mg/dL (${CATEGORY_LABELS[rec.category]})`,
        detail: rec.note ? `${ev.shortLabel} · ${rec.note}` : ev.shortLabel,
        timestamp: rec.timestamp,
        severity:
          ev.level === 'normal' ? 'ok' : ev.level === 'waspada' ? 'warn' : 'urgent',
        meta: {
          glucoseValue: rec.value,
          glucoseLevel: ev.level,
          categoryLabel: CATEGORY_LABELS[rec.category],
        },
      }),
    );
  }

  // Add realistic prior-day medication, hydration, symptom, and manual activity logs
  const pastMeds = medications.slice(0, 2);
  for (let d = 1; d <= 5; d += 1) {
    for (const med of pastMeds) {
      if (d === 3 && med.id === 'med-2') continue;
      const [h, m] = med.time.split(':').map(Number);
      entries.push(
        createActivityEntry({
          id: `act-seed-med-${d}-${med.id}`,
          type: 'obat',
          title: `Minum ${med.name} (${med.dose})`,
          detail: 'Jadwal harian tercentang',
          timestamp: makeDaysAgo(d, h || 7, (m || 0) + 12),
          severity: 'ok',
          meta: { medicationId: med.id },
        }),
      );
    }

    const dailyWater = d % 2 === 0 ? 7 : 6;
    entries.push(
      createActivityEntry({
        id: `act-seed-water-${d}`,
        type: 'air',
        title: `Minum air putih (${dailyWater}/8 gelas)`,
        detail: 'Total harian tercatat',
        timestamp: makeDaysAgo(d, 18, 20),
        severity: 'ok',
        meta: { waterGlasses: dailyWater },
      }),
    );
  }

  // Seed today's hydration & symptom & manual activities
  entries.push(
    createActivityEntry({
      id: 'act-seed-water-today',
      type: 'air',
      title: 'Minum air putih (3/8 gelas)',
      detail: 'Tetap lanjutkan sampai 8 gelas ya Bu',
      timestamp: makeDaysAgo(0, Math.max(8, now.getHours() - 1), 15),
      severity: 'info',
      meta: { waterGlasses: 3 },
    }),
    createActivityEntry({
      id: 'act-seed-sym-0',
      type: 'gejala',
      title: `Merasa ${SYMPTOM_META.sehat.label}`,
      detail: SYMPTOM_META.sehat.advice,
      timestamp: makeDaysAgo(0, 7, 30),
      severity: 'ok',
      meta: { symptom: 'sehat' },
    }),
    createActivityEntry({
      id: 'act-seed-sym-3',
      type: 'gejala',
      title: `Merasa ${SYMPTOM_META.lemas.label}`,
      detail: 'Setelah makan mangga dan gula sempat naik ke 194 mg/dL',
      timestamp: makeDaysAgo(3, 20, 15),
      severity: 'warn',
      meta: { symptom: 'lemas' },
    }),
    createActivityEntry({
      id: 'act-seed-act-0',
      type: 'aktivitas',
      title: 'Jalan Pagi / Ringan',
      detail: '20 menit santai di sekitar rumah',
      timestamp: makeDaysAgo(1, 6, 40),
      severity: 'ok',
    }),
    createActivityEntry({
      id: 'act-seed-act-2',
      type: 'aktivitas',
      title: 'Makan Teratur',
      detail: 'Nasi merah sedikit + sayur bening + tahu kukus',
      timestamp: makeDaysAgo(2, 12, 15),
      severity: 'ok',
    }),
    createActivityEntry({
      id: 'act-seed-act-3',
      type: 'aktivitas',
      title: 'Camilan / Minum Manis',
      detail: 'Buah mangga 1 porsi sore hari',
      timestamp: makeDaysAgo(3, 17, 10),
      severity: 'warn',
    }),
  );

  return entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export function loadHydratedState(now: Date = new Date()): PersistedHealthState {
  const base = loadPersistedState();
  if (base.activities && base.activities.length > 0) {
    return base;
  }

  // First boot or upgrade from older saved state: populate realistic history
  const seededActivities = buildSeedActivities(base.records, base.medications, now);
  const updatedMeds = base.medications.map((med, idx) => {
    const nextTaken = { ...med.takenDates };
    if (idx < 2) {
      for (let d = 1; d <= 5; d += 1) {
        if (d === 3 && med.id === 'med-2') continue;
        const dt = new Date(now);
        dt.setDate(dt.getDate() - d);
        if (isMedicationScheduledOnDay(med, dt)) {
          nextTaken[getDateKey(dt)] = true;
        }
      }
    }
    return { ...med, takenDates: nextTaken };
  });

  return {
    ...base,
    medications: updatedMeds,
    activities: seededActivities,
  };
}
