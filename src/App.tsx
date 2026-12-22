import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  Home,
  Pill,
  Settings,
} from 'lucide-react';
import {
  ActivitySeverity,
  AppTab,
  EmergencyContact,
  FontScaleLevel,
  GlucoseCategory,
  Medication,
  PersistedHealthState,
  SymptomType,
} from './types/health';
import {
  CATEGORY_LABELS,
  evaluateGlucose,
  getDateKey,
  getFontScaleValue,
  savePersistedState,
  SYMPTOM_META,
} from './utils/healthLogic';
import {
  appendActivity,
  createActivityEntry,
  loadHydratedState,
} from './utils/activityLogic';
import { HomeView } from './components/HomeView';
import { MedicationView } from './components/MedicationView';
import { GlucoseView } from './components/GlucoseView';
import { SettingsView } from './components/SettingsView';
import { SosModal } from './components/SosModal';
import { FontScaleModal } from './components/FontScaleModal';
import { FlutterCodeModal } from './components/FlutterCodeModal';
import { ActivityLogModal } from './components/ActivityLogModal';
import { APP_LOGO_URL } from './utils/imageHelper';
import {
  buildActivityPayload,
  buildAddMedicationPayload,
  buildGlucosePayload,
  buildMedicationTakenPayload,
  buildSosPayload,
  buildSymptomPayload,
  buildWaterPayload,
  CloudSyncStatus,
  fetchCloudHealth,
  fetchCloudMedications,
  mapHealthLogsToState,
  mapMedicationsToState,
  mergeCloudActivities,
  postCloudHealth,
  postCloudMedication,
} from './utils/cloudSync';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'obat', label: 'Obat', icon: Pill },
  { id: 'gula', label: 'Gula Darah', icon: Droplets },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<PersistedHealthState>(() => loadHydratedState());
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('syncing');
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [glucoseSubTab, setGlucoseSubTab] = useState<'cek' | 'riwayat'>('cek');
  const [sosOpen, setSosOpen] = useState(false);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [flutterModalOpen, setFlutterModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);

  const navigateToTab = (tab: AppTab, nextGlucoseSubTab?: 'cek' | 'riwayat') => {
    if (nextGlucoseSubTab) setGlucoseSubTab(nextGlucoseSubTab);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Sync dynamic font scaling CSS variable globally in real time
  useEffect(() => {
    const scale = getFontScaleValue(state.settings.fontScale);
    document.documentElement.style.setProperty('--font-scale', String(scale));
  }, [state.settings.fontScale]);

  // Persist cache fallback to localStorage on every update
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Hydrate primary health, water, symptoms, history, and medications from Cloudflare D1
  useEffect(() => {
    let active = true;
    (async () => {
      const [healthRows, medsResult] = await Promise.all([
        fetchCloudHealth(),
        fetchCloudMedications(),
      ]);
      if (!active) return;

      const connected = healthRows !== null || medsResult !== null;
      if (!connected) {
        setCloudStatus('offline');
        return;
      }

      setState((prev) => {
        const healthMapped = healthRows
          ? mapHealthLogsToState(healthRows, prev)
          : {
              records: prev.records,
              symptoms: prev.symptoms,
              water: prev.water,
              activities: prev.activities,
            };

        const medsMapped = medsResult
          ? mapMedicationsToState(medsResult.medications, medsResult.logs, prev.medications)
          : {
              medications: prev.medications,
              logActivities: [],
            };

        const hasHealthRows = Boolean(healthRows && healthRows.length > 0);
        const hasMedLogs = medsMapped.logActivities.length > 0;
        const activities =
          hasHealthRows || hasMedLogs
            ? mergeCloudActivities(
                hasHealthRows ? healthMapped.activities : [],
                medsMapped.logActivities,
                prev.activities,
              )
            : prev.activities;

        return {
          ...prev,
          records: healthMapped.records,
          symptoms: healthMapped.symptoms,
          water: healthMapped.water,
          medications: medsMapped.medications,
          activities,
        };
      });
      setCloudStatus('cloud');
    })();

    return () => {
      active = false;
    };
  }, []);

  // Close open dialogs on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSosOpen(false);
        setFontModalOpen(false);
        setFlutterModalOpen(false);
        setActivityModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const latestRecord = [...state.records].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  )[0];

  const latestSymptom = state.symptoms[0];
  const todayKeyNow = getDateKey();
  const todayActivityCount = state.activities.filter(
    (a) => getDateKey(new Date(a.timestamp)) === todayKeyNow,
  ).length;

  const handleOpenSos = () => {
    setSosOpen(true);
    setState((prev) => ({
      ...prev,
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'sos',
          title: 'Membuka Bantuan Darurat (SOS)',
          detail: 'Tercatat otomatis untuk pemantauan keluarga',
          severity: 'urgent',
        }),
      ),
    }));
    void postCloudHealth(buildSosPayload()).then((ok) => {
      if (ok) setCloudStatus('cloud');
      else setCloudStatus('offline');
    });
  };

  const handleLogManualActivity = (input: {
    title: string;
    detail?: string;
    severity: ActivitySeverity;
    timestamp: string;
  }) => {
    setState((prev) => ({
      ...prev,
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'aktivitas',
          title: input.title,
          detail: input.detail,
          severity: input.severity,
          timestamp: input.timestamp,
        }),
      ),
    }));
    void postCloudHealth(
      buildActivityPayload(input.title, input.detail, input.severity),
    ).then((ok) => {
      if (ok) setCloudStatus('cloud');
      else setCloudStatus('offline');
    });
  };

  const handleDeleteActivity = (id: string) => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== id),
    }));
  };

  const handleToggleMedication = (medId: string) => {
    const todayKey = getDateKey();
    const targetNow = state.medications.find((m) => m.id === medId);
    const nextValNow = targetNow ? !targetNow.takenDates[todayKey] : true;

    setState((prev) => {
      const target = prev.medications.find((m) => m.id === medId);
      const nextVal = target ? !target.takenDates[todayKey] : true;
      const entry = target
        ? createActivityEntry({
            type: 'obat',
            title: nextVal
              ? `Minum ${target.name} (${target.dose})`
              : `Batal centang ${target.name}`,
            detail: nextVal ? `Jadwal ${target.time} selesai diminum` : 'Status dikembalikan ke belum diminum',
            severity: nextVal ? 'ok' : 'info',
            meta: { medicationId: target.id },
          })
        : null;

      return {
        ...prev,
        medications: prev.medications.map((m) => {
          if (m.id !== medId) return m;
          return {
            ...m,
            takenDates: { ...m.takenDates, [todayKey]: nextVal },
          };
        }),
        activities: entry ? appendActivity(prev.activities, entry) : prev.activities,
      };
    });

    const payload = buildMedicationTakenPayload(medId, nextValNow);
    if (payload) {
      void postCloudMedication(payload).then((ok) => {
        if (ok) setCloudStatus('cloud');
        else setCloudStatus('offline');
      });
    }
  };

  const handleAddMedication = (med: Omit<Medication, 'id' | 'takenDates'>) => {
    const newMed: Medication = {
      ...med,
      id: `med-${Date.now()}`,
      takenDates: {},
    };
    setState((prev) => ({
      ...prev,
      medications: [...prev.medications, newMed],
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'obat',
          title: `Tambah jadwal obat: ${newMed.name}`,
          detail: `${newMed.dose} · Jam ${newMed.time}`,
          severity: 'info',
          meta: { medicationId: newMed.id },
        }),
      ),
    }));

    void postCloudMedication(buildAddMedicationPayload(med)).then(async (ok) => {
      if (!ok) {
        setCloudStatus('offline');
        return;
      }
      setCloudStatus('cloud');
      const medsResult = await fetchCloudMedications();
      if (!medsResult) return;
      setState((prev) => {
        const mapped = mapMedicationsToState(
          medsResult.medications,
          medsResult.logs,
          prev.medications,
        );
        return {
          ...prev,
          medications: mapped.medications,
        };
      });
    });
  };

  const handleUpdateMedication = (
    medId: string,
    med: Omit<Medication, 'id' | 'takenDates'>,
  ) => {
    setState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) =>
        m.id === medId ? { ...med, id: m.id, takenDates: m.takenDates } : m,
      ),
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'obat',
          title: `Ubah jadwal obat: ${med.name}`,
          detail: `${med.dose} · Jam ${med.time} · Pengingat ${med.enabled ? 'aktif' : 'mati'}`,
          severity: 'info',
          meta: { medicationId: medId },
        }),
      ),
    }));
  };

  const handleToggleMedicationReminder = (medId: string) => {
    setState((prev) => {
      const target = prev.medications.find((m) => m.id === medId);
      const nextEnabled = target ? !target.enabled : true;
      return {
        ...prev,
        medications: prev.medications.map((m) =>
          m.id === medId ? { ...m, enabled: !m.enabled } : m,
        ),
        activities: target
          ? appendActivity(
              prev.activities,
              createActivityEntry({
                type: 'obat',
                title: `${nextEnabled ? 'Aktifkan' : 'Matikan'} pengingat ${target.name}`,
                detail: `Jam ${target.time}`,
                severity: 'info',
                meta: { medicationId: medId },
              }),
            )
          : prev.activities,
      };
    });
  };

  const handleDeleteMedication = (medId: string) => {
    setState((prev) => {
      const target = prev.medications.find((m) => m.id === medId);
      return {
        ...prev,
        medications: prev.medications.filter((m) => m.id !== medId),
        activities: target
          ? appendActivity(
              prev.activities,
              createActivityEntry({
                type: 'obat',
                title: `Hapus jadwal obat: ${target.name}`,
                detail: `Jadwal jam ${target.time} dihapus`,
                severity: 'warn',
                meta: { medicationId: medId },
              }),
            )
          : prev.activities,
      };
    });
  };

  const handleAddGlucose = (value: number, category: GlucoseCategory, note?: string) => {
    const nowIso = new Date().toISOString();
    const newRec = {
      id: `rec-${Date.now()}`,
      value,
      category,
      timestamp: nowIso,
      note,
    };
    const ev = evaluateGlucose(value, category);
    setState((prev) => ({
      ...prev,
      records: [newRec, ...prev.records],
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'gula',
          title: `Cek gula darah ${value} mg/dL (${CATEGORY_LABELS[category]})`,
          detail: note ? `${ev.shortLabel} · ${note}` : ev.shortLabel,
          timestamp: nowIso,
          severity: ev.level === 'normal' ? 'ok' : ev.level === 'waspada' ? 'warn' : 'urgent',
          meta: {
            glucoseValue: value,
            glucoseLevel: ev.level,
            categoryLabel: CATEGORY_LABELS[category],
          },
        }),
      ),
    }));
    void postCloudHealth(buildGlucosePayload(value, category, note)).then((ok) => {
      if (ok) setCloudStatus('cloud');
      else setCloudStatus('offline');
    });
  };

  const handleDeleteGlucose = (id: string) => {
    setState((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== id),
    }));
  };

  const handleAddWaterGlass = () => {
    const todayKey = getDateKey();
    const baseNow = state.water.dateKey === todayKey ? state.water.glassesTaken : 0;
    const nextNow = Math.min(state.water.dailyGoal, baseNow + 1);
    const changedNow = nextNow !== baseNow;

    setState((prev) => {
      const baseCount = prev.water.dateKey === todayKey ? prev.water.glassesTaken : 0;
      const nextCount = Math.min(prev.water.dailyGoal, baseCount + 1);
      const changed = nextCount !== baseCount;
      return {
        ...prev,
        water: {
          ...prev.water,
          dateKey: todayKey,
          glassesTaken: nextCount,
          lastDrinkAt: new Date().toISOString(),
        },
        activities: changed
          ? appendActivity(
              prev.activities,
              createActivityEntry({
                type: 'air',
                title: `Minum air putih (${nextCount}/${prev.water.dailyGoal} gelas)`,
                detail: nextCount >= prev.water.dailyGoal ? 'Target harian tercapai!' : 'Tetap terhidrasi ya Bu',
                severity: nextCount >= prev.water.dailyGoal ? 'ok' : 'info',
                meta: { waterGlasses: nextCount },
              }),
            )
          : prev.activities,
      };
    });

    if (changedNow) {
      void postCloudHealth(buildWaterPayload(nextNow, state.water.dailyGoal)).then((ok) => {
        if (ok) setCloudStatus('cloud');
        else setCloudStatus('offline');
      });
    }
  };

  const handleRemoveWaterGlass = () => {
    const nextNow = Math.max(0, state.water.glassesTaken - 1);
    const changedNow = nextNow !== state.water.glassesTaken;

    setState((prev) => ({
      ...prev,
      water: {
        ...prev.water,
        glassesTaken: Math.max(0, prev.water.glassesTaken - 1),
      },
    }));

    if (changedNow) {
      void postCloudHealth(buildWaterPayload(nextNow, state.water.dailyGoal)).then((ok) => {
        if (ok) setCloudStatus('cloud');
        else setCloudStatus('offline');
      });
    }
  };

  const handleSelectSymptom = (symptom: SymptomType) => {
    const nowIso = new Date().toISOString();
    const meta = SYMPTOM_META[symptom];
    const entry = {
      id: `sym-${Date.now()}`,
      symptom,
      timestamp: nowIso,
    };
    setState((prev) => ({
      ...prev,
      symptoms: [entry, ...prev.symptoms].slice(0, 20),
      activities: appendActivity(
        prev.activities,
        createActivityEntry({
          type: 'gejala',
          title: `Merasa ${meta.label}`,
          detail: meta.advice,
          timestamp: nowIso,
          severity: meta.severity === 'urgent' ? 'urgent' : meta.severity === 'warn' ? 'warn' : 'ok',
          meta: { symptom },
        }),
      ),
    }));

    void postCloudHealth(buildSymptomPayload(symptom)).then((ok) => {
      if (ok) setCloudStatus('cloud');
      else setCloudStatus('offline');
    });
  };

  const handleChangeFontScale = (level: FontScaleLevel) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, fontScale: level },
    }));
  };

  const handleSaveContact = (contact: EmergencyContact) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, contact },
    }));
  };

  const handleToggleAlarmSound = () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, alarmSoundEnabled: !prev.settings.alarmSoundEnabled },
    }));
  };

  const handleToggleWaterReminder = () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, waterReminderEnabled: !prev.settings.waterReminderEnabled },
    }));
  };

  const handleChangeWaterInterval = (hours: 2 | 3) => {
    setState((prev) => ({
      ...prev,
      water: { ...prev.water, intervalHours: hours },
    }));
  };

  const handleChangeMotherPhoto = (dataUrl: string) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, motherPhotoDataUrl: dataUrl },
    }));
  };

  const handleResetMotherPhoto = () => {
    setState((prev) => {
      const nextSettings = { ...prev.settings };
      delete nextSettings.motherPhotoDataUrl;
      return {
        ...prev,
        settings: nextSettings,
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A]">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-[56px] lg:h-[68px] border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2.5 px-3 sm:gap-4 sm:px-4 lg:gap-8 lg:px-6">
          {/* Zone 1: Brand Logo & Title */}
          <button
            type="button"
            onClick={() => navigateToTab('beranda')}
            className="flex items-center gap-2 sm:gap-2.5 text-base sm:text-lg font-extrabold tracking-tight text-teal-800 whitespace-nowrap shrink-0"
          >
            <img
              src={APP_LOGO_URL}
              alt=""
              width={36}
              height={36}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-cover shadow-sm shrink-0"
            />
            <span>Sahabat Sehat Ibu</span>
          </button>

          {/* Zone 2: Desktop 4 single-line nav links */}
          <nav aria-label="Menu utama" className="hidden lg:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-bold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-teal-700 text-teal-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Emergency SOS) */}
          <button
            type="button"
            onClick={handleOpenSos}
            aria-label="Buka tombol darurat SOS"
            className="flex h-[40px] sm:h-[42px] lg:h-[46px] items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-red-700 px-2.5 sm:px-3.5 lg:px-5 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>SOS Darurat</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 lg:px-6 lg:pt-8 lg:pb-12">
        {activeTab === 'beranda' && (
          <HomeView
            motherName={state.settings.contact.motherName}
            motherPhotoUrl={state.settings.motherPhotoDataUrl}
            latestRecord={latestRecord}
            medications={state.medications}
            water={state.water}
            latestSymptom={latestSymptom}
            todayActivityCount={todayActivityCount}
            onChangeMotherPhoto={handleChangeMotherPhoto}
            onToggleMedication={handleToggleMedication}
            onAddWaterGlass={handleAddWaterGlass}
            onRemoveWaterGlass={handleRemoveWaterGlass}
            onSelectSymptom={handleSelectSymptom}
            onOpenGlucose={() => navigateToTab('gula', 'cek')}
            onOpenHistory={() => navigateToTab('gula', 'riwayat')}
            onOpenLogActivity={() => setActivityModalOpen(true)}
            onOpenMedications={() => navigateToTab('obat')}
            onOpenFontModal={() => setFontModalOpen(true)}
            onOpenSos={handleOpenSos}
            onOpenFlutterModal={() => setFlutterModalOpen(true)}
          />
        )}

        {activeTab === 'obat' && (
          <MedicationView
            medications={state.medications}
            onToggleMedication={handleToggleMedication}
            onToggleMedicationReminder={handleToggleMedicationReminder}
            onAddMedication={handleAddMedication}
            onUpdateMedication={handleUpdateMedication}
            onDeleteMedication={handleDeleteMedication}
          />
        )}

        {activeTab === 'gula' && (
          <GlucoseView
            records={state.records}
            medications={state.medications}
            activities={state.activities}
            contact={state.settings.contact}
            subTab={glucoseSubTab}
            onChangeSubTab={setGlucoseSubTab}
            onAddRecord={handleAddGlucose}
            onDeleteRecord={handleDeleteGlucose}
            onOpenLogActivity={() => setActivityModalOpen(true)}
            onDeleteActivity={handleDeleteActivity}
          />
        )}

        {activeTab === 'pengaturan' && (
          <SettingsView
            settings={state.settings}
            waterIntervalHours={state.water.intervalHours}
            onChangeFontScale={handleChangeFontScale}
            onToggleAlarmSound={handleToggleAlarmSound}
            onToggleWaterReminder={handleToggleWaterReminder}
            onChangeWaterInterval={handleChangeWaterInterval}
            onSaveContact={handleSaveContact}
            onChangeMotherPhoto={handleChangeMotherPhoto}
            onResetMotherPhoto={handleResetMotherPhoto}
            onOpenFlutterModal={() => setFlutterModalOpen(true)}
          />
        )}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden lg:block border-t border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 text-xs text-slate-600">
          <p>
            Sahabat Sehat Ibu ·{' '}
            {cloudStatus === 'cloud'
              ? 'Tersimpan di Cloud (D1)'
              : cloudStatus === 'syncing'
                ? 'Menyinkronkan ke Cloud (D1)...'
                : 'Data tersimpan lokal di perangkat Anda (offline)'}
          </p>
          <button
            type="button"
            onClick={() => setFlutterModalOpen(true)}
            className="font-bold text-teal-800 hover:underline whitespace-nowrap"
          >
            Lihat Kode Flutter & Panduan APK
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (max 4 tabs, compact <= 64px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-40 h-[64px] border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid h-full grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active ? 'text-teal-800' : 'text-slate-600'
                }`}
              >
                <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        contact={state.settings.contact}
        latestRecord={latestRecord}
      />

      <FontScaleModal
        open={fontModalOpen}
        onClose={() => setFontModalOpen(false)}
        currentLevel={state.settings.fontScale}
        onChangeLevel={handleChangeFontScale}
      />

      <FlutterCodeModal
        open={flutterModalOpen}
        onClose={() => setFlutterModalOpen(false)}
      />

      <ActivityLogModal
        open={activityModalOpen}
        onClose={() => setActivityModalOpen(false)}
        onSave={handleLogManualActivity}
      />
    </div>
  );
}
