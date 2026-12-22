import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  Eye,
  Home,
  Pill,
  Settings,
} from 'lucide-react';
import {
  ActivitySeverity,
  AppTab,
  AppThemeId,
  EmergencyContact,
  FontScaleLevel,
  GlucoseCategory,
  Medication,
  PersistedHealthState,
  SymptomType,
  UserRole,
} from './types/health';
import {
  CATEGORY_LABELS,
  evaluateGlucose,
  getDateKey,
  getFontScaleValue,
  MEAL_TIMING_LABELS,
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
import { ThemeModal } from './components/ThemeModal';
import { ActivityLogModal } from './components/ActivityLogModal';
import { RoleSelectorScreen } from './components/RoleSelectorScreen';
import { OfflineIndicator, PWAInstallPromptStrip } from './components/PWAInstallBanner';
import { APP_LOGO_URL } from './utils/imageHelper';
import { applyThemeToDocument } from './utils/theme';
import { canEditHealthData, loadStoredRole, saveStoredRole } from './utils/role';
import { syncRemindersToAndroid } from './nativeReminder';
import {
  applyCloudSettingsToState,
  buildActivityPayload,
  buildAddMedicationPayload,
  buildCloudSettingsPayload,
  buildGlucosePayload,
  buildMedicationTakenPayload,
  buildSosPayload,
  buildSymptomPayload,
  buildUpdateMedicationPayload,
  buildWaterPayload,
  CloudSettingsDocument,
  CloudSyncStatus,
  createEmptyClinicalState,
  deleteCloudHealth,
  deleteCloudMedication,
  enqueueOfflineMutation,
  extractD1HealthLogId,
  fetchCloudHealth,
  fetchCloudMedications,
  fetchCloudSettings,
  flushOfflineQueue,
  loadOfflineQueue,
  loadSettingsOnly,
  mapHealthLogsToState,
  mapMedicationsToState,
  mergeCloudActivities,
  parseD1NumericId,
  postCloudHealth,
  postCloudMedication,
  postCloudSettings,
  putCloudMedication,
  saveOfflineQueue,
} from './utils/cloudSync';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'obat', label: 'Obat', icon: Pill },
  { id: 'gula', label: 'Gula Darah', icon: Droplets },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

function toAndroidReminderPayload(meds: Medication[]) {
  return meds.map((m) => ({
    id: m.id,
    name: m.name,
    dosage: m.dose,
    schedule_time: m.time,
    meal_note: MEAL_TIMING_LABELS[m.mealTiming] || '',
    active: m.enabled ? 1 : 0,
  }));
}

export default function App() {
  const [role, setRole] = useState<UserRole | null>(() => loadStoredRole());
  const [showRolePicker, setShowRolePicker] = useState(false);
  const roleRef = useRef<UserRole | null>(role);
  roleRef.current = role;
  const isReadOnly = role === 'monitoring';

  const [state, setState] = useState<PersistedHealthState>(() =>
    createEmptyClinicalState(loadSettingsOnly()),
  );
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('syncing');
  const [pendingCount, setPendingCount] = useState<number>(() => loadOfflineQueue().length);
  const hydratedRef = useRef(false);
  const medicationsRef = useRef<Medication[]>(state.medications);
  medicationsRef.current = state.medications;
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [glucoseSubTab, setGlucoseSubTab] = useState<'cek' | 'riwayat'>('cek');
  const [sosOpen, setSosOpen] = useState(false);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);

  const handleSelectRole = (nextRole: UserRole) => {
    saveStoredRole(nextRole);
    roleRef.current = nextRole;
    setRole(nextRole);
    setShowRolePicker(false);
    setActivityModalOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (nextRole === 'ibu') {
      void syncRemindersToAndroid(toAndroidReminderPayload(medicationsRef.current));
    }
  };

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

  // Apply selected color theme globally and keep PWA status bar color in sync
  useEffect(() => {
    applyThemeToDocument(state.settings.theme);
  }, [state.settings.theme]);

  // Persist localStorage cache ONLY after initial sync resolves so empty mount state never wipes offline cache
  useEffect(() => {
    if (!hydratedRef.current) return;
    savePersistedState(state);
  }, [state]);

  // Apply authoritative D1 snapshot (clinical data + cross-device settings)
  const applyD1Snapshot = useCallback(
    (
      healthRows: Awaited<ReturnType<typeof fetchCloudHealth>>,
      medsResult: Awaited<ReturnType<typeof fetchCloudMedications>>,
      settingsResult?: Awaited<ReturnType<typeof fetchCloudSettings>>,
    ) => {
      const cloudDoc: CloudSettingsDocument | null = settingsResult?.settings ?? null;
      setState((prev) => {
        const healthMapped =
          healthRows !== null
            ? mapHealthLogsToState(healthRows, {
                dailyGoal: prev.water.dailyGoal,
                intervalHours: cloudDoc?.waterIntervalHours ?? prev.water.intervalHours,
              })
            : {
                records: prev.records,
                symptoms: prev.symptoms,
                water: prev.water,
                activities: [],
              };

        const medsMapped =
          medsResult !== null
            ? mapMedicationsToState(
                medsResult.medications,
                medsResult.logs,
                prev.medications,
                cloudDoc?.medicationPrefs,
              )
            : {
                medications: prev.medications,
                logActivities: [],
              };

        const nextActivities =
          healthRows !== null || medsResult !== null
            ? mergeCloudActivities(
                healthRows !== null ? healthMapped.activities : [],
                medsResult !== null ? medsMapped.logActivities : [],
              )
            : prev.activities;

        const baseNext: PersistedHealthState = {
          ...prev,
          records: healthMapped.records,
          symptoms: healthMapped.symptoms,
          water: healthMapped.water,
          medications: medsMapped.medications,
          activities: nextActivities,
        };

        return cloudDoc ? applyCloudSettingsToState(baseNext, cloudDoc) : baseNext;
      });
    },
    [],
  );

  // Refresh authoritative data from Cloudflare D1 (always GET fresh data)
  const refreshFromCloud = useCallback(async (): Promise<boolean> => {
    const [healthRows, medsResult, settingsResult] = await Promise.all([
      fetchCloudHealth(),
      fetchCloudMedications(),
      fetchCloudSettings(),
    ]);
    if (healthRows === null && medsResult === null && settingsResult === null) {
      return false;
    }
    applyD1Snapshot(healthRows, medsResult, settingsResult);
    if (medsResult !== null && canEditHealthData(roleRef.current)) {
      const mapped = mapMedicationsToState(
        medsResult.medications,
        medsResult.logs,
        medicationsRef.current,
        settingsResult?.settings?.medicationPrefs,
      );
      await syncRemindersToAndroid(toAndroidReminderPayload(mapped.medications));
    }
    return true;
  }, [applyD1Snapshot]);

  // On mount, always fetch latest data & settings from D1; replay queued offline writes if online
  useEffect(() => {
    let active = true;
    (async () => {
      const [initialHealth, initialMeds, initialSettings] = await Promise.all([
        fetchCloudHealth(),
        fetchCloudMedications(),
        fetchCloudSettings(),
      ]);
      if (!active) return;

      const connected =
        initialHealth !== null || initialMeds !== null || initialSettings !== null;
      if (!connected) {
        const cached = loadHydratedState();
        setState((prev) => ({
          ...cached,
          settings: prev.settings,
        }));
        setPendingCount(loadOfflineQueue().length);
        setCloudStatus('offline');
        hydratedRef.current = true;
        if (canEditHealthData(roleRef.current)) {
          await syncRemindersToAndroid(toAndroidReminderPayload(cached.medications));
        }
        return;
      }

      const queued = loadOfflineQueue();
      if (queued.length > 0 && canEditHealthData(roleRef.current)) {
        const flushResult = await flushOfflineQueue(queued);
        if (!active) return;
        saveOfflineQueue(flushResult.remaining);
        setPendingCount(flushResult.remaining.length);
        if (flushResult.flushedCount > 0) {
          await refreshFromCloud();
        } else {
          applyD1Snapshot(initialHealth, initialMeds, initialSettings);
          if (initialMeds !== null && canEditHealthData(roleRef.current)) {
            const mapped = mapMedicationsToState(
              initialMeds.medications,
              initialMeds.logs,
              [],
              initialSettings?.settings?.medicationPrefs,
            );
            await syncRemindersToAndroid(toAndroidReminderPayload(mapped.medications));
          }
        }
        setCloudStatus(flushResult.hadError ? 'offline' : 'cloud');
      } else {
        applyD1Snapshot(initialHealth, initialMeds, initialSettings);
        if (initialMeds !== null && canEditHealthData(roleRef.current)) {
          const mapped = mapMedicationsToState(
            initialMeds.medications,
            initialMeds.logs,
            [],
            initialSettings?.settings?.medicationPrefs,
          );
          await syncRemindersToAndroid(toAndroidReminderPayload(mapped.medications));
        }
        setPendingCount(canEditHealthData(roleRef.current) ? 0 : queued.length);
        setCloudStatus('cloud');
      }
      hydratedRef.current = true;
    })();

    return () => {
      active = false;
    };
  }, [applyD1Snapshot, refreshFromCloud]);

  // Close open dialogs on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSosOpen(false);
        setFontModalOpen(false);
        setThemeModalOpen(false);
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

  const queueOffline = (
    mutation: Parameters<typeof enqueueOfflineMutation>[0],
  ) => {
    const nextQueue = enqueueOfflineMutation(mutation);
    setPendingCount(nextQueue.length);
    setCloudStatus('offline');
  };

  const handleOpenSos = () => {
    setSosOpen(true);
    if (!canEditHealthData(roleRef.current)) return;
    const payload = buildSosPayload();
    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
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
    })();
  };

  const handleLogManualActivity = (input: {
    title: string;
    detail?: string;
    severity: ActivitySeverity;
    timestamp: string;
  }) => {
    if (!canEditHealthData(roleRef.current)) return;
    const payload = buildActivityPayload(input.title, input.detail, input.severity);
    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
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
    })();
  };

  const handleDeleteActivity = (id: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const d1Id = extractD1HealthLogId(id);
    if (d1Id !== null) {
      void (async () => {
        const ok = await deleteCloudHealth(d1Id);
        if (ok) {
          setCloudStatus('cloud');
          await refreshFromCloud();
          return;
        }
        queueOffline({
          endpoint: '/api/health',
          method: 'DELETE',
          queryId: d1Id,
        });
        setState((prev) => ({
          ...prev,
          activities: prev.activities.filter((a) => a.id !== id),
        }));
      })();
      return;
    }

    setState((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== id),
    }));
  };

  const handleToggleMedication = (medId: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const todayKey = getDateKey();
    const targetNow = state.medications.find((m) => m.id === medId);
    const nextValNow = targetNow ? !targetNow.takenDates[todayKey] : true;
    const payload = buildMedicationTakenPayload(medId, nextValNow);

    const applyLocalToggle = () => {
      setState((prev) => {
        const target = prev.medications.find((m) => m.id === medId);
        const nextVal = target ? !target.takenDates[todayKey] : true;
        const entry = target
          ? createActivityEntry({
              type: 'obat',
              title: nextVal
                ? `Minum ${target.name} (${target.dose})`
                : `Batal centang ${target.name}`,
              detail: nextVal
                ? `Jadwal ${target.time} selesai diminum`
                : 'Status dikembalikan ke belum diminum',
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
    };

    if (!payload) {
      applyLocalToggle();
      return;
    }

    void (async () => {
      const ok = await postCloudMedication(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/medications',
        method: 'POST',
        body: payload,
      });
      applyLocalToggle();
    })();
  };

  const handleAddMedication = (med: Omit<Medication, 'id' | 'takenDates'>) => {
    if (!canEditHealthData(roleRef.current)) return;
    const payload = buildAddMedicationPayload(med);
    void (async () => {
      const ok = await postCloudMedication(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/medications',
        method: 'POST',
        body: payload,
      });
      const newMed: Medication = {
        ...med,
        id: `med-${Date.now()}`,
        takenDates: {},
      };
      const nextMeds = [...state.medications, newMed];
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
      await syncRemindersToAndroid(toAndroidReminderPayload(nextMeds));
    })();
  };

  const handleUpdateMedication = (
    medId: string,
    med: Omit<Medication, 'id' | 'takenDates'>,
  ) => {
    if (!canEditHealthData(roleRef.current)) return;
    const applyLocalUpdate = () => {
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

    const payload = buildUpdateMedicationPayload(medId, med);
    if (!payload) {
      applyLocalUpdate();
      return;
    }

    void (async () => {
      const ok = await putCloudMedication(payload);
      if (ok) {
        const updatedMeds = state.medications.map((m) =>
          m.id === medId ? { ...med, id: m.id, takenDates: m.takenDates } : m,
        );
        const doc = buildCloudSettingsPayload(
          state.settings,
          state.water.intervalHours,
          updatedMeds,
        );
        const settingsOk = await postCloudSettings(doc);
        if (!settingsOk) {
          queueOffline({
            endpoint: '/api/settings',
            method: 'POST',
            body: doc as unknown as Record<string, unknown>,
          });
        }
        setState((prev) => ({
          ...prev,
          medications: prev.medications.map((m) =>
            m.id === medId ? { ...med, id: m.id, takenDates: m.takenDates } : m,
          ),
        }));
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/medications',
        method: 'PUT',
        body: payload,
      });
      applyLocalUpdate();
      const nextMedsOffline = state.medications.map((m) =>
        m.id === medId ? { ...med, id: m.id, takenDates: m.takenDates } : m,
      );
      await syncRemindersToAndroid(toAndroidReminderPayload(nextMedsOffline));
    })();
  };

  const handleToggleMedicationReminder = (medId: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const nextMeds = state.medications.map((m) =>
      m.id === medId ? { ...m, enabled: !m.enabled } : m,
    );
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
    void (async () => {
      await syncRemindersToAndroid(toAndroidReminderPayload(nextMeds));
      const doc = buildCloudSettingsPayload(state.settings, state.water.intervalHours, nextMeds);
      const ok = await postCloudSettings(doc);
      if (ok) setCloudStatus('cloud');
      else
        queueOffline({
          endpoint: '/api/settings',
          method: 'POST',
          body: doc as unknown as Record<string, unknown>,
        });
    })();
  };

  const handleDeleteMedication = (medId: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const applyLocalDelete = () => {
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

    const numericId = parseD1NumericId(medId);
    if (numericId === null) {
      applyLocalDelete();
      const nextMeds = state.medications.filter((m) => m.id !== medId);
      void syncRemindersToAndroid(toAndroidReminderPayload(nextMeds));
      return;
    }

    void (async () => {
      const ok = await deleteCloudMedication(numericId);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/medications',
        method: 'DELETE',
        queryId: numericId,
      });
      applyLocalDelete();
      const nextMeds = state.medications.filter((m) => m.id !== medId);
      await syncRemindersToAndroid(toAndroidReminderPayload(nextMeds));
    })();
  };

  const handleAddGlucose = (value: number, category: GlucoseCategory, note?: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const payload = buildGlucosePayload(value, category, note);
    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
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
    })();
  };

  const handleDeleteGlucose = (id: string) => {
    if (!canEditHealthData(roleRef.current)) return;
    const d1Id = extractD1HealthLogId(id);
    if (d1Id !== null) {
      void (async () => {
        const ok = await deleteCloudHealth(d1Id);
        if (ok) {
          setCloudStatus('cloud');
          await refreshFromCloud();
          return;
        }
        queueOffline({
          endpoint: '/api/health',
          method: 'DELETE',
          queryId: d1Id,
        });
        setState((prev) => ({
          ...prev,
          records: prev.records.filter((r) => r.id !== id),
          activities: prev.activities.filter((a) => a.id !== `d1-health-${d1Id}`),
        }));
      })();
      return;
    }

    setState((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== id),
    }));
  };

  const handleAddWaterGlass = () => {
    if (!canEditHealthData(roleRef.current)) return;
    const todayKey = getDateKey();
    const baseNow = state.water.dateKey === todayKey ? state.water.glassesTaken : 0;
    const nextNow = Math.min(state.water.dailyGoal, baseNow + 1);
    if (nextNow === baseNow) return;
    const payload = buildWaterPayload(nextNow, state.water.dailyGoal);

    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
      setState((prev) => ({
        ...prev,
        water: {
          ...prev.water,
          dateKey: todayKey,
          glassesTaken: nextNow,
          lastDrinkAt: new Date().toISOString(),
        },
        activities: appendActivity(
          prev.activities,
          createActivityEntry({
            type: 'air',
            title: `Minum air putih (${nextNow}/${prev.water.dailyGoal} gelas)`,
            detail:
              nextNow >= prev.water.dailyGoal
                ? 'Target harian tercapai!'
                : 'Tetap terhidrasi ya Bu',
            severity: nextNow >= prev.water.dailyGoal ? 'ok' : 'info',
            meta: { waterGlasses: nextNow },
          }),
        ),
      }));
    })();
  };

  const handleRemoveWaterGlass = () => {
    if (!canEditHealthData(roleRef.current)) return;
    const nextNow = Math.max(0, state.water.glassesTaken - 1);
    if (nextNow === state.water.glassesTaken) return;
    const payload = buildWaterPayload(nextNow, state.water.dailyGoal);

    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
      setState((prev) => ({
        ...prev,
        water: {
          ...prev.water,
          glassesTaken: nextNow,
        },
      }));
    })();
  };

  const handleSelectSymptom = (symptom: SymptomType) => {
    if (!canEditHealthData(roleRef.current)) return;
    const payload = buildSymptomPayload(symptom);
    void (async () => {
      const ok = await postCloudHealth(payload);
      if (ok) {
        setCloudStatus('cloud');
        await refreshFromCloud();
        return;
      }
      queueOffline({
        endpoint: '/api/health',
        method: 'POST',
        body: payload as unknown as Record<string, unknown>,
      });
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
    })();
  };

  const syncSettingsToCloud = async (
    nextSettings: PersistedHealthState['settings'],
    nextWaterIntervalHours: 2 | 3,
    nextMeds: PersistedHealthState['medications'] = state.medications,
  ): Promise<boolean> => {
    const doc = buildCloudSettingsPayload(nextSettings, nextWaterIntervalHours, nextMeds);
    const ok = await postCloudSettings(doc);
    if (ok) {
      setCloudStatus('cloud');
      return true;
    }
    queueOffline({
      endpoint: '/api/settings',
      method: 'POST',
      body: doc as unknown as Record<string, unknown>,
    });
    return false;
  };

  const handleChangeFontScale = (level: FontScaleLevel) => {
    const nextSettings = { ...state.settings, fontScale: level };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, fontScale: level },
    }));
    if (canEditHealthData(roleRef.current)) {
      void syncSettingsToCloud(nextSettings, state.water.intervalHours);
    }
  };

  const handleChangeTheme = (theme: AppThemeId) => {
    const nextSettings = { ...state.settings, theme };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
    if (canEditHealthData(roleRef.current)) {
      void syncSettingsToCloud(nextSettings, state.water.intervalHours);
    }
  };

  const handleSaveContact = async (contact: EmergencyContact): Promise<boolean> => {
    if (!canEditHealthData(roleRef.current)) return false;
    const nextSettings = { ...state.settings, contact };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, contact },
    }));
    return syncSettingsToCloud(nextSettings, state.water.intervalHours);
  };

  const handleToggleAlarmSound = () => {
    if (!canEditHealthData(roleRef.current)) return;
    const nextSettings = {
      ...state.settings,
      alarmSoundEnabled: !state.settings.alarmSoundEnabled,
    };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, alarmSoundEnabled: !prev.settings.alarmSoundEnabled },
    }));
    void syncSettingsToCloud(nextSettings, state.water.intervalHours);
  };

  const handleToggleWaterReminder = () => {
    if (!canEditHealthData(roleRef.current)) return;
    const nextSettings = {
      ...state.settings,
      waterReminderEnabled: !state.settings.waterReminderEnabled,
    };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, waterReminderEnabled: !prev.settings.waterReminderEnabled },
    }));
    void syncSettingsToCloud(nextSettings, state.water.intervalHours);
  };

  const handleChangeWaterInterval = (hours: 2 | 3) => {
    if (!canEditHealthData(roleRef.current)) return;
    setState((prev) => ({
      ...prev,
      water: { ...prev.water, intervalHours: hours },
    }));
    void syncSettingsToCloud(state.settings, hours);
  };

  const handleChangeMotherPhoto = async (dataUrl: string): Promise<boolean> => {
    if (!canEditHealthData(roleRef.current)) return false;
    const nextSettings = { ...state.settings, motherPhotoDataUrl: dataUrl };
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, motherPhotoDataUrl: dataUrl },
    }));
    return syncSettingsToCloud(nextSettings, state.water.intervalHours);
  };

  const handleResetMotherPhoto = async (): Promise<boolean> => {
    if (!canEditHealthData(roleRef.current)) return false;
    const nextSettings = { ...state.settings };
    delete nextSettings.motherPhotoDataUrl;
    setState((prev) => {
      const updated = { ...prev.settings };
      delete updated.motherPhotoDataUrl;
      return {
        ...prev,
        settings: updated,
      };
    });
    return syncSettingsToCloud(nextSettings, state.water.intervalHours);
  };

  if (role === null || showRolePicker) {
    return (
      <RoleSelectorScreen
        currentRole={role}
        onSelectRole={handleSelectRole}
        onCancel={role ? () => setShowRolePicker(false) : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A]">
      {/* Solid top strip covering Android status bar (safe-area-inset-top) */}
      <div
        aria-hidden="true"
        data-testid="status-bar-strip"
        className="status-bar-strip fixed top-0 left-0 right-0 z-50 h-[env(safe-area-inset-top,0px)] pointer-events-none"
      />

      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white pt-[env(safe-area-inset-top,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mx-auto flex h-[56px] lg:h-[68px] max-w-6xl items-center justify-between gap-[8px] px-[12px] sm:gap-4 sm:px-4 lg:gap-8 lg:px-6">
          {/* Zone 1: Brand Logo & Title (pixel-anchored on mobile so Ekstra Besar font scale never pushes SOS off-screen) */}
          <button
            type="button"
            onClick={() => navigateToTab('beranda')}
            className="flex min-w-0 items-center gap-[8px] text-[15px] leading-none lg:text-[18px] font-extrabold tracking-tight text-teal-800 whitespace-nowrap"
          >
            <img
              src={APP_LOGO_URL}
              alt=""
              width={36}
              height={36}
              className="h-[30px] w-[30px] lg:h-[36px] lg:w-[36px] rounded-xl object-cover shadow-sm shrink-0"
            />
            <span className="truncate">Sahabat Sehat Ibu</span>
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
                  className={`py-1.5 text-[14px] font-bold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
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
            className="flex h-[38px] lg:h-[46px] items-center justify-center gap-[5px] rounded-xl bg-red-700 px-[10px] lg:px-[20px] text-[12px] lg:text-[14px] font-extrabold text-white shadow-sm hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="h-[14px] w-[14px] lg:h-[16px] lg:w-[16px] shrink-0" aria-hidden="true" />
            <span>SOS Darurat</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-8 lg:px-6 lg:pt-8 lg:pb-12">
        {isReadOnly && (
          <div
            role="status"
            data-testid="monitoring-banner"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/90 px-4 py-3 text-teal-950"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Eye className="h-5 w-5 shrink-0 text-teal-800" aria-hidden="true" />
              <p className="text-sm font-bold leading-snug">
                Mode Monitoring (Hanya Lihat) — Data tidak dapat diubah.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRolePicker(true)}
              className="min-h-[38px] shrink-0 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-teal-800 shadow-xs hover:bg-teal-100/60 transition-colors whitespace-nowrap"
            >
              Ganti Peran
            </button>
          </div>
        )}
        <PWAInstallPromptStrip />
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
            currentTheme={state.settings.theme}
            onOpenThemeModal={() => setThemeModalOpen(true)}
            readOnly={isReadOnly}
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
            readOnly={isReadOnly}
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
            readOnly={isReadOnly}
          />
        )}

        {activeTab === 'pengaturan' && (
          <SettingsView
            settings={state.settings}
            waterIntervalHours={state.water.intervalHours}
            syncStatus={cloudStatus}
            onChangeFontScale={handleChangeFontScale}
            onToggleAlarmSound={handleToggleAlarmSound}
            onToggleWaterReminder={handleToggleWaterReminder}
            onChangeWaterInterval={handleChangeWaterInterval}
            onSaveContact={handleSaveContact}
            onChangeMotherPhoto={handleChangeMotherPhoto}
            onResetMotherPhoto={handleResetMotherPhoto}
            onChangeTheme={handleChangeTheme}
            role={role}
            readOnly={isReadOnly}
            onSwitchRole={() => setShowRolePicker(true)}
          />
        )}
      </main>

      {/* Footer with honest Cloud D1 sync status (visible on desktop & mobile above bottom nav) */}
      <footer className="border-t border-slate-200/70 bg-white pb-[calc(64px+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-xs text-slate-600 lg:px-6 lg:py-5">
          <p>
            Sahabat Sehat Ibu ·{' '}
            {cloudStatus === 'cloud'
              ? 'Cloud D1 Terhubung'
              : cloudStatus === 'syncing'
                ? 'Menghubungkan ke Cloud D1...'
                : pendingCount > 0
                  ? `Mode Offline (Cache Lokal) · ${pendingCount} menunggu sinkron`
                  : 'Mode Offline (Cache Lokal)'}
          </p>
          <button
            type="button"
            onClick={() => setThemeModalOpen(true)}
            className="font-bold text-teal-800 hover:underline whitespace-nowrap"
          >
            Ganti Tema Tampilan
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (max 4 tabs, compact <= 64px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] backdrop-blur-md lg:hidden"
      >
        <div className="grid h-[64px] grid-cols-4 items-center">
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

      <ThemeModal
        open={themeModalOpen}
        currentTheme={state.settings.theme}
        onSelectTheme={handleChangeTheme}
        onClose={() => setThemeModalOpen(false)}
      />

      {!isReadOnly && (
        <ActivityLogModal
          open={activityModalOpen}
          onClose={() => setActivityModalOpen(false)}
          onSave={handleLogManualActivity}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
