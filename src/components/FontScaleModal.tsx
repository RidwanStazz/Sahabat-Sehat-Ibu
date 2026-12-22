import { X, Type } from 'lucide-react';
import { FontScaleLevel } from '../types/health';
import { FONT_SCALE_OPTIONS } from '../utils/healthLogic';

interface FontScaleModalProps {
  open: boolean;
  onClose: () => void;
  currentLevel: FontScaleLevel;
  onChangeLevel: (level: FontScaleLevel) => void;
}

export function FontScaleModal({
  open,
  onClose,
  currentLevel,
  onChangeLevel,
}: FontScaleModalProps) {
  if (!open) return null;

  const activeIdx = FONT_SCALE_OPTIONS.findIndex((o) => o.level === currentLevel);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="font-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <Type className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="font-modal-title" className="text-lg font-extrabold text-slate-900">
                Pengaturan Ukuran Huruf
              </h2>
              <p className="text-xs text-slate-600">Berlaku langsung di semua halaman</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan ukuran huruf"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-[#F7F9FC] p-4">
          <p className="text-xs font-semibold text-slate-500">Pratinjau Teks</p>
          <p className="mt-1.5 font-bold leading-snug text-slate-900">
            Alhamdulillah gula darah Ibu bagus hari ini!
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Jangan lupa minum obat sesudah makan ya Bu.
          </p>
        </div>

        <div className="mt-5">
          <label htmlFor="quick-font-slider" className="block text-sm font-bold text-slate-800">
            Geser ukuran teks ({FONT_SCALE_OPTIONS[activeIdx]?.label})
          </label>
          <input
            id="quick-font-slider"
            type="range"
            min={0}
            max={FONT_SCALE_OPTIONS.length - 1}
            step={1}
            value={Math.max(0, activeIdx)}
            onChange={(e) => {
              const picked = FONT_SCALE_OPTIONS[Number(e.target.value)];
              if (picked) onChangeLevel(picked.level);
            }}
            className="mt-3 h-3 w-full cursor-pointer appearance-none rounded-full bg-teal-100 accent-teal-700"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {FONT_SCALE_OPTIONS.map((opt) => {
            const active = opt.level === currentLevel;
            return (
              <button
                key={opt.level}
                type="button"
                onClick={() => onChangeLevel(opt.level)}
                className={`min-h-[54px] rounded-2xl px-3 py-2 text-left transition-colors ${
                  active
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                }`}
              >
                <span className="block text-sm font-bold">{opt.shortLabel}</span>
                <span className={`block text-xs ${active ? 'text-teal-100' : 'text-slate-600'}`}>
                  {Math.round(opt.scale * 100)}%
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-teal-700 text-base font-bold text-white hover:bg-teal-800 transition-colors"
        >
          Simpan & Kembali
        </button>
      </div>
    </div>
  );
}
