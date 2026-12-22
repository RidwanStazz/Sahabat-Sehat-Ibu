import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildActivityPayload,
  buildAddMedicationPayload,
  buildGlucosePayload,
  buildMedicationTakenPayload,
  buildSosPayload,
  buildSymptomPayload,
  buildWaterPayload,
  mapHealthLogsToState,
  mapMedicationsToState,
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

  const medPayload = buildAddMedicationPayload({
    name: 'Amlodipine 5 mg',
    dose: '1 tablet',
    time: '08:00',
    period: 'pagi',
    mealTiming: 'sesudah_makan',
    shape: 'tablet',
    enabled: true,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    soundTone: 'lembut',
    reminderOffsetMinutes: 0,
  });
  assert.deepEqual(medPayload, {
    name: 'Amlodipine 5 mg',
    dosage: '1 tablet',
    schedule_time: '08:00',
    meal_note: 'Sesudah makan',
  });
});

test('parseD1NumericId and buildMedicationTakenPayload reject non-numeric seed IDs', () => {
  assert.equal(parseD1NumericId('12'), 12);
  assert.equal(parseD1NumericId('med-pagi-1'), null);
  assert.equal(buildMedicationTakenPayload('med-pagi-1', true), null);
  assert.deepEqual(buildMedicationTakenPayload('7', true), {
    action: 'log_taken',
    medication_id: 7,
    status: 'taken',
  });
  assert.deepEqual(buildMedicationTakenPayload('7', false), {
    action: 'log_taken',
    medication_id: 7,
    status: 'untaken',
  });
});

test('mapHealthLogsToState maps glucose, water, symptoms, activity, and sos rows cleanly', () => {
  const now = new Date('2026-12-22T09:00:00.000Z');
  const fallback = createSeedState();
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
    fallback,
    now,
  );

  assert.equal(mapped.records.length, 1);
  assert.equal(mapped.records[0].value, 108);
  assert.equal(mapped.records[0].category, 'puasa');
  assert.equal(mapped.water.glassesTaken, 6);
  assert.equal(mapped.water.dateKey, getDateKey(now));
  assert.equal(mapped.symptoms[0].symptom, 'sehat');
  assert.equal(mapped.activities.length, 4);
  assert.equal(mapped.activities[0].title, 'Senam ringan');
  assert.equal(mapped.activities[0].detail, '20 menit');
});

test('mapMedicationsToState maps D1 medications and applies taken logs chronologically', () => {
  const fallback = createSeedState().medications;
  const dateIso1 = '2026-12-22T07:05:00.000Z';
  const dateIso2 = '2026-12-22T07:10:00.000Z';
  const dateKey = getDateKey(new Date(dateIso2));

  const res = mapMedicationsToState(
    [
      {
        id: 1,
        name: 'Metformin 500 mg',
        dosage: '1 tablet',
        schedule_time: '07:00',
        meal_note: 'Sesudah makan',
        active: 1,
      },
      {
        id: 2,
        name: 'Amlodipine 5 mg',
        dosage: '1 tablet',
        schedule_time: '20:00',
        meal_note: 'Sebelum makan',
        active: 1,
      },
    ],
    [
      { id: 10, medication_id: 1, taken_at: dateIso1, status: 'taken' },
      { id: 11, medication_id: 2, taken_at: dateIso1, status: 'taken' },
      { id: 12, medication_id: 2, taken_at: dateIso2, status: 'untaken' },
    ],
    fallback,
  );

  assert.equal(res.medications.length, 2);
  assert.equal(res.medications[0].id, '1');
  assert.equal(res.medications[0].takenDates[dateKey], true);
  assert.equal(res.medications[1].mealTiming, 'sebelum_makan');
  assert.equal(res.medications[1].takenDates[dateKey], false);
  assert.equal(res.logActivities.length, 3);
});
