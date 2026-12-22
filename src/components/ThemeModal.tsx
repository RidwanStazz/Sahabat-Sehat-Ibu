import { CheckCircle2, Palette, X } from 'lucide-react';
import { AppThemeId } from '../types/health';
import { APP_THEMES, normalizeThemeId } from '../utils/theme';

interface ThemeModalProps {
  open: boolean;
  currentTheme?: AppThemeId;
  onSelectTheme: (theme: AppThemeId) => void;
  onClose: () => void;
}

export function ThemeModal({
  open,
  currentTheme,
  onSelectTheme,
  onClose,
}: ThemeModalProps) {
  if (!open) return null;
  const activeId = normalizeThemeId(currentTheme);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <Palette className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="theme-modal-title" className="text-lg font-extrabold text-slate-900">
                Pilih Tema Warna
              </h2>
              <p className="text-sm text-slate-600">
                Langsung berubah di seluruh halaman & tersimpan otomatis.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan tema"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {APP_THEMES.map((theme) => {
            const active = theme.id === activeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                aria-pressed={active}
                className={`flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition-all ${
                  active
                    ? 'border-teal-700 bg-teal-50/70 shadow-sm'
                    : 'border-slate-200 bg-[#F7F9FC] hover:border-slate-300'
                }`}
              >
                {/* Mini live color swatch preview */}
                <div
                  className="mb-3 flex h-12 w-full items-center gap-2 rounded-xl border border-slate-200/70 px-3"
                  style={{ backgroundColor: theme.canvasHex }}
                >
                  <span
                    className="h-6 w-6 rounded-full shadow-sm shrink-0"
                    style={{ backgroundColor: theme.primaryHex }}
                  />
                  <span
                    className="h-5 flex-1 rounded-lg"
                    style={{ backgroundColor: theme.accentHex }}
                  />
                  <span
                    className="h-6 w-8 rounded-lg border border-black/10 shrink-0"
                    style={{ backgroundColor: theme.surfaceHex }}
                  />
                </div>

                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-slate-900">
                    {theme.label}
                  </span>
                  {active && (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-teal-700"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <span className="mt-0.5 text-xs leading-snug text-slate-600">
                  {theme.description}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
        >
          Selesai
        </button>
      </div>
    </div>
  );
}
