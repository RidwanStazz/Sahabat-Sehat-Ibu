import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Delete,
  Info,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import {
  ActivityLogEntry,
  EmergencyContact,
  GlucoseCategory,
  GlucoseEvaluation,
  GlucoseRecord,
  Medication,
} from '../types/health';
import {
  buildWhatsAppUrl,
  calculateGlucoseStats,
  CATEGORY_LABELS,
  evaluateGlucose,
  formatDayTimeId,
  formatWhatsAppReportMessage,
  getRecentRecords,
  validateGlucoseInput,
} from '../utils/healthLogic';
import { GlucoseChart } from './GlucoseChart';
import { ActivityHistoryView } from './ActivityHistoryView';

interface GlucoseViewProps {
  records: GlucoseRecord[];
  medications: Medication[];
  activities: ActivityLogEntry[];
  contact: EmergencyContact;
  subTab: 'cek' | 'riwayat';
  onChangeSubTab: (tab: 'cek' | 'riwayat') => void;
  onAddRecord: (value: number, category: GlucoseCategory, note?: string) => void;
  onDeleteRecord: (id: string) => void;
  onOpenLogActivity: () => void;
  onDeleteActivity: (id: string) => void;
  readOnly?: boolean;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function GlucoseView({
  records,
  medications,
  activities,
  contact,
  subTab,
  onChangeSubTab,
  onAddRecord,
  onDeleteRecord,
  onOpenLogActivity,
  onDeleteActivity,
  readOnly = false,
}: GlucoseViewProps) {
  const [rawValue, setRawValue] = useState('');
  const [category, setCategory] = useState<GlucoseCategory>('puasa');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ value: number; eval: GlucoseEvaluation } | null>(null);

  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
  const recent7Days = getRecentRecords(sortedRecords, 7);
  const stats = calculateGlucoseStats(recent7Days);

  const reportMsg = formatWhatsAppReportMessage(sortedRecords, contact.motherName || 'Ibu', 7);
  const waReportUrl = buildWhatsAppUrl(contact.childPhone, reportMsg);

  const handleDigit = (digit: string) => {
    setError(null);
    if (rawValue.length >= 3) return;
    setRawValue((prev) => `${prev}${digit}`);
  };

  const handleBackspace = () => {
    setError(null);
    setRawValue((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setRawValue('');
  };

  const handleSubmit = () => {
    const check = validateGlucoseInput(rawValue);
    if (!check.valid || check.value === undefined) {
      setError(check.error ?? 'Angka tidak valid.');
      return;
    }
    setError(null);
    const ev = evaluateGlucose(check.value, category);
    onAddRecord(check.value, category, note.trim() || undefined);
    setFeedback({ value: check.value, eval: ev });
    setRawValue('');
    setNote('');
  };

  const FeedbackIcon =
    feedback?.eval.level === 'normal'
      ? CheckCircle2
      : feedback?.eval.level === 'waspada'
        ? Info
        : AlertTriangle;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {subTab === 'riwayat'
              ? 'Riwayat & Analisis Aktivitas'
              : readOnly
                ? 'Pantau Gula Darah Ibu'
                : 'Cek & Riwayat Gula Darah'}
          </h1>
          <p className="mt-1 text-base text-slate-600">
            {subTab === 'riwayat'
              ? 'Pantau tren gula darah, kepatuhan obat, air putih, gejala, dan aktivitas harian Ibu.'
              : readOnly
                ? 'Grafik tren dan daftar riwayat hasil cek gula darah Ibu (hanya lihat).'
                : 'Ketik angka hasil alat cek menggunakan tombol besar di bawah.'}
          </p>
        </div>

        {subTab === 'cek' && (
          <a
            href={waReportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[56px] w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 sm:px-5 py-3 text-center text-sm sm:text-base font-extrabold text-white shadow-sm hover:bg-[#166534] transition-colors"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Kirim Laporan ke Anak / Dokter</span>
          </a>
        )}
      </div>

      {/* Sub-view switcher (keeps main navigation strictly at 4 tabs) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:inline-grid sm:w-auto sm:gap-2">
        <button
          type="button"
          onClick={() => onChangeSubTab('cek')}
          aria-pressed={subTab === 'cek'}
          className={`min-h-[48px] rounded-xl px-2 py-2 sm:px-5 text-center text-xs sm:text-sm font-extrabold leading-tight transition-colors ${
            subTab === 'cek'
              ? 'bg-teal-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {readOnly ? 'Grafik & Riwayat' : 'Cek Gula Darah'}
        </button>
        <button
          type="button"
          onClick={() => onChangeSubTab('riwayat')}
          aria-pressed={subTab === 'riwayat'}
          className={`min-h-[48px] rounded-xl px-2 py-2 sm:px-5 text-center text-xs sm:text-sm font-extrabold leading-tight transition-colors ${
            subTab === 'riwayat'
              ? 'bg-teal-700 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>Riwayat & Analisis</span>
          <span className="hidden sm:inline"> ({activities.length})</span>
        </button>
      </div>

      {subTab === 'riwayat' ? (
        <ActivityHistoryView
          activities={activities}
          records={records}
          medications={medications}
          contact={contact}
          onOpenLogActivity={onOpenLogActivity}
          onDeleteActivity={onDeleteActivity}
          readOnly={readOnly}
        />
      ) : (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Custom Large Keypad Input */}
        {!readOnly && (
        <section aria-labelledby="input-gula-heading" className="soft-card p-6 lg:col-span-5">
          <h2 id="input-gula-heading" className="text-lg font-extrabold text-slate-900">
            Catat Hasil Baru
          </h2>

          {/* Category segmented control */}
          <div className="mt-4">
            <span className="block text-sm font-bold text-slate-700">Waktu Pengukuran</span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {(Object.keys(CATEGORY_LABELS) as GlucoseCategory[]).map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={active}
                    className={`min-h-[52px] rounded-2xl px-3 py-2 text-sm font-bold transition-colors ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'bg-[#F7F9FC] text-slate-800 hover:bg-slate-200/70'
                    }`}
                  >
                    {cat === 'setelah_makan' ? '2 Jam Makan' : CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Large numeric display */}
          <div className="mt-5 rounded-2xl bg-[#F7F9FC] px-5 py-6 text-center">
            <label htmlFor="glucose-number-display" className="sr-only">
              Angka gula darah dalam mg/dL
            </label>
            <input
              id="glucose-number-display"
              type="text"
              inputMode="numeric"
              value={rawValue}
              onChange={(e) => {
                const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                setError(null);
                setRawValue(clean);
              }}
              placeholder="---"
              className="w-full bg-transparent text-center font-mono text-5xl font-extrabold tracking-wide text-slate-900 tabular-nums placeholder:text-slate-300 focus:outline-none"
            />
          <p className="mt-1 text-base font-semibold text-slate-500">
            mg/dL · {CATEGORY_LABELS[category]}
          </p>
          </div>

          {feedback && (
            <div
              role="status"
              className={`mt-4 rounded-2xl p-4 ${feedback.eval.bgClass} ${feedback.eval.textClass}`}
            >
              <div className="flex items-center gap-2 text-base font-extrabold">
                <FeedbackIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {feedback.value} mg/dL — {feedback.eval.label}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {feedback.eval.message}
              </p>
            </div>
          )}

          {/* Custom large touch keypad */}
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="flex min-h-[60px] items-center justify-center rounded-2xl bg-[#F7F9FC] font-mono text-2xl font-extrabold text-slate-900 hover:bg-teal-50 hover:text-teal-900 active:scale-[0.98] transition-all tabular-nums"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="flex min-h-[60px] items-center justify-center rounded-2xl bg-amber-50 text-base font-extrabold text-amber-900 hover:bg-amber-100 transition-colors"
            >
              Hapus
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="flex min-h-[60px] items-center justify-center rounded-2xl bg-[#F7F9FC] font-mono text-2xl font-extrabold text-slate-900 hover:bg-teal-50 hover:text-teal-900 active:scale-[0.98] transition-all tabular-nums"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus satu angka terakhir"
              className="flex min-h-[60px] items-center justify-center rounded-2xl bg-[#F7F9FC] text-slate-800 hover:bg-slate-200 transition-colors"
            >
              <Delete className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4">
            <label htmlFor="glucose-note" className="block text-sm font-bold text-slate-700">
              Catatan singkat (opsional)
            </label>
            <input
              id="glucose-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Setelah makan pagi bubur"
              className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900"
            />
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            className="mt-5 flex min-h-[58px] w-full items-center justify-center rounded-2xl bg-teal-700 px-6 py-3.5 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
          >
            Simpan Hasil
          </button>
        </section>
        )}

        {/* Chart + Summary Stats + History List */}
        <div className={`space-y-6 ${readOnly ? 'lg:col-span-12' : 'lg:col-span-7'}`}>
          <section aria-labelledby="grafik-gula-heading" className="soft-card p-6">
            <h2 id="grafik-gula-heading" className="text-lg font-extrabold text-slate-900">
              Grafik Tren Gula Darah
            </h2>
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              Ringkasan 7 hari terakhir: rata-rata{' '}
              <strong className="font-mono text-slate-900">{stats.average || 0} mg/dL</strong>
              <span aria-hidden="true"> · </span>
              Terendah {stats.min || 0}
              <span aria-hidden="true"> · </span>
              Tertinggi {stats.max || 0}
              <span aria-hidden="true"> · </span>
              Normal {stats.normalCount}x
            </p>
            <div className="mt-5">
              <GlucoseChart records={sortedRecords} />
            </div>
          </section>

          <section aria-labelledby="riwayat-gula-heading" className="soft-card p-6">
            <h2 id="riwayat-gula-heading" className="text-lg font-extrabold text-slate-900">
              Daftar Riwayat ({sortedRecords.length})
            </h2>

            {sortedRecords.length === 0 ? (
              <p className="mt-4 text-base text-slate-600">
                Belum ada riwayat cek gula darah. Hasil yang disimpan akan tampil di sini.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {sortedRecords.map((rec) => {
                  const ev = evaluateGlucose(rec.value, rec.category);
                  const RowIcon =
                    ev.level === 'normal'
                      ? CheckCircle2
                      : ev.level === 'waspada'
                        ? Info
                        : AlertTriangle;

                  return (
                    <li key={rec.id} className="flex items-start justify-between gap-2.5 sm:gap-4 py-4">
                      <div className="flex items-start gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                        <div className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl ${ev.bgClass} ${ev.textClass}`}>
                          <RowIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                              {rec.value}
                            </span>
                            <span className="text-sm font-semibold text-slate-600">mg/dL</span>
                            <span className={`text-sm font-bold ${ev.textClass}`}>
                              · {ev.shortLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm text-slate-600 tabular-nums break-words">
                            {CATEGORY_LABELS[rec.category]}
                            <span aria-hidden="true"> · </span>
                            {formatDayTimeId(rec.timestamp)}
                          </p>
                          {rec.note && (
                            <p className="mt-0.5 text-sm text-slate-500 break-words">{rec.note}</p>
                          )}
                        </div>
                      </div>

                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label={`Hapus hasil ${rec.value} mg/dL`}
                          className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
      )}
    </div>
  );
}
