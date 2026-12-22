import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Bell, Camera, CheckCircle2, Download, Droplets, Eye, Heart, Palette, RotateCcw, Type, Volume2 } from 'lucide-react';
import { AppSettings, AppThemeId, EmergencyContact, FontScaleLevel, UserRole } from '../types/health';
import { FONT_SCALE_OPTIONS } from '../utils/healthLogic';
import { playGentleReminderChime } from '../utils/sound';
import { APP_LOGO_URL, DEFAULT_IBU_AVATAR_URL, processProfilePhotoFile } from '../utils/imageHelper';
import { CloudSyncStatus } from '../utils/cloudSync';
import { APP_THEMES, normalizeThemeId } from '../utils/theme';
import { getRoleMeta } from '../utils/role';
import { PWAInstallCard } from './PWAInstallBanner';

interface SettingsViewProps {
  settings: AppSettings;
  waterIntervalHours: 2 | 3;
  syncStatus: CloudSyncStatus;
  onChangeFontScale: (level: FontScaleLevel) => void;
  onToggleAlarmSound: () => void;
  onToggleWaterReminder: () => void;
  onChangeWaterInterval: (hours: 2 | 3) => void;
  onSaveContact: (contact: EmergencyContact) => Promise<boolean>;
  onChangeMotherPhoto: (dataUrl: string) => Promise<boolean>;
  onResetMotherPhoto: () => Promise<boolean>;
  onChangeTheme: (theme: AppThemeId) => void;
  role: UserRole;
  readOnly?: boolean;
  onSwitchRole: () => void;
}

export function SettingsView({
  settings,
  waterIntervalHours,
  syncStatus,
  onChangeFontScale,
  onToggleAlarmSound,
  onToggleWaterReminder,
  onChangeWaterInterval,
  onSaveContact,
  onChangeMotherPhoto,
  onResetMotherPhoto,
  onChangeTheme,
  role,
  readOnly = false,
  onSwitchRole,
}: SettingsViewProps) {
  const [motherName, setMotherName] = useState(settings.contact.motherName);
  const [childName, setChildName] = useState(settings.contact.childName);
  const [childPhone, setChildPhone] = useState(settings.contact.childPhone);
  const [doctorName, setDoctorName] = useState(settings.contact.doctorName);
  const [doctorPhone, setDoctorPhone] = useState(settings.contact.doctorPhone);
  const [homeAddress, setHomeAddress] = useState(settings.contact.homeAddress);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savingContact, setSavingContact] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep form fields aligned when Cloudflare D1 finishes hydrating latest cross-device contact data
  useEffect(() => {
    setMotherName(settings.contact.motherName);
    setChildName(settings.contact.childName);
    setChildPhone(settings.contact.childPhone);
    setDoctorName(settings.contact.doctorName);
    setDoctorPhone(settings.contact.doctorPhone);
    setHomeAddress(settings.contact.homeAddress);
  }, [settings.contact]);

  const activeAvatarUrl = settings.motherPhotoDataUrl || DEFAULT_IBU_AVATAR_URL;
  const hasCustomPhoto = Boolean(settings.motherPhotoDataUrl);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhotoError(null);
      const dataUrl = await processProfilePhotoFile(file);
      const savedCloud = await onChangeMotherPhoto(dataUrl);
      setPhotoNotice(
        savedCloud
          ? 'Foto profil Ibu berhasil diperbarui dan tersimpan di Cloud (D1).'
          : 'Foto profil disimpan di cache lokal (menunggu sinkron Cloud D1).',
      );
      window.setTimeout(() => setPhotoNotice(null), 3200);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal mengganti foto.');
    }
  };

  const handleResetPhoto = async () => {
    setPhotoError(null);
    const savedCloud = await onResetMotherPhoto();
    setPhotoNotice(
      savedCloud
        ? 'Foto profil dikembalikan ke foto awal di Cloud (D1).'
        : 'Foto profil dikembalikan di cache lokal (menunggu sinkron Cloud D1).',
    );
    window.setTimeout(() => setPhotoNotice(null), 3200);
  };

  const activeIdx = FONT_SCALE_OPTIONS.findIndex((o) => o.level === settings.fontScale);

  const handleSaveContacts = async (e: FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      const savedCloud = await onSaveContact({
        motherName: motherName.trim() || 'Ibu',
        childName: childName.trim() || 'Anak',
        childPhone: childPhone.trim(),
        doctorName: doctorName.trim(),
        doctorPhone: doctorPhone.trim(),
        homeAddress: homeAddress.trim(),
      });
      setSavedNotice(
        savedCloud
          ? 'Kontak darurat berhasil disimpan ke Cloud (D1).'
          : 'Kontak darurat disimpan di cache lokal (menunggu sinkron Cloud D1).',
      );
      window.setTimeout(() => setSavedNotice(null), 3200);
    } finally {
      setSavingContact(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Pengaturan</h1>
        <p className="mt-1 text-base text-slate-600">
          {readOnly
            ? 'Atur ukuran huruf atau tema tampilan lokal di perangkat ini, serta lihat informasi kontak darurat Ibu.'
            : 'Sesuaikan foto profil Ibu, logo aplikasi, tema warna, ukuran huruf, pengingat harian, dan kontak darurat SOS.'}
        </p>
      </div>

      {/* Role Switcher Card */}
      <section aria-labelledby="peran-aplikasi-heading" className="soft-card p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                role === 'ibu' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-800'
              }`}
            >
              {role === 'ibu' ? (
                <Heart className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Eye className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 id="peran-aplikasi-heading" className="text-lg font-extrabold text-slate-900">
                Peran Aktif: {getRoleMeta(role).shortLabel}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {getRoleMeta(role).description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchRole}
            className="flex min-h-[50px] w-full sm:w-auto shrink-0 items-center justify-center rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            Ganti Peran
          </button>
        </div>
      </section>

      {/* Install as Web APK (PWA) */}
      <PWAInstallCard />

      {/* Logo & Mother Photo Management */}
      <section aria-labelledby="profil-logo-heading" className="soft-card p-6">
        <h2 id="profil-logo-heading" className="text-lg font-extrabold text-slate-900">
          Foto Profil Ibu & Logo Aplikasi
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Mother Photo Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#F7F9FC] p-5">
            <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:gap-4 sm:text-left">
              <img
                src={activeAvatarUrl}
                alt={`Foto profil ${settings.contact.motherName}`}
                className="h-20 w-20 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md"
              />
              <div className="min-w-0">
                <p className="text-base font-extrabold text-slate-900">
                  {settings.contact.motherName || 'Ibu'}
                </p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {hasCustomPhoto ? 'Menggunakan foto pilihan sendiri' : 'Menggunakan foto bawaan'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {syncStatus === 'cloud'
                    ? 'Otomatis dipotong persegi & tersinkron ke Cloud (D1).'
                    : 'Otomatis dipotong persegi & tersimpan di cache lokal.'}
                </p>
              </div>
            </div>

            {!readOnly && (
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ganti Foto Ibu</span>
                </button>
                {hasCustomPhoto && (
                  <button
                    type="button"
                    onClick={handleResetPhoto}
                    className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Foto Awal</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                  aria-label="Pilih foto profil Ibu dari galeri atau kamera"
                />
              </div>
            )}

            {photoNotice && (
              <p role="status" className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoNotice}</span>
              </p>
            )}
            {photoError && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                {photoError}
              </p>
            )}
          </div>

          {/* App Logo Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#F7F9FC] p-5">
            <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:gap-4 sm:text-left">
              <img
                src={APP_LOGO_URL}
                alt="Logo resmi aplikasi Sahabat Sehat Ibu"
                className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-md"
              />
              <div className="min-w-0">
                <p className="text-base font-extrabold text-slate-900">Logo Sahabat Sehat Ibu</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  Ikon resmi aplikasi & Web APK
                </p>
                <p className="mt-1 text-xs text-slate-500 break-words">
                  Dipakai otomatis saat aplikasi dipasang ke layar utama HP.
                </p>
              </div>
            </div>

            <a
              href={APP_LOGO_URL}
              download="sahabat-sehat-ibu-logo.jpg"
              className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <Download className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
              <span>Unduh Logo Aplikasi</span>
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Dynamic Font Scaling */}
        <section aria-labelledby="tampilan-heading" className="soft-card p-6 lg:col-span-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <Type className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="tampilan-heading" className="text-lg font-extrabold text-slate-900">
                Pengaturan Tampilan (Ukuran Huruf)
              </h2>
              <p className="text-sm text-slate-600">
                {readOnly
                  ? 'Berlaku lokal di perangkat ini agar nyaman dibaca.'
                  : 'Perubahan langsung berlaku di semua halaman dan tersimpan otomatis.'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F9FC] p-5">
            <p className="text-xs font-bold text-slate-500">Pratinjau Teks Langsung</p>
            <p className="mt-2 font-extrabold leading-snug text-slate-900">
              Alhamdulillah gula darah Ibu bagus hari ini!
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Metformin 500 mg · 07:00 · 1 tablet sesudah makan.
            </p>
          </div>

          <div>
            <label htmlFor="settings-font-slider" className="block text-sm font-bold text-slate-800">
              Geser Ukuran Teks: {FONT_SCALE_OPTIONS[activeIdx]?.label} ({Math.round((FONT_SCALE_OPTIONS[activeIdx]?.scale ?? 1) * 100)}%)
            </label>
            <input
              id="settings-font-slider"
              type="range"
              min={0}
              max={FONT_SCALE_OPTIONS.length - 1}
              step={1}
              value={Math.max(0, activeIdx)}
              onChange={(e) => {
                const picked = FONT_SCALE_OPTIONS[Number(e.target.value)];
                if (picked) onChangeFontScale(picked.level);
              }}
              className="mt-3 h-3 w-full cursor-pointer appearance-none rounded-full bg-teal-100 accent-teal-700"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FONT_SCALE_OPTIONS.map((opt) => {
              const active = opt.level === settings.fontScale;
              return (
                <button
                  key={opt.level}
                  type="button"
                  onClick={() => onChangeFontScale(opt.level)}
                  aria-pressed={active}
                  className={`flex min-h-[64px] flex-col items-start justify-center rounded-2xl px-4 py-3 text-left transition-colors ${
                    active
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-[#F7F9FC] text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="text-base font-extrabold">{opt.label}</span>
                  <span className={`text-xs ${active ? 'text-teal-100' : 'text-slate-600'}`}>
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Reminders + Flutter APK Export */}
        <div className="space-y-6 lg:col-span-6">
          <section aria-labelledby="pengingat-heading" className="soft-card p-6 space-y-4">
            <h2 id="pengingat-heading" className="text-lg font-extrabold text-slate-900">
              Suara & Pengingat Harian
            </h2>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-[#F7F9FC] p-4">
              <div className="flex items-start gap-3 min-w-0">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-base font-bold text-slate-900">Suara Alarm Lembut</p>
                  <p className="text-xs text-slate-600">Tidak mengejutkan saat waktunya minum obat</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleAlarmSound}
                disabled={readOnly}
                aria-pressed={settings.alarmSoundEnabled}
                className={`min-h-[46px] w-full sm:w-auto shrink-0 rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap disabled:opacity-75 disabled:cursor-default ${
                  settings.alarmSoundEnabled
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {settings.alarmSoundEnabled ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-[#F7F9FC] p-4">
              <div className="flex items-start gap-3 min-w-0">
                <Droplets className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-base font-bold text-slate-900">Pengingat Minum Air Putih</p>
                  <p className="text-xs text-slate-600">Jeda setiap {waterIntervalHours} jam sekali</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleWaterReminder}
                disabled={readOnly}
                aria-pressed={settings.waterReminderEnabled}
                className={`min-h-[46px] w-full sm:w-auto shrink-0 rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap disabled:opacity-75 disabled:cursor-default ${
                  settings.waterReminderEnabled
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {settings.waterReminderEnabled ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeWaterInterval(2)}
                  disabled={readOnly}
                  aria-pressed={waterIntervalHours === 2}
                  className={`min-h-[46px] rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-75 disabled:cursor-default ${
                    waterIntervalHours === 2
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  Setiap 2 Jam
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWaterInterval(3)}
                  disabled={readOnly}
                  aria-pressed={waterIntervalHours === 3}
                  className={`min-h-[46px] rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-75 disabled:cursor-default ${
                    waterIntervalHours === 3
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  Setiap 3 Jam
                </button>
              </div>
              <button
                type="button"
                onClick={() => playGentleReminderChime()}
                className="flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-50 px-4 text-sm font-bold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Tes Bunyi</span>
              </button>
            </div>
          </section>

          <section aria-labelledby="tema-warna-heading" className="soft-card p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
                <Palette className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 id="tema-warna-heading" className="text-lg font-extrabold text-slate-900">
                  Tema Warna Tampilan
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {readOnly
                    ? 'Pilihan tema ini berlaku lokal di perangkat Anda.'
                    : 'Pilih nuansa warna yang paling nyaman untuk mata Ibu.'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {APP_THEMES.map((theme) => {
                const active = normalizeThemeId(settings.theme) === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChangeTheme(theme.id)}
                    aria-pressed={active}
                    className={`flex flex-col items-start rounded-2xl border-2 p-2.5 text-left transition-all ${
                      active
                        ? 'border-teal-700 bg-teal-50/70 shadow-sm'
                        : 'border-slate-200 bg-[#F7F9FC] hover:border-slate-300'
                    }`}
                  >
                    <div
                      className="mb-2 flex h-7 w-full items-center gap-1.5 rounded-lg border border-black/10 px-2"
                      style={{ backgroundColor: theme.canvasHex }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: theme.primaryHex }}
                      />
                      <span
                        className="h-3 flex-1 rounded"
                        style={{ backgroundColor: theme.accentHex }}
                      />
                    </div>
                    <span className="flex w-full items-center justify-between gap-1 text-xs font-extrabold leading-tight text-slate-900">
                      <span className="break-words">{theme.label}</span>
                      {active && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Emergency Contact Form */}
      <section aria-labelledby="kontak-darurat-heading" className="soft-card p-6">
        <h2 id="kontak-darurat-heading" className="text-lg font-extrabold text-slate-900">
          Kontak Keluarga & Dokter (Untuk SOS dan Laporan WhatsApp)
        </h2>
        <form onSubmit={handleSaveContacts} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="contact-mother" className="block text-sm font-bold text-slate-800">
              Nama Ibu
            </label>
            <input
              id="contact-mother"
              type="text"
              readOnly={readOnly}
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div>
            <label htmlFor="contact-child-name" className="block text-sm font-bold text-slate-800">
              Nama Anak / Keluarga
            </label>
            <input
              id="contact-child-name"
              type="text"
              readOnly={readOnly}
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div>
            <label htmlFor="contact-child-phone" className="block text-sm font-bold text-slate-800">
              Nomor WhatsApp / Telepon Anak
            </label>
            <input
              id="contact-child-phone"
              type="tel"
              readOnly={readOnly}
              value={childPhone}
              onChange={(e) => setChildPhone(e.target.value)}
              placeholder="081234567890"
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 font-mono text-base text-slate-900 tabular-nums ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div>
            <label htmlFor="contact-doctor-name" className="block text-sm font-bold text-slate-800">
              Nama Dokter (Opsional)
            </label>
            <input
              id="contact-doctor-name"
              type="text"
              readOnly={readOnly}
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div>
            <label htmlFor="contact-doctor-phone" className="block text-sm font-bold text-slate-800">
              Nomor Telepon Dokter (Opsional)
            </label>
            <input
              id="contact-doctor-phone"
              type="tel"
              readOnly={readOnly}
              value={doctorPhone}
              onChange={(e) => setDoctorPhone(e.target.value)}
              placeholder="081298765432"
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 font-mono text-base text-slate-900 tabular-nums ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div>
            <label htmlFor="contact-address" className="block text-sm font-bold text-slate-800">
              Alamat Rumah (Dikirim Saat SOS)
            </label>
            <input
              id="contact-address"
              type="text"
              readOnly={readOnly}
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              className={`mt-1.5 min-h-[54px] w-full rounded-2xl border border-slate-300 px-4 text-base text-slate-900 ${readOnly ? 'bg-[#F7F9FC]' : 'bg-white'}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 md:col-span-2 pt-2">
            {readOnly ? (
              <p className="text-sm font-semibold text-slate-600">
                Mode Monitoring hanya dapat melihat kontak. Untuk mengubah, ganti ke peran Ibu.
              </p>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="flex min-h-[56px] w-full sm:w-auto items-center justify-center rounded-2xl bg-teal-700 px-8 py-3 text-base font-extrabold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
                >
                  {savingContact ? 'Menyimpan...' : 'Simpan Kontak Darurat'}
                </button>

                {savedNotice && (
                  <p role="status" className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{savedNotice}</span>
                  </p>
                )}
              </>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
