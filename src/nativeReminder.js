export async function syncRemindersToAndroid(medications) {
  const cap = window.Capacitor;
  const localNotif = cap?.Plugins?.LocalNotifications;
  if (!cap?.isNativePlatform?.() || !localNotif) return;

  const perm = await localNotif.requestPermissions();
  if (perm.display !== "granted") return;

  const active = (medications || []).filter((m) => m.active !== 0 && m.schedule_time);
  const notifications = active.map((m, idx) => {
    const [hour, minute] = String(m.schedule_time).split(":").map(Number);
    return {
      id: Number(m.id) || idx + 1,
      title: `Waktunya Minum Obat: ${m.name}`,
      body: `${m.dosage || "1 tablet"} ${m.meal_note ? `(${m.meal_note})` : ""}`.trim(),
      schedule: {
        on: { hour: hour || 8, minute: minute || 0 },
        repeats: true,
        allowWhileIdle: true,
      },
    };
  });

  const pending = await localNotif.getPending();
  if (pending.notifications?.length) {
    await localNotif.cancel({ notifications: pending.notifications });
  }
  if (notifications.length) {
    await localNotif.schedule({ notifications });
  }
}
