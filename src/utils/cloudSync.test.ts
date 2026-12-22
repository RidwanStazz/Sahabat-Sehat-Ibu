import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildActivityPayload,
  buildAddMedicationPayload,
  buildGlucosePayload,
  buildMedicationTakenPayload,
  buildSosPayload,
  buildSymptomPayload,
  buildUpdateMedicationPayload,
  buildWaterPayload,
  extractD1HealthLogId,
  flushOfflineQueue,
  mapHealthLogsToState,
  mapMedicationsToState,
  mergeCloudActivities,
  OfflineMutation,
  parseD1NumericId,
} from './cloudSync.ts';
import { createSeedState, getDateKey } from './healthLogic.ts';

test('payload builders match Cloudflare D1 /api/health and /api/medications contracts', () => {
  const g = buildGlucosePayload(118, 'puasa', 'Pagi ini');
  assert.equal(g.category, 'gula_puasa');
  assert.equal(g.value_primary, 118);
  assert.equal(g.unit, 'mg/dL');
  assert.equal(g.note, 'Pagi ini');

  const w = buildWaterPayload(5, 8);
  assert.equal(w.category, 'water');
  assert.equal(w.value_primary, 5);
  assert.equal(w.value_secondary, 8);

  const s = buildSymptomPayload('pusing');
  assert.equal(s.category, 'symptom');
  assert.equal(s.symptom, 'pusing');
  assert.ok(s.value_primary > 0);

  const a = buildActivityPayload('Jalan pagi', '15 menit', 'ok');
  assert.equal(a.category, 'activity');
  assert.equal(a.note, 'Jalan pagi | 15 menit');
  assert.equal(a.symptom, 'ok');

  const sos = buildSosPayload();
  assert.equal(sos.category, 'sos');
  assert.equal(sos.symptom, 'urgent');

  const medInput = {
    name: 'Amlodipine 5 mg',
    dose: '1 tablet',
    time: '08:00',
    period: 'pagi' as const,
    mealTiming: 'sesudah_makan' as const,
    shape: 'tablet' as const,
    enabled: true,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    soundTone: 'lembut' as const,
    reminderOffsetMinutes: 0 as const,
  };
  assert.deepEqual(buildAddMedicationPayload(medInput), {
    name: 'Amlodipine 5 mg',
    dosage: '1 tablet',
    schedule_time: '08:00',
    meal_note: 'Sesudah makan',
  });
  assert.deepEqual(buildUpdateMedicationPayload('5', medInput), {
    id: 5,
    name: 'Amlodipine 5 mg',
    dosage: '1 tablet',
    schedule_time: '08:00',
    meal_note: 'Sesudah makan',
    active: 1,
  });
  assert.equal(buildUpdateMedicationPayload('med-local-1', medInput), null);
});

test('ID helpers handle D1 IDs strictly and reject local seed IDs', () => {
  assert.equal(parseD1NumericId('12'), 12);
  assert.equal(parseD1NumericId('med-pagi-1'), null);
  assert.equal(extractD1HealthLogId('d1-rec-42'), 42);
  assert.equal(extractD1HealthLogId('d1-health-9'), 9);
  assert.equal(extractD1HealthLogId('d1-sym-3'), 3);
  assert.equal(extractD1HealthLogId('rec-1700000'), null);
  assert.equal(buildMedicationTakenPayload('med-pagi-1', true), null);
  assert.deepEqual(buildMedicationTakenPayload('7', true), {
    action: 'log_taken',
    medication_id: 7,
    status: 'taken',
  });
});

test('empty D1 responses stay genuinely empty without injecting localStorage seed data', () => {
  const now = new Date('2026-12-22T09:00:00.000Z');
  const mappedHealth = mapHealthLogsToState([], { dailyGoal: 8, intervalHours: 2 }, now);
  assert.deepEqual(mappedHealth.records, []);
  assert.deepEqual(mappedHealth.symptoms, []);
  assert.deepEqual(mappedHealth.activities, []);
  assert.equal(mappedHealth.water.glassesTaken, 0);

  const seedMeds = createSeedState().medications;
  const mappedMeds = mapMedicationsToState([], [], seedMeds);
  assert.deepEqual(mappedMeds.medications, []);
  assert.deepEqual(mappedMeds.logActivities, []);
  assert.deepEqual(mergeCloudActivities(mappedHealth.activities, mappedMeds.logActivities), []);
});

test('mapHealthLogsToState and mapMedicationsToState map D1 rows authoritatively', () => {
  const now = new Date('2026-12-22T09:00:00.000Z');
  const mapped = mapHealthLogsToState(
    [
      {
        id: 1,
        category: 'gula_puasa',
        value_primary: 108,
        unit: 'mg/dL',
        note: 'Sebelum sarapan',
        recorded_at: '2026-12-22T07:00:00.000Z',
      },
      {
        id: 2,
        category: 'water',
        value_primary: 6,
        value_secondary: 8,
        unit: 'gelas',
        note: 'Minum air putih (6/8 gelas)',
        recorded_at: '2026-12-22T08:00:00.000Z',
      },
      {
        id: 3,
        category: 'symptom',
        value_primary: 1,
        unit: 'status',
        note: 'Sehat',
        symptom: 'sehat',
        recorded_at: '2026-12-22T08:30:00.000Z',
      },
      {
        id: 4,
        category: 'activity',
        value_primary: 1,
        unit: 'kegiatan',
        note: 'Senam ringan | 20 menit',
        symptom: 'ok',
        recorded_at: '2026-12-22T08:45:00.000Z',
      },
    ],
    { dailyGoal: 8, intervalHours: 2 },
    now,
  );

  assert.equal(mapped.records.length, 1);
  assert.equal(mapped.records[0].id, 'd1-rec-1');
  assert.equal(mapped.water.glassesTaken, 6);
  assert.equal(mapped.water.dateKey, getDateKey(now));
  assert.equal(mapped.symptoms[0].symptom, 'sehat');
  assert.equal(mapped.activities.length, 4);

  const dateIso = '2026-12-22T07:05:00.000Z';
  const todayKey = getDateKey(new Date(dateIso));
  // Stale takenDates on previousMeds must NOT override D1 logs
  const prevMed = { ...createSeedState().medications[0], id: '1', takenDates: { [todayKey]: true } };
  const medRes = mapMedicationsToState(
    [
      {
        id: 1,
        name: 'Metformin 500 mg',
        dosage: '1 tablet',
        schedule_time: '07:00',
        meal_note: 'Sesudah makan',
        active: 1,
      },
    ],
    [],
    [prevMed],
  );
  assert.equal(medRes.medications.length, 1);
  assert.deepEqual(medRes.medications[0].takenDates, {});
});

test('flushOfflineQueue replays FIFO and stops cleanly on first failure', async () => {
  const queue: OfflineMutation[] = [
    { id: 'q1', endpoint: '/api/health', method: 'POST', body: { category: 'water' }, createdAt: '2026-12-22T01:00:00Z' },
    { id: 'q2', endpoint: '/api/medications', method: 'POST', body: { name: 'Obat B' }, createdAt: '2026-12-22T01:01:00Z' },
    { id: 'q3', endpoint: '/api/health', method: 'DELETE', queryId: 9, createdAt: '2026-12-22T01:02:00Z' },
  ];

  const executed: string[] = [];
  const res = await flushOfflineQueue(queue, async (m) => {
    executed.push(m.id);
    return m.id !== 'q2';
  });

  assert.deepEqual(executed, ['q1', 'q2']);
  assert.equal(res.flushedCount, 1);
  assert.equal(res.hadError, true);
  assert.deepEqual(
    res.remaining.map((r) => r.id),
    ['q2', 'q3'],
  );
});
