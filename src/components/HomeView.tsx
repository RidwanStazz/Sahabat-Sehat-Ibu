import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Info,
  Palette,
  Pill,
  Plus,
  Type,
  Volume2,
} from 'lucide-react';
import {
  AppThemeId,
  GlucoseRecord,
  Medication,
  SymptomLog,
  SymptomType,
  WaterState,
} from '../types/health';
import { getThemeMeta } from '../utils/theme';
import {
  CATEGORY_LABELS,
  evaluateGlucose,
  formatDayTimeId,
  getDateKey,
  getGreetingByHour,
  isMedicationScheduledOnDay,
  MEAL_TIMING_LABELS,
  PERIOD_LABELS,
  sortMedicationsByTime,
  SYMPTOM_META,
} from '../utils/healthLogic';
import { playGentleReminderChime } from '../utils/sound';
import { DEFAULT_IBU_AVATAR_URL, processProfilePhotoFile } from '../utils/imageHelper';

const HERO_BANNER_URL = '/src/assets/images/hero_care_banner_1797650177316.jpg';

interface HomeViewProps {
  motherName: string;
  motherPhotoUrl?: string;
  latestRecord?: GlucoseRecord;
  medications: Medication[];
  water: WaterState;
  latestSymptom?: SymptomLog;
  todayActivityCount: number;
  onChangeMotherPhoto: (dataUrl: string) => void;
  onToggleMedication: (medId: string) => void;
  onAddWaterGlass: () => void;
  onRemoveWaterGlass: () => void;
  onSelectSymptom: (symptom: SymptomType) => void;
  onOpenGlucose: () => void;
  onOpenHistory: () => void;
  onOpenLogActivity: () => void;
  onOpenMedications: () => void;
  onOpenFontModal: () => void;
  onOpenSos: () => void;
  currentTheme?: AppThemeId;
  onOpenThemeModal: () => void;
  readOnly?: boolean;
}

export function HomeView({
  motherName,
  motherPhotoUrl,
  latestRecord,
  medications,
  water,
  latestSymptom,
  todayActivityCount,
  onChangeMotherPhoto,
  onToggleMedication,
  onAddWaterGlass,
  onRemoveWaterGlass,
  onSelectSymptom,
  onOpenGlucose,
  onOpenHistory,
  onOpenLogActivity,
  onOpenMedications,
  onOpenFontModal,
  onOpenSos,
  currentTheme,
  onOpenThemeModal,
  readOnly = false,
}: HomeViewProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [chimeFeedback, setChimeFeedback] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [motherPhotoUrl]);

  const activeAvatarUrl = motherPhotoUrl || DEFAULT_IBU_AVATAR_URL;

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhotoError(null);
      const dataUrl = await processProfilePhotoFile(file);
      onChangeMotherPhoto(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal mengganti foto.');
    }
  };

  const todayKey = getDateKey();
  const { greeting, subtitle } = getGreetingByHour(new Date().getHours(), motherName || 'Ibu');
  const orderedMeds = sortMedicationsByTime(medications).filter((m) =>
    isMedicationScheduledOnDay(m),
  );
  const takenCount = orderedMeds.filter((m) => m.takenDates[todayKey]).length;

  const evaluation = latestRecord
    ? evaluateGlucose(latestRecord.value, latestRecord.category)
    : null;

  const StatusIcon =
    evaluation?.level === 'normal'
      ? CheckCircle2
      : evaluation?.level === 'waspada'
        ? Info
        : AlertTriangle;

  const activeSymptomMeta = latestSymptom ? SYMPTOM_META[latestSymptom.symptom] : null;

  const handleTestWaterChime = () => {
    playGentleReminderChime();
    setChimeFeedback(true);
    window.setTimeout(() => setChimeFeedback(false), 2000);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Row 1: Warm Greeting + Latest Glucose Status (Balanced 2-column on desktop) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Greeting Card with Banner */}
        <section className="soft-card overflow-hidden flex flex-col justify-between lg:col-span-5">
          <div className="relative h-36 w-full bg-teal-50 sm:h-44 lg:h-44">
            {!bannerFailed ? (
              <img
                src={HERO_BANNER_URL}
                alt="Meja pagi yang tenang dengan segelas air putih dan kotak obat harian"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal-100 via-emerald-50 to-amber-50">
                <Droplets className="h-12 w-12 text-teal-700" aria-hidden="true" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {!avatarFailed ? (
                    <img
                      src={activeAvatarUrl}
                      alt={`Foto ${motherName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-14 w-14 rounded-2xl border-2 border-white object-cover shadow-md"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white bg-teal-700 text-lg font-extrabold text-white">
                      {(motherName || 'I').charAt(0)}
                    </div>
                  )}
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Ganti foto Ibu"
                        title="Ganti foto Ibu"
                        className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-teal-700 text-white shadow-md hover:bg-teal-800 transition-colors"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        className="sr-only"
                        aria-label="Unggah foto baru Ibu"
                      />
                    </>
                  )}
                </div>
                <div className="min-w-0 text-white">
                  <h1 className="text-xl font-extrabold leading-tight [text-wrap:balance]">
                    {greeting}
                  </h1>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between p-5 md:p-6">
            <div>
              <p className="text-base leading-relaxed text-slate-700">{subtitle}</p>
              {photoError && (
                <p role="alert" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                  {photoError}
                </p>
              )}
              <p className="mt-3 text-sm text-slate-500 tabular-nums">
                Obat hari ini: {takenCount} dari {orderedMeds.length} sudah diminum
                <span aria-hidden="true"> · </span>
                Air: {water.glassesTaken}/{water.dailyGoal} gelas
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenFontModal}
                className="flex min-h-[52px] flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-2xl bg-slate-100 px-3 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-200 transition-colors"
              >
                <Type className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>A+ Huruf</span>
              </button>
              <button
                type="button"
                onClick={onOpenThemeModal}
                className="flex min-h-[52px] flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Palette className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>Tema</span>
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: getThemeMeta(currentTheme).primaryHex }}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Big Latest Glucose Status Card */}
        <section
          aria-labelledby="status-gula-heading"
          className={`rounded-[20px] p-6 md:p-7 shadow-[0_2px_12px_rgba(15,23,42,0.05)] flex flex-col justify-between lg:col-span-7 ${
            evaluation ? evaluation.bgClass : 'bg-white'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="status-gula-heading" className="text-base font-bold text-slate-800">
                Status Gula Darah Terakhir
              </h2>
              {latestRecord && (
                <span className="text-sm text-slate-600 tabular-nums">
                  {CATEGORY_LABELS[latestRecord.category]}
                  <span aria-hidden="true"> · </span>
                  {formatDayTimeId(latestRecord.timestamp)}
                </span>
              )}
            </div>

            {latestRecord && evaluation ? (
              <div className="mt-5">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span
                    className={`font-mono text-6xl font-extrabold tracking-tight tabular-nums leading-none ${evaluation.textClass}`}
                  >
                    {latestRecord.value}
                  </span>
                  <span className="text-xl font-bold text-slate-700">mg/dL</span>
                </div>

                <div className={`mt-4 flex items-center gap-2.5 text-lg font-extrabold ${evaluation.textClass}`}>
                  <StatusIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <span>{evaluation.label}</span>
                </div>

                <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-800">
                  {evaluation.message}
                </p>
                <p className="mt-2 text-sm text-slate-600">{evaluation.actionHint}</p>
              </div>
            ) : (
              <div className="mt-6 py-4">
                <p className="text-lg font-bold text-slate-900">
                  Belum ada catatan gula darah hari ini
                </p>
                <p className="mt-2 text-base text-slate-600">
                  {readOnly
                    ? 'Data gula darah yang dicatat Ibu akan tampil di sini.'
                    : 'Ketuk tombol di bawah untuk mencatat hasil cek gula darah pertama Ibu.'}
                </p>
              </div>
            )}
          </div>

          {(!readOnly ||
            (evaluation &&
              (evaluation.level === 'bahaya_rendah' || evaluation.level === 'bahaya_tinggi'))) && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!readOnly && (
                <button
                  type="button"
                  onClick={onOpenGlucose}
                  className="flex min-h-[58px] flex-1 min-w-[200px] items-center justify-center gap-2.5 rounded-2xl bg-teal-700 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-teal-800 transition-colors"
                >
                  <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Catat Gula Darah Baru</span>
                </button>
              )}
              {evaluation && (evaluation.level === 'bahaya_rendah' || evaluation.level === 'bahaya_tinggi') && (
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl bg-red-700 px-5 py-3.5 text-base font-bold text-white hover:bg-red-800 transition-colors whitespace-nowrap"
                >
                  <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Hubungi SOS</span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Medication Schedule Today */}
      <section aria-labelledby="jadwal-obat-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="jadwal-obat-heading" className="text-xl font-extrabold text-slate-900">
              Jadwal Minum Obat Hari Ini
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
              {takenCount} dari {orderedMeds.length} jadwal sudah diminum hari ini
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMedications}
            className="min-h-[44px] text-sm font-bold text-teal-800 hover:text-teal-900 hover:underline whitespace-nowrap"
          >
            {readOnly ? 'Lihat semua obat' : 'Atur semua obat'}
          </button>
        </div>

        {orderedMeds.length === 0 ? (
          <div className="soft-card p-6 text-center">
            <p className="text-base font-semibold text-slate-700">
              Belum ada jadwal obat yang ditambahkan.
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={onOpenMedications}
                className="mt-4 inline-flex min-h-[56px] items-center justify-center rounded-2xl bg-teal-700 px-6 py-3 text-base font-bold text-white hover:bg-teal-800 transition-colors"
              >
                Tambah Jadwal Obat
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orderedMeds.map((med) => {
              const isTaken = Boolean(med.takenDates[todayKey]);
              return (
                <article key={med.id} className="soft-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          isTaken
                            ? 'bg-teal-50 text-teal-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <Pill className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-extrabold leading-snug text-slate-900">
                          {med.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600 tabular-nums">
                          <span className="font-mono font-bold text-slate-800">{med.time}</span>
                          <span aria-hidden="true"> · </span>
                          {PERIOD_LABELS[med.period]}
                          <span aria-hidden="true"> · </span>
                          {med.dose}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {MEAL_TIMING_LABELS[med.mealTiming]}
                          <span aria-hidden="true"> · </span>
                          {med.enabled ? 'Pengingat aktif' : 'Pengingat mati'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {readOnly ? (
                    <div
                      className={`mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold ${
                        isTaken
                          ? 'bg-teal-100 text-teal-900'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isTaken ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>Sudah Diminum</span>
                        </>
                      ) : (
                        <span>Belum Diminum</span>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleMedication(med.id)}
                      aria-pressed={isTaken}
                      className={`mt-5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-extrabold transition-colors ${
                        isTaken
                          ? 'bg-teal-100 text-teal-900 hover:bg-teal-200'
                          : 'bg-teal-700 text-white hover:bg-teal-800'
                      }`}
                    >
                      {isTaken ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>SUDAH DIMINUM</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>SUDAH MINUM</span>
                        </>
                      )}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Row 3: Water Reminder + Quick Symptoms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Water Reminder */}
        <section aria-labelledby="air-putih-heading" className="soft-card p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="air-putih-heading" className="text-xl font-extrabold text-slate-900">
                  Pengingat Minum Air Putih
                </h2>
                <p className="mt-1 text-sm text-slate-600 tabular-nums">
                  {water.glassesTaken} dari {water.dailyGoal} gelas hari ini
                  <span aria-hidden="true"> · </span>
                  Setiap {water.intervalHours} jam
                </p>
              </div>
              <button
                type="button"
                onClick={handleTestWaterChime}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>{chimeFeedback ? 'Bunyi Diputar' : 'Tes Suara'}</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-8 lg:grid-cols-4">
              {Array.from({ length: water.dailyGoal }).map((_, idx) => {
                const filled = idx < water.glassesTaken;
                if (readOnly) {
                  return (
                    <div
                      key={idx}
                      aria-label={`Gelas air ke-${idx + 1}, ${filled ? 'sudah diminum' : 'belum diminum'}`}
                      className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl ${
                        filled ? 'bg-teal-700 text-white' : 'bg-[#F7F9FC] text-slate-500'
                      }`}
                    >
                      <Droplets className="h-5 w-5" aria-hidden="true" />
                      <span className="mt-1 font-mono text-xs font-bold tabular-nums">
                        {idx + 1}
                      </span>
                    </div>
                  );
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => (filled ? onRemoveWaterGlass() : onAddWaterGlass())}
                    aria-label={`Gelas air ke-${idx + 1}, ${filled ? 'sudah diminum' : 'belum diminum'}`}
                    aria-pressed={filled}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl transition-colors ${
                      filled
                        ? 'bg-teal-700 text-white'
                        : 'bg-[#F7F9FC] text-slate-500 hover:bg-teal-50 hover:text-teal-800'
                    }`}
                  >
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                    <span className="mt-1 font-mono text-xs font-bold tabular-nums">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {readOnly ? (
            <div className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700">
              Progress hari ini: {water.glassesTaken} / {water.dailyGoal} gelas
            </div>
          ) : (
            <button
              type="button"
              onClick={onAddWaterGlass}
              className="mt-5 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-50 px-5 py-3 text-base font-extrabold text-teal-900 hover:bg-teal-100 transition-colors"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Centang 1 Gelas Air Putih</span>
            </button>
          )}
        </section>

        {/* Quick Symptoms */}
        <section aria-labelledby="gejala-heading" className="soft-card p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <h2 id="gejala-heading" className="text-xl font-extrabold text-slate-900">
              Catatan Gejala Singkat
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {readOnly
                ? 'Ringkasan gejala terakhir yang dicatat Ibu:'
                : 'Ketuk bagaimana perasaan badan Ibu saat ini:'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
              {(Object.keys(SYMPTOM_META) as SymptomType[]).map((key) => {
                const meta = SYMPTOM_META[key];
                const active = latestSymptom?.symptom === key;
                const activeBg =
                  meta.severity === 'urgent'
                    ? 'bg-red-700 text-white'
                    : meta.severity === 'warn'
                      ? 'bg-amber-600 text-white'
                      : 'bg-teal-700 text-white';

                if (readOnly) {
                  return (
                    <div
                      key={key}
                      className={`flex min-h-[78px] min-w-0 flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 rounded-2xl px-2.5 sm:px-4 py-3 text-center text-sm sm:text-base font-extrabold leading-tight ${
                        active
                          ? `${activeBg} shadow-sm`
                          : 'bg-[#F7F9FC] text-slate-400 opacity-70'
                      }`}
                    >
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {meta.emoji}
                      </span>
                      <span className="break-words">{meta.label}</span>
                    </div>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectSymptom(key)}
                    aria-pressed={active}
                    className={`flex min-h-[78px] min-w-0 flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 rounded-2xl px-2.5 sm:px-4 py-3 text-center text-sm sm:text-base font-extrabold leading-tight transition-colors ${
                      active
                        ? `${activeBg} shadow-sm`
                        : 'bg-[#F7F9FC] text-slate-900 hover:bg-slate-200/70'
                    }`}
                  >
                    <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                      {meta.emoji}
                    </span>
                    <span className="break-words">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeSymptomMeta && (
            <div
              className={`mt-5 rounded-2xl p-4 text-sm leading-relaxed ${
                activeSymptomMeta.severity === 'urgent'
                  ? 'bg-red-50 text-red-900'
                  : activeSymptomMeta.severity === 'warn'
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-emerald-50 text-emerald-900'
              }`}
            >
              <p className="font-bold">
                Kondisi terakhir: {activeSymptomMeta.emoji} {activeSymptomMeta.label}
              </p>
              <p className="mt-1">{activeSymptomMeta.advice}</p>
              {activeSymptomMeta.severity === 'urgent' && (
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800 transition-colors"
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Buka Tombol Darurat (SOS)</span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Row 4: Quick Activity Logging & History Analysis Entry */}
      <section aria-labelledby="aktivitas-ringkas-heading" className="soft-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="aktivitas-ringkas-heading" className="text-lg font-extrabold text-slate-900">
                Riwayat & Analisis Aktivitas
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
                {todayActivityCount} catatan aktivitas tercatat hari ini · Semua gula, obat, air, & gejala otomatis tersimpan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!readOnly && (
              <button
                type="button"
                onClick={onOpenLogActivity}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Catat Aktivitas</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenHistory}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <ClipboardList className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
              <span>Lihat Riwayat</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
