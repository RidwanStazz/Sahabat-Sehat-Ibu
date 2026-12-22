import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMedicationChannel,
  buildMedicationNotifications,
  MEDICATION_ALARM_SOUND,
  MEDICATION_CHANNEL_ID,
  syncRemindersToAndroid,
} from './nativeReminder.js';

test('medication channel config uses obat_alarm_v2, high importance, and alarm_obat sound', () => {
  const channel = buildMedicationChannel();
  assert.equal(channel.id, 'obat_alarm_v2');
  assert.equal(channel.importance, 5);
  assert.equal(channel.sound, 'alarm_obat');
  assert.equal(channel.vibration, true);
  assert.equal(channel.visibility, 1);
});

test('buildMedicationNotifications includes channelId, sound, and handles midnight hour 00:xx', () => {
  const notifications = buildMedicationNotifications([
    {
      id: 10,
      name: 'Metformin',
      dosage: '500 mg',
      schedule_time: '00:15',
      meal_note: 'Sesudah makan',
      active: 1,
    },
    {
      id: 11,
      name: 'Vitamin D',
      dosage: '1000 IU',
      schedule_time: '08:00',
      meal_note: '',
      active: 0,
    },
  ]);

  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].id, 10);
  assert.equal(notifications[0].channelId, MEDICATION_CHANNEL_ID);
  assert.equal(notifications[0].sound, MEDICATION_ALARM_SOUND);
  assert.deepEqual(notifications[0].schedule.on, { hour: 0, minute: 15 });
  assert.equal(notifications[0].schedule.repeats, true);
  assert.equal(notifications[0].schedule.allowWhileIdle, true);
});

test('syncRemindersToAndroid creates channel before scheduling on native platform', async () => {
  const events: Array<{ op: string; payload?: unknown }> = [];
  const originalWindow = (globalThis as Record<string, unknown>).window;

  (globalThis as Record<string, unknown>).window = {
    Capacitor: {
      isNativePlatform: () => true,
      Plugins: {
        LocalNotifications: {
          requestPermissions: async () => {
            events.push({ op: 'requestPermissions' });
            return { display: 'granted' };
          },
          createChannel: async (channel: unknown) => {
            events.push({ op: 'createChannel', payload: channel });
          },
          getPending: async () => {
            events.push({ op: 'getPending' });
            return { notifications: [{ id: 99 }] };
          },
          cancel: async (args: unknown) => {
            events.push({ op: 'cancel', payload: args });
          },
          schedule: async (args: unknown) => {
            events.push({ op: 'schedule', payload: args });
          },
        },
      },
    },
  };

  try {
    await syncRemindersToAndroid([
      {
        id: 1,
        name: 'Amlodipine',
        dosage: '5 mg',
        schedule_time: '20:00',
        meal_note: 'Sesudah makan',
        active: 1,
      },
    ]);

    const ops = events.map((e) => e.op);
    assert.deepEqual(ops, ['requestPermissions', 'createChannel', 'getPending', 'cancel', 'schedule']);

    const channelPayload = events[1].payload as Record<string, unknown>;
    assert.equal(channelPayload.id, 'obat_alarm_v2');
    assert.equal(channelPayload.sound, 'alarm_obat');
    assert.equal(channelPayload.importance, 5);

    const schedulePayload = events[4].payload as { notifications: Array<Record<string, unknown>> };
    assert.equal(schedulePayload.notifications.length, 1);
    assert.equal(schedulePayload.notifications[0].channelId, 'obat_alarm_v2');
    assert.equal(schedulePayload.notifications[0].sound, 'alarm_obat');
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  }
});

test('syncRemindersToAndroid does nothing on non-native web browser', async () => {
  let called = false;
  const originalWindow = (globalThis as Record<string, unknown>).window;

  (globalThis as Record<string, unknown>).window = {
    Capacitor: {
      isNativePlatform: () => false,
      Plugins: {
        LocalNotifications: {
          requestPermissions: async () => {
            called = true;
            return { display: 'granted' };
          },
        },
      },
    },
  };

  try {
    await syncRemindersToAndroid([
      { id: 1, name: 'Metformin', dosage: '500 mg', schedule_time: '07:00', active: 1 },
    ]);
    assert.equal(called, false);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  }
});
