import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeActivities,
  appendActivity,
  createActivityEntry,
  filterActivities,
  formatDateGroupHeading,
  formatFullAnalysisWhatsApp,
  groupActivitiesByDate,
} from './activityLogic';
import { ALL_DAYS, getDateKey } from './healthLogic';
import type { ActivityLogEntry, GlucoseRecord, Medication } from '../types/health';

test('filterActivities filters by day window, type, and search query', () => {
  const now = new Date('2026-12-18T12:00:00Z');
  const list: ActivityLogEntry[] = [
    createActivityEntry({
      id: 'a1',
      type: 'gula',
      title: 'Cek gula 110 mg/dL',
      timestamp: '2026-12-18T07:00:00Z',
      severity: 'ok',
    }),
    createActivityEntry({
      id: 'a2',
      type: 'aktivitas',
      title: 'Jalan Pagi / Ringan',
      detail: '20 menit santai',
      timestamp: '2026-12-15T06:30:00Z',
      severity: 'ok',
    }),
    createActivityEntry({
      id: 'a3',
      type: 'aktivitas',
      title: 'Kontrol Dokter / Lab',
      timestamp: '2026-11-20T09:00:00Z',
      severity: 'info',
    }),
  ];

  assert.equal(filterActivities(list, { days: 7, type: 'all', now }).length, 2);
  assert.equal(filterActivities(list, { days: 30, type: 'aktivitas', now }).length, 2);
  assert.equal(filterActivities(list, { days: 'all', type: 'all', query: 'santai', now }).length, 1);
});

test('groupActivitiesByDate groups chronologically with Hari Ini and Kemarin headings', () => {
  const now = new Date('2026-12-18T12:00:00Z');
  const list: ActivityLogEntry[] = [
    createActivityEntry({
      id: '1',
      type: 'air',
      title: 'Minum air',
      timestamp: '2026-12-18T10:00:00Z',
      severity: 'ok',
    }),
    createActivityEntry({
      id: '2',
      type: 'obat',
      title: 'Minum Metformin',
      timestamp: '2026-12-17T07:00:00Z',
      severity: 'ok',
    }),
  ];

  const grouped = groupActivitiesByDate(list, now);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].heading, 'Hari Ini');
  assert.equal(grouped[1].heading, 'Kemarin');
  assert.equal(formatDateGroupHeading(getDateKey(now), now), 'Hari Ini');
});

test('appendActivity sorts newest first', () => {
  const older = createActivityEntry({
    id: 'old',
    type: 'air',
    title: 'Air 1',
    timestamp: '2026-12-18T08:00:00Z',
    severity: 'info',
  });
  const newer = createActivityEntry({
    id: 'new',
    type: 'air',
    title: 'Air 2',
    timestamp: '2026-12-18T10:00:00Z',
    severity: 'info',
  });

  const result = appendActivity([older], newer);
  assert.equal(result[0].id, 'new');
  assert.equal(result[1].id, 'old');
});

test('analyzeActivities computes glucose stats, medication adherence, water avg, symptoms, and insights', () => {
  const now = new Date('2026-12-18T10:00:00');
  const todayKey = getDateKey(now);
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const yKey = getDateKey(y);

  const records: GlucoseRecord[] = [
    { id: 'r1', value: 112, category: 'puasa', timestamp: now.toISOString() },
    { id: 'r2', value: 118, category: 'puasa', timestamp: y.toISOString() },
  ];
  const meds: Medication[] = [
    {
      id: 'm1',
      name: 'Metformin',
      dose: '1 tablet',
      time: '07:00',
      period: 'pagi',
      mealTiming: 'sesudah_makan',
      shape: 'tablet',
      enabled: true,
      repeatDays: ALL_DAYS,
      soundTone: 'lembut',
      reminderOffsetMinutes: 0,
      takenDates: { [todayKey]: true, [yKey]: true },
    },
  ];
  const activities: ActivityLogEntry[] = [
    createActivityEntry({
      id: 'a1',
      type: 'air',
      title: 'Minum air (8/8 gelas)',
      timestamp: now.toISOString(),
      severity: 'ok',
      meta: { waterGlasses: 8 },
    }),
    createActivityEntry({
      id: 'a2',
      type: 'air',
      title: 'Minum air (6/8 gelas)',
      timestamp: y.toISOString(),
      severity: 'ok',
      meta: { waterGlasses: 6 },
    }),
    createActivityEntry({
      id: 'a3',
      type: 'gejala',
      title: 'Merasa Sehat',
      timestamp: now.toISOString(),
      severity: 'ok',
      meta: { symptom: 'sehat' },
    }),
    createActivityEntry({
      id: 'a4',
      type: 'aktivitas',
      title: 'Jalan Pagi / Ringan',
      timestamp: now.toISOString(),
      severity: 'ok',
    }),
  ];

  const analysis = analyzeActivities(activities, records, meds, 7, now);
  assert.equal(analysis.glucoseStats.average, 115);
  assert.equal(analysis.glucoseStats.normalCount, 2);
  assert.equal(analysis.medicationTakenCount, 2);
  assert.equal(analysis.medicationExpectedCount, 7);
  assert.equal(analysis.medicationAdherencePct, 29);
  assert.equal(analysis.avgWaterPerDay, 7);
  assert.equal(analysis.symptomCounts.sehat, 1);
  assert.equal(analysis.manualActivityCount, 1);
  assert.ok(analysis.insights.length >= 3);

  const waMsg = formatFullAnalysisWhatsApp(analysis, 'Ibu Siti', activities);
  assert.match(waMsg, /Ibu Siti/);
  assert.match(waMsg, /115 mg\/dL/);
  assert.match(waMsg, /29%/);
  assert.match(waMsg, /7 gelas\/hari/);
});
