import { FormEvent, useEffect, useState } from 'react';
import { Bell, BellOff, Volume2, X } from 'lucide-react';
import {
  Medication,
  MedicationMealTiming,
  MedicationPeriod,
  MedicationShape,
  MedicationSoundTone,
} from '../types/health';
import {
  ALL_DAYS,
  DAY_SHORT_LABELS,
  inferPeriodFromTime,
  MEAL_TIMING_LABELS,
  OFFSET_MINUTES_OPTIONS,
  PERIOD_LABELS,
  SOUND_TONE_LABELS,
  validateMedicationInput,
} from '../utils/healthLogic';
import { playGentleReminderChime } from '../utils/sound';

interface MedicationFormModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  initialMedication?: Medication | null;
  onClose: () => void;
  onSave: (data: Omit<Medication, 'id' | 'takenDates'>, existingId?: string) => void;
}

const SHAPE_LABELS: Record<MedicationShape, string> = {
  tablet: 'Tablet',
  kapsul: 'Kapsul',
  sirup: 'Sirup',
  suntik: 'Insulin / Suntik',
};

export function MedicationFormModal({
  open,
  mode,
  initialMedication,
  onClose,
  onSave,
}: MedicationFormModalProps) {
  const [name, setName] = useState('');
  const [dose, setDose] = useState('1 tablet');
  const [time, setTime] = useState('07:00');
  const [period, setPeriod] = useState<MedicationPeriod>('pagi');
  const [mealTiming, setMealTiming] = useState<MedicationMealTiming>('sesudah_makan');
  const [shape, setShape] = useState<MedicationShape>('tablet');
  const [enabled, setEnabled] = useState(true);
  const [repeatDays, setRepeatDays] = useState<number[]>([...ALL_DAYS]);
  const [soundTone, setSoundTone] = useState<MedicationSoundTone>('lembut');
  const [reminderOffsetMinutes, setReminderOffsetMinutes] = useState<0 | 5 | 10 | 15>(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === 'edit' && initialMedication) {
      setName(initialMedication.name);
      setDose(initialMedication.dose);
      setTime(initialMedication.time);
      setPeriod(initialMedication.period);
      setMealTiming(initialMedication.mealTiming);
      setShape(initialMedication.shape);
      setEnabled(initialMedication.enabled);
      setRepeatDays(
        initialMedication.repeatDays?.length ? [...initialMedication.repeatDays] : [...ALL_DAYS],
      );
      setSoundTone(initialMedication.soundTone ?? 'lembut');
      setReminderOffsetMinutes(initialMedication.reminderOffsetMinutes ?? 0);
    } else {
      setName('');
      setDose('1 tablet');
      setTime('07:00');
      setPeriod('pagi');
      setMealTiming('sesudah_makan');
      setShape('tablet');
      setEnabled(true);
      setRepeatDays([...ALL_DAYS]);
      setSoundTone('lembut');
      setReminderOffsetMinutes(0);
    }
  }, [open, mode, initialMedication]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleDay = (day: number) => {
    setError(null);
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleTimeChange = (newTime: string) => {
    setTime(newTime);
    if (/^\d{2}:\d{2}$/.test(newTime)) {
      setPeriod(inferPeriodFromTime(newTime));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateMedicationInput(name, dose, time, repeatDays);
    if (!check.valid) {
      setError(check.error ?? 'Mohon lengkapi data obat dan hari pengingat.');
      return;
    }

    onSave(
      {
        name: name.trim(),
        dose: dose.trim(),
        time: time.trim(),
        period,
        mealTiming,
        shape,
        enabled,
        repeatDays: [...repeatDays].sort((a, b) => a - b),
        soundTone,
        reminderOffsetMinutes,
      },
      mode === 'edit' && initialMedication ? initialMedication.id : undefined,
    );
    onClose();
  };

  const isEveryDay = repeatDays.length === 7;
  const isWeekdays =
    repeatDays.length === 5 && [1, 2, 3, 4, 5].every((d) => repeatDays.includes(d));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="med-form-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <h2 id="med-form-modal-title" className="text-xl font-extrabold text-slate-900">
            {mode === 'edit' ? 'Edit Jadwal & Pengingat Obat' : 'Tambah Obat Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir obat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <form id="medication-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Drug Identity */}
          <div className="space-y-4">
            <div>
              <label htmlFor="modal-med-name" className="block text-sm font-bold text-slate-800">
                Nama Obat
              </label>
              <input
                id="modal-med-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setError(null);
                  setName(e.target.value);
                }}
                placeholder="Contoh: Glimepiride 2 mg"
                className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-med-dose" className="block text-sm font-bold text-slate-800">
                  Dosis
                </label>
                <input
                  id="modal-med-dose"
                  type="text"
                  value={dose}
                  onChange={(e) => setDose(e.target.value)}
                  placeholder="1 tablet"
                  className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="modal-med-meal" className="block text-sm font-bold text-slate-800">
                  Keterangan Makan
                </label>
                <select
                  id="modal-med-meal"
                  value={mealTiming}
                  onChange={(e) => setMealTiming(e.target.value as MedicationMealTiming)}
                  className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900"
                >
                  {(Object.keys(MEAL_TIMING_LABELS) as MedicationMealTiming[]).map((m) => (
                    <option key={m} value={m}>
                      {MEAL_TIMING_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800">Bentuk Obat</span>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(Object.keys(SHAPE_LABELS) as MedicationShape[]).map((sh) => {
                  const active = shape === sh;
                  return (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => setShape(sh)}
                      aria-pressed={active}
                      className={`min-h-[48px] rounded-xl px-2.5 py-2 text-sm font-bold transition-colors ${
                        active
                          ? 'bg-teal-700 text-white'
                          : 'bg-[#F7F9FC] text-slate-800 hover:bg-slate-200/70'
                      }`}
                    >
                      {sh === 'suntik' ? 'Suntik' : SHAPE_LABELS[sh]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Per-Medication Reminder Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F7F9FC] p-4">
              <div className="flex items-center gap-3 min-w-0">
                {enabled ? (
                  <Bell className="h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
                ) : (
                  <BellOff className="h-6 w-6 shrink-0 text-slate-500" aria-hidden="true" />
                )}
                <div>
                  <p className="text-base font-extrabold text-slate-900">Pengingat Obat Ini</p>
                  <p className="text-xs text-slate-600">
                    {enabled ? 'Alarm akan berbunyi sesuai jadwal di bawah' : 'Alarm untuk obat ini sedang dimatikan'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEnabled((prev) => !prev)}
                aria-pressed={enabled}
                className={`min-h-[46px] shrink-0 rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap ${
                  enabled ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {enabled ? 'Aktif' : 'Mati'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-med-time" className="block text-sm font-bold text-slate-800">
                  Jam Pengingat
                </label>
                <input
                  id="modal-med-time"
                  type="time"
                  value={time}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 font-mono text-lg font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="modal-med-period" className="block text-sm font-bold text-slate-800">
                  Waktu Minum
                </label>
                <select
                  id="modal-med-period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as MedicationPeriod)}
                  className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900"
                >
                  {(Object.keys(PERIOD_LABELS) as MedicationPeriod[]).map((p) => (
                    <option key={p} value={p}>
                      {PERIOD_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Repeat Days */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">Ulangi pada Hari</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setRepeatDays([...ALL_DAYS]);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      isEveryDay
                        ? 'bg-teal-100 text-teal-900'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Setiap Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setRepeatDays([1, 2, 3, 4, 5]);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                      isWeekdays
                        ? 'bg-teal-100 text-teal-900'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Sen–Jum
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-7 gap-1.5">
                {DAY_SHORT_LABELS.map((item) => {
                  const selected = repeatDays.includes(item.day);
                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => toggleDay(item.day)}
                      aria-label={item.fullLabel}
                      aria-pressed={selected}
                      className={`flex min-h-[48px] items-center justify-center rounded-xl text-xs font-extrabold transition-colors ${
                        selected
                          ? 'bg-teal-700 text-white'
                          : 'bg-[#F7F9FC] text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sound & Pre-alarm offset */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="modal-med-sound" className="block text-sm font-bold text-slate-800">
                  Nada Pengingat
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <select
                    id="modal-med-sound"
                    value={soundTone}
                    onChange={(e) => setSoundTone(e.target.value as MedicationSoundTone)}
                    className="min-h-[54px] flex-1 rounded-2xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
                  >
                    {(Object.keys(SOUND_TONE_LABELS) as MedicationSoundTone[]).map((tone) => (
                      <option key={tone} value={tone}>
                        {SOUND_TONE_LABELS[tone]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => playGentleReminderChime(soundTone)}
                    aria-label="Tes bunyi pengingat obat ini"
                    className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="modal-med-offset" className="block text-sm font-bold text-slate-800">
                  Waktu Ingatkan
                </label>
                <select
                  id="modal-med-offset"
                  value={reminderOffsetMinutes}
                  onChange={(e) =>
                    setReminderOffsetMinutes(Number(e.target.value) as 0 | 5 | 10 | 15)
                  }
                  className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
                >
                  {OFFSET_MINUTES_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </p>
          )}
        </form>

        {/* Pinned Actions */}
        <div className="flex items-center gap-3 border-t border-slate-200 bg-[#F7F9FC] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[54px] flex-1 items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-base font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            form="medication-form"
            className="flex min-h-[54px] flex-[1.5] items-center justify-center rounded-2xl bg-teal-700 px-5 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
          >
            {mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Obat'}
          </button>
        </div>
      </div>
    </div>
  );
}
