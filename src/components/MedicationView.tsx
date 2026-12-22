import { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  FlaskConical,
  Pencil,
  Pill,
  Plus,
  Syringe,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Medication, MedicationShape } from '../types/health';
import {
  formatRepeatDaysLabel,
  getDateKey,
  isMedicationScheduledOnDay,
  MEAL_TIMING_LABELS,
  PERIOD_LABELS,
  sortMedicationsByTime,
  SOUND_TONE_LABELS,
} from '../utils/healthLogic';
import { playGentleReminderChime } from '../utils/sound';
import { MedicationFormModal } from './MedicationFormModal';

interface MedicationViewProps {
  medications: Medication[];
  onToggleMedication: (medId: string) => void;
  onToggleMedicationReminder: (medId: string) => void;
  onAddMedication: (med: Omit<Medication, 'id' | 'takenDates'>) => void;
  onUpdateMedication: (medId: string, med: Omit<Medication, 'id' | 'takenDates'>) => void;
  onDeleteMedication: (medId: string) => void;
  readOnly?: boolean;
}

const SHAPE_LABELS: Record<MedicationShape, string> = {
  tablet: 'Tablet',
  kapsul: 'Kapsul',
  sirup: 'Sirup',
  suntik: 'Insulin / Suntik',
};

function MedicationIcon({
  shape,
  taken,
  enabled,
}: {
  shape: MedicationShape;
  taken: boolean;
  enabled: boolean;
}) {
  const colorClass = taken
    ? 'bg-teal-50 text-teal-700'
    : !enabled
      ? 'bg-slate-100 text-slate-500'
      : 'bg-amber-50 text-amber-700';
  return (
    <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${colorClass}`}>
      {shape === 'suntik' ? (
        <Syringe className="h-8 w-8" aria-hidden="true" />
      ) : shape === 'sirup' ? (
        <FlaskConical className="h-8 w-8" aria-hidden="true" />
      ) : (
        <Pill className="h-8 w-8" aria-hidden="true" />
      )}
    </div>
  );
}

export function MedicationView({
  medications,
  onToggleMedication,
  onToggleMedicationReminder,
  onAddMedication,
  onUpdateMedication,
  onDeleteMedication,
  readOnly = false,
}: MedicationViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const todayKey = getDateKey();
  const ordered = sortMedicationsByTime(medications);
  const activeReminderCount = ordered.filter((m) => m.enabled).length;

  const showToast = (message: string) => {
    setToastText(message);
    window.setTimeout(() => setToastText(null), 2600);
  };

  const openAddModal = () => {
    setModalMode('add');
    setEditingMed(null);
    setModalOpen(true);
  };

  const openEditModal = (med: Medication) => {
    setModalMode('edit');
    setEditingMed(med);
    setModalOpen(true);
  };

  const handleSaveModal = (
    data: Omit<Medication, 'id' | 'takenDates'>,
    existingId?: string,
  ) => {
    if (existingId) {
      onUpdateMedication(existingId, data);
      showToast(`Perubahan obat "${data.name}" berhasil disimpan.`);
    } else {
      onAddMedication(data);
      showToast(`Obat "${data.name}" berhasil ditambahkan.`);
    }
  };

  const handleConfirmDelete = (med: Medication) => {
    onDeleteMedication(med.id);
    setConfirmDeleteId(null);
    showToast(`Obat "${med.name}" telah dihapus.`);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Primary Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Daftar & Pengingat Obat</h1>
          <p className="mt-1 text-base text-slate-600 tabular-nums">
            {ordered.length} obat tersimpan · {activeReminderCount} pengingat aktif
            {readOnly && ' · Hanya Lihat'}
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={openAddModal}
            className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Tambah Obat</span>
          </button>
        )}
      </div>

      {toastText && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-3.5 text-sm font-bold text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}

      {/* Medication Cards */}
      {ordered.length === 0 ? (
        <div className="soft-card p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Pill className="h-8 w-8" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Belum ada jadwal obat</h2>
          <p className="mx-auto mt-2 max-w-md text-base text-slate-600">
            {readOnly
              ? 'Jadwal obat yang ditambahkan oleh Ibu akan tampil di halaman ini.'
              : 'Tambahkan nama obat, dosis, jam pengingat, hari ulangan, dan nada alarm lembut untuk setiap obat Ibu.'}
          </p>
          {!readOnly && (
            <button
              type="button"
              onClick={openAddModal}
              className="mt-6 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-base font-extrabold text-white hover:bg-teal-800 transition-colors"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Tambah Obat Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {ordered.map((med) => {
            const taken = Boolean(med.takenDates[todayKey]);
            const scheduledToday = isMedicationScheduledOnDay(med);
            const isDeleting = confirmDeleteId === med.id;
            const daysText = formatRepeatDaysLabel(med.repeatDays);
            const toneText = SOUND_TONE_LABELS[med.soundTone ?? 'lembut'];
            const offsetText =
              med.reminderOffsetMinutes > 0
                ? `${med.reminderOffsetMinutes} mnt sebelum`
                : 'Tepat waktu';

            return (
              <article key={med.id} className="soft-card flex flex-col justify-between p-5 md:p-6">
                <div>
                  {/* Top Info + Per-Med Alarm Toggle */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-4 min-w-0">
                      <MedicationIcon shape={med.shape} taken={taken} enabled={med.enabled} />
                      <div className="min-w-0">
                        <h2 className="text-xl font-extrabold text-slate-900 leading-snug">
                          {med.name}
                        </h2>
                        <p className="mt-1 text-base text-slate-700 tabular-nums">
                          <span className="font-mono font-bold text-slate-900">{med.time}</span>
                          <span aria-hidden="true"> · </span>
                          {PERIOD_LABELS[med.period]}
                          <span aria-hidden="true"> · </span>
                          {med.dose}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {MEAL_TIMING_LABELS[med.mealTiming]}
                          <span aria-hidden="true"> · </span>
                          {SHAPE_LABELS[med.shape]}
                        </p>
                      </div>
                    </div>

                    {readOnly ? (
                      <div
                        className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                          med.enabled
                            ? 'bg-amber-50 text-amber-900'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {med.enabled ? (
                          <>
                            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <BellOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Mati</span>
                          </>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleMedicationReminder(med.id)}
                        aria-label={`Pengingat ${med.name}, ${med.enabled ? 'aktif' : 'nonaktif'}`}
                        aria-pressed={med.enabled}
                        className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors whitespace-nowrap ${
                          med.enabled
                            ? 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {med.enabled ? (
                          <>
                            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <BellOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Mati</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Clean unboxed reminder metadata */}
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#F7F9FC] px-4 py-3 text-sm text-slate-700">
                    <p className="min-w-0 flex-1 leading-snug">
                      {daysText}
                      <span aria-hidden="true"> · </span>
                      {toneText}
                      <span aria-hidden="true"> · </span>
                      {offsetText}
                      {!scheduledToday && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-semibold text-slate-500">Bukan jadwal hari ini</span>
                        </>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => playGentleReminderChime(med.soundTone ?? 'lembut')}
                      aria-label={`Tes bunyi pengingat untuk ${med.name}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-800 hover:bg-amber-50 transition-colors"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 space-y-3">
                  {readOnly ? (
                    <div
                      className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold ${
                        taken
                          ? 'bg-teal-100 text-teal-900'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {taken ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>Sudah Diminum Hari Ini</span>
                        </>
                      ) : (
                        <span>Belum Diminum Hari Ini</span>
                      )}
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleMedication(med.id)}
                        aria-pressed={taken}
                        className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-extrabold transition-colors ${
                          taken
                            ? 'bg-teal-100 text-teal-900 hover:bg-teal-200'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        {taken ? (
                          <>
                            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                            <span>SUDAH DIMINUM HARI INI</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                            <span>TANDAI SUDAH MINUM</span>
                          </>
                        )}
                      </button>

                      {isDeleting ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-red-50 px-4 py-3">
                          <span className="text-sm font-bold text-red-900">Hapus obat ini?</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[42px] rounded-xl bg-white px-3.5 text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(med)}
                              className="min-h-[42px] rounded-xl bg-red-700 px-3.5 text-sm font-bold text-white hover:bg-red-800 transition-colors"
                            >
                              Ya, Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(med)}
                            aria-label={`Edit obat ${med.name}`}
                            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-200 transition-colors"
                          >
                            <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(med.id)}
                            aria-label={`Hapus obat ${med.name}`}
                            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!readOnly && (
        <MedicationFormModal
          open={modalOpen}
          mode={modalMode}
          initialMedication={editingMed}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveModal}
        />
      )}
    </div>
  );
}
