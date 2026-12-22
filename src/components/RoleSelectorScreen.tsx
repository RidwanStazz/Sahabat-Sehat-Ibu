import { ArrowLeft, ChevronRight, Eye, Heart, ShieldCheck } from 'lucide-react';
import { UserRole } from '../types/health';
import { ROLE_META } from '../utils/role';
import { APP_LOGO_URL } from '../utils/imageHelper';

interface RoleSelectorScreenProps {
  currentRole?: UserRole | null;
  onSelectRole: (role: UserRole) => void;
  onCancel?: () => void;
}

export function RoleSelectorScreen({
  currentRole,
  onSelectRole,
  onCancel,
}: RoleSelectorScreenProps) {
  const ibu = ROLE_META.ibu;
  const monitoring = ROLE_META.monitoring;

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] flex flex-col">
      {/* Solid top strip matching Android status bar */}
      <div
        aria-hidden="true"
        data-testid="status-bar-strip"
        className="status-bar-strip fixed top-0 left-0 right-0 z-50 h-[env(safe-area-inset-top,0px)] pointer-events-none"
      />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        {onCancel && currentRole && (
          <div className="mb-5">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kembali</span>
            </button>
          </div>
        )}

        {/* Brand Identity */}
        <div className="text-center">
          <img
            src={APP_LOGO_URL}
            alt="Logo Sahabat Sehat Ibu"
            width={76}
            height={76}
            className="mx-auto h-[72px] w-[72px] sm:h-[80px] sm:w-[80px] rounded-[22px] object-cover shadow-md"
          />
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-teal-800">
            Sahabat Sehat Ibu
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-base leading-relaxed text-slate-600">
            Pilih siapa yang sedang menggunakan aplikasi ini. Tidak perlu login atau kata sandi.
          </p>
        </div>

        {/* Two Large Family Role Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Option 1: Ibu */}
          <button
            type="button"
            onClick={() => onSelectRole('ibu')}
            data-testid="role-card-ibu"
            className={`soft-card group flex flex-col justify-between p-6 text-left border-2 transition-all hover:border-teal-700 hover:shadow-md focus-visible:border-teal-700 ${
              currentRole === 'ibu' ? 'border-teal-700' : 'border-transparent'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
                  <Heart className="h-7 w-7" aria-hidden="true" />
                </div>
                {currentRole === 'ibu' && (
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-800 whitespace-nowrap">
                    Aktif saat ini
                  </span>
                )}
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-slate-900">
                1. {ibu.title}
              </h2>
              <p className="mt-1 text-sm font-bold text-teal-800">
                Pengguna Utama
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {ibu.description}
              </p>
            </div>

            <div className="mt-6 flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-teal-700 px-4 py-3 text-sm font-extrabold text-white group-hover:bg-teal-800 transition-colors">
              <span>{ibu.ctaLabel}</span>
              <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </div>
          </button>

          {/* Option 2: Monitoring */}
          <button
            type="button"
            onClick={() => onSelectRole('monitoring')}
            data-testid="role-card-monitoring"
            className={`soft-card group flex flex-col justify-between p-6 text-left border-2 transition-all hover:border-slate-500 hover:shadow-md focus-visible:border-teal-700 ${
              currentRole === 'monitoring' ? 'border-teal-700' : 'border-transparent'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-800 shadow-xs">
                  <Eye className="h-7 w-7" aria-hidden="true" />
                </div>
                {currentRole === 'monitoring' && (
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-800 whitespace-nowrap">
                    Aktif saat ini
                  </span>
                )}
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-slate-900">
                2. {monitoring.title}
              </h2>
              <p className="mt-1 text-sm font-bold text-slate-700">
                Keluarga · Hanya Lihat
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {monitoring.description}
              </p>
            </div>

            <div className="mt-6 flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-slate-100 px-4 py-3 text-sm font-extrabold text-slate-900 group-hover:bg-slate-200 transition-colors">
              <span>{monitoring.ctaLabel}</span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-700" aria-hidden="true" />
            </div>
          </button>
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs leading-relaxed text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
          <span>
            Pilihan disimpan di perangkat ini dan dapat diganti kapan saja di menu Pengaturan.
          </span>
        </p>
      </main>
    </div>
  );
}
