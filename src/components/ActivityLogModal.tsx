import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ActivitySeverity } from '../types/health';
import { MANUAL_ACTIVITY_PRESETS } from '../utils/activityLogic';

interface ActivityLogModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (entry: { title: string; detail?: string; severity: ActivitySeverity; timestamp: string }) => void;
}

const SEVERITY_OPTIONS: Array<{ value: ActivitySeverity; label: string; activeClass: string }> = [
  { value: 'ok', label: 'Baik / Normal', activeClass: 'bg-teal-700 text-white' },
  { value: 'warn', label: 'Perlu Pantau', activeClass: 'bg-amber-600 text-white' },
  { value: 'info', label: 'Biasa / Info', activeClass: 'bg-slate-800 text-white' },
];

export function ActivityLogModal({ open, onClose, onSave }: ActivityLogModalProps) {
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [severity, setSeverity] = useState<ActivitySeverity>('ok');
  const [timeStr, setTimeStr] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setTitle('');
    setDetail('');
    setSeverity('ok');
    setTimeStr(`${hh}:${mm}`);
    setError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const applyPreset = (presetLabel: string, defaultDetail: string) => {
    setError(null);
    setTitle(presetLabel);
    setDetail(defaultDetail);
    setSeverity(presetLabel.toLowerCase().includes('manis') ? 'warn' : 'ok');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Tuliskan atau pilih aktivitas yang ingin dicatat ya Bu.');
      return;
    }

    const now = new Date();
    if (/^\d{2}:\d{2}$/.test(timeStr)) {
      const [h, m] = timeStr.split(':').map(Number);
      now.setHours(h, m, 0, 0);
    }

    onSave({
      title: cleanTitle,
      detail: detail.trim() || undefined,
      severity,
      timestamp: now.toISOString(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-log-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <h2 id="activity-log-modal-title" className="text-xl font-extrabold text-slate-900">
            Catat Aktivitas Harian
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir aktivitas"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form id="activity-log-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <span className="block text-sm font-bold text-slate-800">Pilih Cepat Aktivitas</span>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {MANUAL_ACTIVITY_PRESETS.map((preset) => {
                const selected = title === preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.label, preset.defaultDetail)}
                    aria-pressed={selected}
                    className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-2.5 text-center text-xs font-bold transition-colors ${
                      selected
                        ? 'bg-teal-700 text-white'
                        : 'bg-[#F7F9FC] text-slate-800 hover:bg-teal-50 hover:text-teal-900'
                    }`}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">
                      {preset.emoji}
                    </span>
                    <span className="leading-tight">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="activity-title" className="block text-sm font-bold text-slate-800">
              Nama Aktivitas
            </label>
            <input
              id="activity-title"
              type="text"
              value={title}
              onChange={(e) => {
                setError(null);
                setTitle(e.target.value);
              }}
              placeholder="Contoh: Jalan santai 20 menit"
              className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="activity-time" className="block text-sm font-bold text-slate-800">
                Jam Aktivitas
              </label>
              <input
                id="activity-time"
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                className="mt-1.5 min-h-[56px] w-full rounded-2xl border border-slate-300 bg-white px-4 font-mono text-lg font-bold text-slate-900 tabular-nums"
              />
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800">Kategori Catatan</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {SEVERITY_OPTIONS.map((opt) => {
                  const active = severity === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSeverity(opt.value)}
                      aria-pressed={active}
                      className={`min-h-[56px] rounded-xl px-1.5 text-xs font-bold leading-tight transition-colors ${
                        active
                          ? opt.activeClass
                          : 'bg-[#F7F9FC] text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      {opt.label.split(' / ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="activity-detail" className="block text-sm font-bold text-slate-800">
              Catatan / Rincian (opsional)
            </label>
            <textarea
              id="activity-detail"
              rows={2}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Contoh: Sarapan bubur tanpa kecap manis, terasa segar"
              className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </p>
          )}
        </form>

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
            form="activity-log-form"
            className="flex min-h-[54px] flex-[1.5] items-center justify-center rounded-2xl bg-teal-700 px-5 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
          >
            Simpan Aktivitas
          </button>
        </div>
      </div>
    </div>
  );
}
