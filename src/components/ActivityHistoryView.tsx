import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Droplets,
  GlassWater,
  Info,
  MessageCircle,
  Pill,
  Plus,
  Search,
  Smile,
  Trash2,
} from 'lucide-react';
import {
  ActivityLogEntry,
  ActivitySeverity,
  ActivityType,
  EmergencyContact,
  GlucoseRecord,
  Medication,
} from '../types/health';
import {
  ACTIVITY_TYPE_LABELS,
  analyzeActivities,
  filterActivities,
  formatFullAnalysisWhatsApp,
  formatTimeOnlyId,
  groupActivitiesByDate,
} from '../utils/activityLogic';
import { buildWhatsAppUrl } from '../utils/healthLogic';

interface ActivityHistoryViewProps {
  activities: ActivityLogEntry[];
  records: GlucoseRecord[];
  medications: Medication[];
  contact: EmergencyContact;
  onOpenLogActivity: () => void;
  onDeleteActivity: (id: string) => void;
  readOnly?: boolean;
}

const PERIOD_OPTIONS: Array<{ value: 7 | 30 | 'all'; label: string }> = [
  { value: 7, label: '7 Hari' },
  { value: 30, label: '30 Hari' },
  { value: 'all', label: 'Semua' },
];

const TYPE_FILTERS: Array<{ value: ActivityType | 'all'; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'gula', label: 'Gula' },
  { value: 'obat', label: 'Obat' },
  { value: 'air', label: 'Air' },
  { value: 'gejala', label: 'Gejala' },
  { value: 'aktivitas', label: 'Aktivitas' },
  { value: 'sos', label: 'SOS' },
];

function getEntryIcon(type: ActivityType) {
  switch (type) {
    case 'gula':
      return Droplets;
    case 'obat':
      return Pill;
    case 'air':
      return GlassWater;
    case 'gejala':
      return Smile;
    case 'sos':
      return AlertTriangle;
    default:
      return Activity;
  }
}

function getSeverityStyle(severity: ActivitySeverity): { iconBg: string; iconText: string; badgeText: string } {
  switch (severity) {
    case 'ok':
      return { iconBg: 'bg-emerald-50', iconText: 'text-teal-800', badgeText: 'text-teal-800' };
    case 'warn':
      return { iconBg: 'bg-amber-50', iconText: 'text-amber-800', badgeText: 'text-amber-800' };
    case 'urgent':
      return { iconBg: 'bg-red-50', iconText: 'text-red-700', badgeText: 'text-red-700' };
    default:
      return { iconBg: 'bg-slate-100', iconText: 'text-slate-700', badgeText: 'text-slate-600' };
  }
}

export function ActivityHistoryView({
  activities,
  records,
  medications,
  contact,
  onOpenLogActivity,
  onDeleteActivity,
  readOnly = false,
}: ActivityHistoryViewProps) {
  const [period, setPeriod] = useState<7 | 30 | 'all'>(7);
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const analysisDays = period === 'all' ? 30 : period;

  const analysis = useMemo(
    () => analyzeActivities(activities, records, medications, analysisDays),
    [activities, records, medications, analysisDays],
  );

  const filtered = useMemo(
    () => filterActivities(activities, { days: period, type: typeFilter, query }),
    [activities, period, typeFilter, query],
  );

  const grouped = useMemo(() => groupActivitiesByDate(filtered), [filtered]);

  const waMessage = useMemo(
    () => formatFullAnalysisWhatsApp(analysis, contact.motherName || 'Ibu', filtered),
    [analysis, contact.motherName, filtered],
  );
  const waUrl = buildWhatsAppUrl(contact.childPhone, waMessage);

  const maxDailyEvents = Math.max(
    1,
    ...analysis.dailySummaries.map((d) => d.totalEvents),
  );
  const chartDays =
    analysis.dailySummaries.length > 10
      ? analysis.dailySummaries.slice(-10)
      : analysis.dailySummaries;

  return (
    <div className="space-y-6">
      {/* Actions & Period Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-3 gap-1 rounded-2xl bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:inline-flex sm:w-auto sm:gap-2">
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriod(opt.value)}
                aria-pressed={active}
                className={`min-h-[44px] rounded-xl px-2 sm:px-4 text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className={readOnly ? 'w-full sm:w-auto' : 'grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center'}>
          {!readOnly && (
            <button
              type="button"
              onClick={onOpenLogActivity}
              className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl bg-teal-700 px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Catat Aktivitas</span>
            </button>
          )}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-2xl bg-[#15803D] px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kirim Analisis WA</span>
          </a>
        </div>
      </div>

      {/* 4 Crisp Summary Metrics */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="soft-card p-4 md:p-5">
          <p className="text-xs font-bold text-slate-500">Rata-rata Gula ({analysis.days} hari)</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-none">
            <span className="font-mono text-3xl font-extrabold text-teal-800 tabular-nums tracking-tight">
              {analysis.glucoseStats.average || '—'}
            </span>
            <span className="font-sans text-xs font-semibold text-slate-500">mg/dL</span>
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {analysis.glucoseStats.count}x cek · Normal {analysis.glucoseStats.normalCount}x
          </p>
        </div>

        <div className="soft-card p-4 md:p-5">
          <p className="text-xs font-bold text-slate-500">Kepatuhan Obat</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-0.5 gap-y-0.5 leading-none">
            <span className="font-mono text-3xl font-extrabold text-amber-700 tabular-nums tracking-tight">
              {analysis.medicationAdherencePct}
            </span>
            <span className="font-sans text-base font-bold text-slate-500">%</span>
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {analysis.medicationTakenCount} dari {analysis.medicationExpectedCount} jadwal
          </p>
        </div>

        <div className="soft-card p-4 md:p-5">
          <p className="text-xs font-bold text-slate-500">Rata-rata Air Putih</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-none">
            <span className="font-sans text-3xl font-extrabold text-teal-800 tabular-nums tracking-tight">
              {analysis.avgWaterPerDay ? String(analysis.avgWaterPerDay).replace('.', ',') : '—'}
            </span>
            <span className="font-sans text-xs font-semibold text-slate-500 whitespace-nowrap">gelas/hari</span>
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            Target harian 8 gelas
          </p>
        </div>

        <div className="soft-card p-4 md:p-5">
          <p className="text-xs font-bold text-slate-500">Aktivitas & Gejala</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-none">
            <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
              {analysis.totalEvents}
            </span>
            <span className="font-sans text-xs font-semibold text-slate-500">catatan</span>
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            Aktivitas {analysis.manualActivityCount}x · Sehat {analysis.symptomCounts.sehat}x
          </p>
        </div>
      </div>

      {/* Automated Insights + Daily Activity Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-labelledby="insight-heading" className="soft-card p-6 lg:col-span-6">
          <h2 id="insight-heading" className="text-lg font-extrabold text-slate-900">
            Ringkasan Analisis ({analysis.days} Hari)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Kesimpulan otomatis berdasarkan seluruh catatan kesehatan Ibu.
          </p>

          <div className="mt-4 space-y-3">
            {analysis.insights.map((ins) => {
              const Icon =
                ins.severity === 'ok'
                  ? CheckCircle2
                  : ins.severity === 'urgent'
                    ? AlertTriangle
                    : Info;
              const style =
                ins.severity === 'ok'
                  ? 'bg-emerald-50 text-emerald-950'
                  : ins.severity === 'warn'
                    ? 'bg-amber-50 text-amber-950'
                    : ins.severity === 'urgent'
                      ? 'bg-red-50 text-red-950'
                      : 'bg-[#F7F9FC] text-slate-900';

              return (
                <div key={ins.id} className={`flex items-start gap-3 rounded-2xl p-4 ${style}`}>
                  <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold leading-snug">{ins.title}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">{ins.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="daily-bars-heading" className="soft-card p-6 lg:col-span-6 flex flex-col justify-between">
          <div>
            <h2 id="daily-bars-heading" className="text-lg font-extrabold text-slate-900">
              Aktivitas Harian ({chartDays.length} Hari Terakhir)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jumlah catatan per hari beserta rata-rata gula darah (mg/dL).
            </p>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2 pt-4">
            {chartDays.map((day) => {
              const heightPct = day.totalEvents > 0 ? Math.max(18, Math.round((day.totalEvents / maxDailyEvents) * 100)) : 6;
              return (
                <div key={day.dateKey} className="flex flex-1 flex-col items-center gap-1.5 min-w-0">
                  <span className="font-mono text-[11px] font-bold text-slate-700 tabular-nums leading-none">
                    {day.totalEvents > 0 ? day.totalEvents : ''}
                  </span>
                  <div className="flex h-36 w-full items-end justify-center rounded-xl bg-[#F7F9FC] p-1">
                    <div
                      title={`${day.label}: ${day.totalEvents} aktivitas${day.glucoseAvg ? `, rata-rata gula ${day.glucoseAvg} mg/dL` : ''}`}
                      className={`w-full max-w-[32px] rounded-lg transition-all ${
                        day.totalEvents > 0 ? 'bg-teal-700' : 'bg-slate-200'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 whitespace-nowrap leading-none">
                    {day.label.split(' ')[0]}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums leading-none">
                    {day.glucoseAvg ?? '—'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
            <span>Bar: jumlah catatan aktivitas harian</span>
            <span>Angka bawah: rata-rata gula (mg/dL)</span>
          </div>
        </section>
      </div>

      {/* Filterable Timeline */}
      <section aria-labelledby="timeline-heading" className="soft-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="timeline-heading" className="text-lg font-extrabold text-slate-900">
              Riwayat Lengkap Aktivitas ({filtered.length})
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Semua catatan gula, obat, air putih, gejala, dan aktivitas harian.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari catatan..."
              aria-label="Cari catatan aktivitas"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TYPE_FILTERS.map((opt) => {
            const active = typeFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'bg-[#F7F9FC] text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {grouped.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-[#F7F9FC] p-8 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-800">
              Belum ada aktivitas pada filter ini
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {readOnly
                ? 'Coba ubah rentang waktu atau kata pencarian di atas.'
                : 'Coba ubah rentang waktu atau tekan tombol Catat Aktivitas untuk menambah catatan baru.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {grouped.map((group) => (
              <div key={group.dateKey}>
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
                  {group.heading}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{group.items.length} catatan</span>
                </h3>
                <ul className="mt-2.5 divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const Icon = getEntryIcon(item.type);
                    const tone = getSeverityStyle(item.severity);
                    const isDeleting = confirmDeleteId === item.id;

                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3.5">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone.iconBg} ${tone.iconText}`}
                          >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-bold text-slate-900 leading-snug">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
                              <span className="font-mono font-semibold text-slate-700">
                                {formatTimeOnlyId(item.timestamp)}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span className={`font-semibold ${tone.badgeText}`}>
                                {ACTIVITY_TYPE_LABELS[item.type]}
                              </span>
                              {item.detail && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{item.detail}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        {!readOnly && (
                          isDeleting ? (
                            <div className="flex items-center gap-1.5 rounded-xl bg-red-50 px-2.5 py-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] rounded-lg bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteActivity(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="min-h-[36px] rounded-lg bg-red-700 px-2.5 text-xs font-bold text-white hover:bg-red-800"
                              >
                                Hapus
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Hapus catatan ${item.title}`}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
