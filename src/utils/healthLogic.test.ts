import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_DAYS,
  buildWhatsAppUrl,
  calculateGlucoseStats,
  evaluateGlucose,
  formatRepeatDaysLabel,
  formatSosMessage,
  formatWhatsAppReportMessage,
  getFontScaleValue,
  getGreetingByHour,
  inferPeriodFromTime,
  isMedicationScheduledOnDay,
  normalizeIndonesianPhone,
  sortMedicationsByTime,
  validateGlucoseInput,
  validateMedicationInput,
} from './healthLogic';
import type { GlucoseRecord, Medication } from '../types/health';

test('getGreetingByHour returns warm Indonesian greeting by time of day', () => {
  assert.equal(getGreetingByHour(6).greeting, 'Selamat Pagi, Ibu!');
  assert.equal(getGreetingByHour(12).greeting, 'Selamat Siang, Ibu!');
  assert.equal(getGreetingByHour(16).greeting, 'Selamat Sore, Ibu!');
  assert.equal(getGreetingByHour(21).greeting, 'Selamat Malam, Ibu!');
  assert.equal(getGreetingByHour(8, 'Ibu Siti').greeting, 'Selamat Pagi, Ibu Siti!');
});

test('evaluateGlucose classifies hypoglycemia, normal, warning, and severe high correctly', () => {
  assert.equal(evaluateGlucose(58, 'puasa').level, 'bahaya_rendah');
  assert.equal(evaluateGlucose(105, 'puasa').level, 'normal');
  assert.match(evaluateGlucose(105, 'puasa').message, /Alhamdulillah/);
  assert.equal(evaluateGlucose(150, 'puasa').level, 'waspada');
  assert.equal(evaluateGlucose(210, 'puasa').level, 'bahaya_tinggi');

  assert.equal(evaluateGlucose(160, 'setelah_makan').level, 'normal');
  assert.equal(evaluateGlucose(210, 'setelah_makan').level, 'waspada');
  assert.equal(evaluateGlucose(260, 'setelah_makan').level, 'bahaya_tinggi');

  assert.equal(evaluateGlucose(180, 'sewaktu').level, 'normal');
  assert.equal(evaluateGlucose(220, 'sewaktu').level, 'waspada');
  assert.equal(evaluateGlucose(280, 'sewaktu').level, 'bahaya_tinggi');
});

test('validateGlucoseInput rejects empty, decimal, and out-of-range values', () => {
  assert.equal(validateGlucoseInput('').valid, false);
  assert.equal(validateGlucoseInput('120.5').valid, false);
  assert.equal(validateGlucoseInput('12').valid, false);
  assert.equal(validateGlucoseInput('700').valid, false);
  assert.deepEqual(validateGlucoseInput('118'), { valid: true, value: 118 });
});

test('validateMedicationInput checks name, dose, time format, and repeat days', () => {
  assert.equal(validateMedicationInput('', '1 tablet', '07:00').valid, false);
  assert.equal(validateMedicationInput('Metformin', '', '07:00').valid, false);
  assert.equal(validateMedicationInput('Metformin', '1 tablet', '7:0').valid, false);
  assert.equal(validateMedicationInput('Metformin', '1 tablet', '07:00', []).valid, false);
  assert.equal(validateMedicationInput('Metformin', '1 tablet', '07:00', [1, 3, 5]).valid, true);
});

test('formatRepeatDaysLabel and isMedicationScheduledOnDay handle daily and custom schedules', () => {
  assert.equal(formatRepeatDaysLabel(ALL_DAYS), 'Setiap hari');
  assert.equal(formatRepeatDaysLabel([1, 2, 3, 4, 5]), 'Senin – Jumat');
  assert.equal(formatRepeatDaysLabel([0, 6]), 'Akhir pekan');
  assert.equal(formatRepeatDaysLabel([1, 3, 5]), 'Sen, Rab, Jum');
  assert.equal(formatRepeatDaysLabel([]), 'Belum dipilih');

  const med: Medication = {
    id: 'm1',
    name: 'Vitamin D',
    dose: '1 kapsul',
    time: '12:30',
    period: 'siang',
    mealTiming: 'sesudah_makan',
    shape: 'kapsul',
    enabled: true,
    repeatDays: [1, 3, 5],
    soundTone: 'lembut',
    reminderOffsetMinutes: 0,
    takenDates: {},
  };
  assert.equal(isMedicationScheduledOnDay(med, new Date('2026-12-14T09:00:00')), true); // Senin
  assert.equal(isMedicationScheduledOnDay(med, new Date('2026-12-15T09:00:00')), false); // Selasa
});

test('inferPeriodFromTime maps hours to Indonesian meal periods', () => {
  assert.equal(inferPeriodFromTime('06:30'), 'pagi');
  assert.equal(inferPeriodFromTime('12:30'), 'siang');
  assert.equal(inferPeriodFromTime('16:00'), 'sore');
  assert.equal(inferPeriodFromTime('19:30'), 'malam');
});

test('getFontScaleValue returns progressive scale multipliers', () => {
  assert.equal(getFontScaleValue('normal'), 1.0);
  assert.ok(getFontScaleValue('besar') > getFontScaleValue('normal'));
  assert.ok(getFontScaleValue('sangat_besar') > getFontScaleValue('besar'));
  assert.ok(getFontScaleValue('ekstra_besar') > getFontScaleValue('sangat_besar'));
});

test('normalizeIndonesianPhone converts local 08 numbers to 62 format', () => {
  assert.equal(normalizeIndonesianPhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone(''), '');
});

test('calculateGlucoseStats and formatWhatsAppReportMessage summarize last 7 days accurately', () => {
  const now = new Date('2026-12-18T10:00:00Z');
  const records: GlucoseRecord[] = [
    { id: '1', value: 110, category: 'puasa', timestamp: '2026-12-18T07:00:00Z' },
    { id: '2', value: 150, category: 'puasa', timestamp: '2026-12-17T07:00:00Z' },
    { id: '3', value: 230, category: 'puasa', timestamp: '2026-12-15T07:00:00Z' },
    { id: '4', value: 120, category: 'puasa', timestamp: '2026-12-01T07:00:00Z' },
  ];
  const stats = calculateGlucoseStats(records.slice(0, 3));
  assert.equal(stats.count, 3);
  assert.equal(stats.average, 163);
  assert.equal(stats.min, 110);
  assert.equal(stats.max, 230);
  assert.equal(stats.normalCount, 1);
  assert.equal(stats.warningCount, 1);
  assert.equal(stats.dangerCount, 1);

  const msg = formatWhatsAppReportMessage(records, 'Ibu Siti', 7, now);
  assert.match(msg, /Ibu Siti/);
  assert.match(msg, /110 mg\/dL/);
  assert.match(msg, /Rata-rata: \*163 mg\/dL\*/);
  assert.doesNotMatch(msg, /120 mg\/dL/);

  const url = buildWhatsAppUrl('081234567890', msg);
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
});

test('formatSosMessage includes mother name, latest glucose, and address', () => {
  const msg = formatSosMessage(
    'Ibu Siti',
    'Rini',
    'Jl. Melati 14',
    { id: '1', value: 62, category: 'puasa', timestamp: '2026-12-18T07:00:00Z' },
  );
  assert.match(msg, /DARURAT/);
  assert.match(msg, /62 mg\/dL/);
  assert.match(msg, /Jl\. Melati 14/);
});

test('sortMedicationsByTime orders chronologically', () => {
  const meds: Medication[] = [
    { id: 'b', name: 'Malam', dose: '1', time: '19:00', period: 'malam', mealTiming: 'sesudah_makan', shape: 'tablet', enabled: true, repeatDays: ALL_DAYS, soundTone: 'lembut', reminderOffsetMinutes: 0, takenDates: {} },
    { id: 'a', name: 'Pagi', dose: '1', time: '07:00', period: 'pagi', mealTiming: 'sebelum_makan', shape: 'tablet', enabled: true, repeatDays: ALL_DAYS, soundTone: 'lembut', reminderOffsetMinutes: 0, takenDates: {} },
  ];
  assert.deepEqual(sortMedicationsByTime(meds).map((m) => m.id), ['a', 'b']);
});
