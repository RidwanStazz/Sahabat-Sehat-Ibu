import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const DISMISS_KEY = 'sahabat_sehat_ibu_pwa_dismissed_v1';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

function InstallGuideModal({ open, isIOS, onClose }: InstallGuideModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <Smartphone className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 id="pwa-guide-title" className="text-lg font-extrabold text-slate-900">
              {isIOS ? 'Cara Pasang di iPhone / iPad' : 'Cara Pasang ke Layar HP (Web APK)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan pasang aplikasi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-slate-700">
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <Share className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>1.</strong> Buka halaman ini di <strong>Safari</strong>, lalu ketuk tombol{' '}
                <strong>Bagikan (Share)</strong> di bagian bawah layar.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>2.</strong> Gulir ke bawah dan pilih{' '}
                <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>3.</strong> Ketuk <strong>Tambah</strong>. Ikon{' '}
                <strong>Sehat Ibu</strong> akan muncul di layar utama HP.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-slate-700">
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <MoreVertical className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>1.</strong> Buka halaman ini di <strong>Google Chrome</strong> atau Edge,
                lalu ketuk menu <strong>titik tiga (⋮)</strong> di pojok kanan atas.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <Download className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>2.</strong> Pilih <strong>Instal aplikasi</strong> atau{' '}
                <strong>Tambahkan ke layar utama</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] p-3.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>3.</strong> Ketuk <strong>Instal</strong>. Aplikasi terbuka layar penuh
                tanpa bilah browser seperti APK.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

/** Card inside SettingsView so users can always install as a Web APK or see steps. */
export function PWAInstallCard() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <section aria-labelledby="pwa-install-heading" className="soft-card p-6 bg-teal-50/50">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Smartphone className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="pwa-install-heading" className="text-lg font-extrabold text-slate-900">
              Pasang Aplikasi ke Layar HP (Web APK)
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              {isInstalled
                ? 'Aplikasi Sahabat Sehat Ibu sudah terpasang dan berjalan dalam mode layar penuh.'
                : 'Instal langsung di HP atau komputer tanpa unduh file APK manual. Tampil layar penuh seperti aplikasi asli dan tetap bisa dibuka saat offline.'}
            </p>
          </div>
        </div>

        {isInstalled ? (
          <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-extrabold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Sudah Terpasang</span>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="flex min-h-[54px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-teal-800 transition-colors"
          >
            <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Pasang Aplikasi</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="flex min-h-[54px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-teal-800 transition-colors"
          >
            <Smartphone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Cara Pasang di HP</span>
          </button>
        )}
      </div>

      <InstallGuideModal open={guideOpen} isIOS={isIOS} onClose={() => setGuideOpen(false)} />
    </section>
  );
}

/** Subtle dismissible banner shown automatically only when browser supports install prompt or on iOS Safari. */
export function PWAInstallPromptStrip() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50/90 p-3.5 sm:px-5 sm:py-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-teal-800" aria-hidden="true" />
          <p className="text-sm font-semibold leading-snug text-teal-950">
            Pasang <strong>Sahabat Sehat Ibu</strong> ke layar utama HP agar mudah dibuka seperti aplikasi.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => (isInstallable ? void install() : setGuideOpen(true))}
            className="flex min-h-[42px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-extrabold text-white hover:bg-teal-800 transition-colors"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isInstallable ? 'Pasang' : 'Panduan'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Sembunyikan ajakan pasang aplikasi"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-600 hover:bg-white transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <InstallGuideModal open={guideOpen} isIOS={isIOS} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

/** Non-intrusive connectivity toast displayed only when browser goes offline. */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] left-4 right-4 z-50 flex items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg sm:left-auto sm:right-6 sm:bottom-6 sm:w-auto"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Mode Offline — Data tersimpan di perangkat</span>
    </div>
  );
}
