// Android Capacitor notification channel & alarm configuration.
// Copy `public/alarm_obat.wav` to `android/app/src/main/res/raw/alarm_obat.wav`
// so Android plays the custom senior-friendly chime on channel `obat_alarm_v2`.
export const MEDICATION_CHANNEL_ID = "obat_alarm_v2";
export const MEDICATION_ALARM_SOUND = "alarm_obat";

export function buildMedicationChannel() {
  return {
    id: MEDICATION_CHANNEL_ID,
    name: "Pengingat Minum Obat",
    description: "Alarm pengingat jadwal minum obat harian Ibu",
    importance: 5, // High importance: heads-up banner + sound on Android 8+
    visibility: 1, // Public: visible on lock screen
    sound: MEDICATION_ALARM_SOUND,
    vibration: true,
    lights: true,
    lightColor: "#0F766E",
  };
}

export function buildMedicationNotifications(medications) {
  const active = (medications || []).filter((m) => m.active !== 0 && m.schedule_time);
  return active.map((m, idx) => {
    const [rawHour, rawMinute] = String(m.schedule_time).split(":").map(Number);
    const hour = Number.isFinite(rawHour) && rawHour >= 0 && rawHour <= 23 ? rawHour : 8;
    const minute = Number.isFinite(rawMinute) && rawMinute >= 0 && rawMinute <= 59 ? rawMinute : 0;

    return {
      id: Number(m.id) || idx + 1,
      title: `Waktunya Minum Obat: ${m.name}`,
      body: `${m.dosage || "1 tablet"} ${m.meal_note ? `(${m.meal_note})` : ""}`.trim(),
      channelId: MEDICATION_CHANNEL_ID,
      sound: MEDICATION_ALARM_SOUND,
      schedule: {
        on: { hour, minute },
        repeats: true,
        allowWhileIdle: true,
      },
    };
  });
}

export async function syncRemindersToAndroid(medications) {
  const cap = window.Capacitor;
  const localNotif = cap?.Plugins?.LocalNotifications;
  if (!cap?.isNativePlatform?.() || !localNotif) return;

  const perm = await localNotif.requestPermissions();
  if (perm.display !== "granted") return;

  // Ensure high-importance medication alarm channel exists before scheduling
  if (typeof localNotif.createChannel === "function") {
    try {
      await localNotif.createChannel(buildMedicationChannel());
    } catch {
      // Ignore on platforms where channels are unsupported or already fixed
    }
  }

  const notifications = buildMedicationNotifications(medications);

  const pending = await localNotif.getPending();
  if (pending.notifications?.length) {
    await localNotif.cancel({ notifications: pending.notifications });
  }
  if (notifications.length) {
    await localNotif.schedule({ notifications });
  }
}
