import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { incrementZikirTotal, getZikirTotal } from './spiritualStats';
import { fetchUpcomingPrayerTimes } from './prayerTimes';
import { QURAN_VERSES } from '@/constants/islamicData';

const DHIKR_NOTIFICATION_KEY = '@nuryolu_dhikr_notification_enabled';
const NOTIFICATION_PROMPTED_KEY = '@nuryolu_notif_permission_prompted';
const SETTINGS_KEY = '@nuryolu_settings';
const SETTINGS_KEY_OLD = '@islamimate_settings';
const DHIKR_CATEGORY_ID = 'dhikr_session';

let syncInFlight: Promise<void> | null = null;

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Check if notification permission is already granted (without prompting)
 */
export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

async function cancelNotificationsByTypes(types: string[]): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      const data = notification.content.data as { type?: string } | undefined;
      if (data?.type && types.includes(data.type)) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
  } catch {
    // Silent fail
  }
}

/**
 * Register interactive notification categories for Dhikr
 */
export async function registerDhikrNotificationCategory(): Promise<void> {
  try {
    await Notifications.setNotificationCategoryAsync(DHIKR_CATEGORY_ID, [
      {
        identifier: 'dhikr_count_1',
        buttonTitle: '\u0627\u0644\u0644\u0647 +1',
        options: {
          isDestructive: false,
          isAuthenticationRequired: false,
        },
      },
      {
        identifier: 'dhikr_count_33',
        buttonTitle: '+33 Tamamla',
        options: {
          isDestructive: false,
          isAuthenticationRequired: false,
        },
      },
      {
        identifier: 'dhikr_dismiss',
        buttonTitle: 'Kapat',
        options: {
          isDestructive: false,
          isAuthenticationRequired: false,
        },
      },
    ]);
  } catch (error) {
    console.warn('Failed to register dhikr notification category:', error);
  }
}

/**
 * Handle dhikr notification action responses
 */
export function setupDhikrNotificationResponseHandler(): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const actionId = response.actionIdentifier;

    if (actionId === 'dhikr_count_1') {
      const newTotal = await incrementZikirTotal(1);
      await sendDhikrProgressNotification(newTotal, 1);
    } else if (actionId === 'dhikr_count_33') {
      const newTotal = await incrementZikirTotal(33);
      await sendDhikrCompletionNotification(newTotal);
    }
  });
}

async function sendDhikrProgressNotification(total: number, added: number): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u0633\u0628\u062d\u0627\u0646 \u0627\u0644\u0644\u0647 \u2022 Zikir Sayac\u0131',
        body: `+${added} eklendi! Toplam zikir: ${total.toLocaleString('tr-TR')} \u2022 Zikre devam etmek i\u00E7in dokunun`,
        data: { type: 'dhikr_progress' },
        categoryIdentifier: DHIKR_CATEGORY_ID,
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.HIGH,
        }),
      },
      trigger: { channelId: 'dhikr' },
    });
  } catch {
    // Silent fail
  }
}

async function sendDhikrCompletionNotification(total: number): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u2728 Ma\u015Fallah! 33 Zikir Tamamland\u0131',
        body: `Toplam zikir say\u0131n\u0131z: ${total.toLocaleString('tr-TR')}. Allah kabul etsin! \u{1F932}`,
        data: { type: 'dhikr_complete' },
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.HIGH,
        }),
      },
      trigger: { channelId: 'dhikr' },
    });
  } catch {
    // Silent fail
  }
}

/**
 * Schedule morning & evening dhikr reminder notifications
 */
export async function scheduleDhikrReminder(requestPermission = true): Promise<boolean> {
  try {
    const hasPermission = requestPermission
      ? await requestNotificationPermissions()
      : await hasNotificationPermission();
    if (!hasPermission) return false;

    await cancelNotificationsByTypes(['dhikr_reminder']);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F4FF} Zikir Vakti',
        body: 'G\u00FCn\u00FC zikirle g\u00FCzelle\u015Ftirelim. Subhanallah, Elhamd\u00FClillah, Allahu Ekber...',
        sound: 'default',
        data: { type: 'dhikr_reminder' },
        categoryIdentifier: DHIKR_CATEGORY_ID,
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 9,
        minute: 0,
        channelId: 'dhikr',
      },
    });

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F319} Ak\u015Fam Zikri',
        body: 'Yatmadan \u00F6nce 33 kez Subhanallah, 33 kez Elhamd\u00FClillah, 33 kez Allahu Ekber...',
        sound: 'default',
        data: { type: 'dhikr_reminder' },
        categoryIdentifier: DHIKR_CATEGORY_ID,
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 21,
        minute: 0,
        channelId: 'dhikr',
      },
    });

    await AsyncStorage.setItem(DHIKR_NOTIFICATION_KEY, 'true');
    return true;
  } catch (error) {
    console.warn('Failed to schedule dhikr reminder:', error);
    return false;
  }
}

export async function cancelDhikrReminders(): Promise<void> {
  await cancelNotificationsByTypes(['dhikr_reminder']);
  try {
    await AsyncStorage.setItem(DHIKR_NOTIFICATION_KEY, 'false');
  } catch {
    // Silent fail
  }
}

/**
 * Schedule the 5 daily prayer (Ezan) notifications for the next 7 days
 */
export async function scheduleAzanNotifications(requestPermission = false): Promise<boolean> {
  try {
    const hasPermission = requestPermission
      ? await requestNotificationPermissions()
      : await hasNotificationPermission();
    if (!hasPermission) return false;

    const upcoming = await fetchUpcomingPrayerTimes(7);
    await cancelNotificationsByTypes(['azan_reminder']);

    const nowMs = Date.now();
    const prayerSpecs = [
      { key: 'Sabah', title: '\u{1F305} Sabah Namaz\u0131 Vakti', getTime: (t: (typeof upcoming)[number]['times']) => t.Sabah },
      { key: 'Ogle', title: '\u{1F324}\uFE0F \u00D6\u011Fle Namaz\u0131 Vakti', getTime: (t: (typeof upcoming)[number]['times']) => t.Ogle },
      { key: 'Ikindi', title: '\u{1F31E} \u0130kindi Namaz\u0131 Vakti', getTime: (t: (typeof upcoming)[number]['times']) => t.Ikindi },
      { key: 'Aksam', title: '\u{1F307} Ak\u015Fam Namaz\u0131 Vakti', getTime: (t: (typeof upcoming)[number]['times']) => t.Aksam },
      { key: 'Yatsi', title: '\u{1F303} Yats\u0131 Namaz\u0131 Vakti', getTime: (t: (typeof upcoming)[number]['times']) => t.Yatsi },
    ];

    let scheduledCount = 0;
    for (const day of upcoming) {
      for (const spec of prayerSpecs) {
        const timeStr = spec.getTime(day.times);
        const [hour, minute] = timeStr.split(':').map(Number);
        if (Number.isNaN(hour) || Number.isNaN(minute)) continue;

        const fireDate = new Date(day.date);
        fireDate.setHours(hour, minute, 0, 0);

        if (fireDate.getTime() <= nowMs + 10_000) continue;

        const displayName =
          spec.key === 'Ogle'
            ? '\u00F6\u011Fle'
            : spec.key === 'Ikindi'
              ? 'ikindi'
              : spec.key === 'Aksam'
                ? 'ak\u015Fam'
                : spec.key === 'Yatsi'
                  ? 'yats\u0131'
                  : 'sabah';

        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: spec.title,
              body: `${day.times.city} i\u00E7in ${displayName} ezan\u0131 okunuyor (${timeStr}). Haydi namaza!`,
              sound: 'default',
              data: { type: 'azan_reminder', prayer: spec.key, city: day.times.city },
              ...(Platform.OS === 'android' && {
                priority: Notifications.AndroidNotificationPriority.MAX,
              }),
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: fireDate,
              channelId: 'prayer',
            },
          });
          scheduledCount++;
        } catch (err) {
          console.warn(`Failed to schedule ${spec.key} notification:`, err);
        }
      }
    }

    return scheduledCount > 0;
  } catch (error) {
    console.warn('Failed to schedule azan notifications:', error);
    return false;
  }
}

export async function getScheduledAzanCount(): Promise<number> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.filter((item) => {
      const data = item.content.data as { type?: string } | undefined;
      return data?.type === 'azan_reminder';
    }).length;
  } catch {
    return 0;
  }
}

export async function sendTestAzanNotification(): Promise<boolean> {
  try {
    await ensureNotificationChannels();
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F54C} Ezan Bildirim Testi',
        body: 'Bildirimler aktif! Namaz vakitlerinde ezan hat\u0131rlatmalar\u0131n\u0131z zaman\u0131nda gelecek.',
        sound: 'default',
        data: { type: 'azan_test' },
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.MAX,
        }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: 'prayer',
      },
    });
    return true;
  } catch (error) {
    console.warn('Failed to schedule test azan notification:', error);
    return false;
  }
}

export async function cancelAzanNotifications(): Promise<void> {
  await cancelNotificationsByTypes(['azan_reminder']);
}

/**
 * Schedule weekly Friday (Cuma) reminder at 10:30 AM (weekday: 6 = Friday, 1 = Sunday)
 */
export async function scheduleFridayReminder(requestPermission = false): Promise<boolean> {
  try {
    const hasPermission = requestPermission
      ? await requestNotificationPermissions()
      : await hasNotificationPermission();
    if (!hasPermission) return false;

    await cancelNotificationsByTypes(['friday_reminder']);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F54C} Hay\u0131rl\u0131 Cumalar!',
        body: 'Cuman\u0131z m\u00FCbarek olsun. Cuma namaz\u0131 vaktini unutmay\u0131n, sevdiklerinize Cuma mesaj\u0131 g\u00F6nderin.',
        sound: 'default',
        data: { type: 'friday_reminder' },
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.HIGH,
        }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 6,
        hour: 10,
        minute: 30,
        channelId: 'reminders',
      },
    });

    return true;
  } catch (error) {
    console.warn('Failed to schedule friday reminder:', error);
    return false;
  }
}

export async function cancelFridayReminder(): Promise<void> {
  await cancelNotificationsByTypes(['friday_reminder']);
}

/**
 * Schedule Daily Verse notifications at 08:30 AM for the next 10 days (exact Günün Ayeti each day)
 */
export async function scheduleDailyVerseNotifications(requestPermission = false): Promise<boolean> {
  try {
    const hasPermission = requestPermission
      ? await requestNotificationPermissions()
      : await hasNotificationPermission();
    if (!hasPermission) return false;

    await cancelNotificationsByTypes(['daily_verse']);

    const now = new Date();
    const nowMs = now.getTime();

    for (let offset = 0; offset < 10; offset++) {
      const fireDate = new Date(now);
      fireDate.setDate(now.getDate() + offset);
      fireDate.setHours(8, 30, 0, 0);

      if (fireDate.getTime() <= nowMs + 10_000) continue;

      const dayIndex =
        fireDate.getFullYear() * 366 + fireDate.getMonth() * 31 + fireDate.getDate();
      const verse = QURAN_VERSES[dayIndex % QURAN_VERSES.length];

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `\u{1F4D6} G\u00FCn\u00FCn Ayeti \u2022 ${verse.surah} ${verse.ayah}`,
          body: verse.turkish,
          sound: 'default',
          data: { type: 'daily_verse', verseId: verse.id },
          ...(Platform.OS === 'android' && {
            priority: Notifications.AndroidNotificationPriority.DEFAULT,
          }),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireDate,
          channelId: 'reminders',
        },
      });
    }

    return true;
  } catch (error) {
    console.warn('Failed to schedule daily verse notifications:', error);
    return false;
  }
}

export async function cancelDailyVerseNotifications(): Promise<void> {
  await cancelNotificationsByTypes(['daily_verse']);
}

/**
 * Sync all scheduled notifications with saved @nuryolu_settings
 */
export async function syncNotificationsWithSavedSettings(options?: {
  requestPermission?: boolean;
}): Promise<void> {
  if (syncInFlight) {
    return syncInFlight;
  }

  syncInFlight = (async () => {
    try {
      const requestPermission = options?.requestPermission ?? false;
      const permitted = requestPermission
        ? await requestNotificationPermissions()
        : await hasNotificationPermission();
      if (!permitted) return;

      let azanNotification = true;
      let fridayReminder = true;
      let dailyVerseNotification = true;
      let dhikrReminder = (await AsyncStorage.getItem(DHIKR_NOTIFICATION_KEY)) === 'true';

      let val = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
      if (val) {
        try {
          const saved = JSON.parse(val);
          if (typeof saved.azanNotification === 'boolean') {
            azanNotification = saved.azanNotification;
          }
          if (typeof saved.fridayReminder === 'boolean') {
            fridayReminder = saved.fridayReminder;
          }
          if (typeof saved.dailyVerseNotification === 'boolean') {
            dailyVerseNotification = saved.dailyVerseNotification;
          }
          if (typeof saved.dhikrReminder === 'boolean') {
            dhikrReminder = saved.dhikrReminder;
          }
        } catch {
          // Use defaults
        }
      }

      if (azanNotification) {
        await scheduleAzanNotifications(false);
      } else {
        await cancelAzanNotifications();
      }

      if (fridayReminder) {
        await scheduleFridayReminder(false);
      } else {
        await cancelFridayReminder();
      }

      if (dailyVerseNotification) {
        await scheduleDailyVerseNotifications(false);
      } else {
        await cancelDailyVerseNotifications();
      }

      if (dhikrReminder) {
        await scheduleDhikrReminder(false);
      } else {
        await cancelDhikrReminders();
      }
    } catch (error) {
      console.warn('Failed to sync notifications:', error);
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

/**
 * Send a quick dhikr notification with action buttons
 */
export async function sendQuickDhikrNotification(): Promise<void> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    const total = await getZikirTotal();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F4FF} H\u0131zl\u0131 Zikir',
        body: `Toplam: ${total.toLocaleString('tr-TR')} \u2022 Bildirimin \u00FCzerinden zikir \u00E7ekebilirsiniz`,
        data: { type: 'dhikr_quick' },
        categoryIdentifier: DHIKR_CATEGORY_ID,
        sticky: Platform.OS === 'android',
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.HIGH,
        }),
      },
      trigger: { channelId: 'dhikr' },
    });
  } catch {
    // Silent fail
  }
}

/**
 * Check if dhikr reminders are enabled
 */
export async function isDhikrReminderEnabled(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(DHIKR_NOTIFICATION_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('dhikr', {
    name: 'Zikir Bildirimleri',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 100, 50, 100],
    lightColor: '#1B6B4A',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    description: 'Zikir hat\u0131rlatmalar\u0131 ve h\u0131zl\u0131 zikir bildirimleri',
  });

  await Notifications.setNotificationChannelAsync('prayer', {
    name: 'Ezan ve Namaz Vakitleri',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 200, 100, 200],
    lightColor: '#C9A84C',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    description: 'G\u00FCnl\u00FCk namaz vakti ve ezan bildirimleri',
  });

  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Cuma ve G\u00FCnl\u00FCk Ayet',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
    lightColor: '#1B6B4A',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    description: 'Cuma hat\u0131rlat\u0131c\u0131s\u0131 ve g\u00FCnl\u00FCk ayet bildirimleri',
  });
}

/**
 * Initialize the notification system (channels, categories, first-launch permission prompt, and sync)
 */
export async function initializeNotifications(): Promise<void> {
  try {
    await registerDhikrNotificationCategory();
    await ensureNotificationChannels();

    // On Android 13+, POST_NOTIFICATIONS is denied by default on fresh installs.
    // Prompt automatically once on first launch if reminders/azan are enabled.
    let shouldRequestPermission = false;
    try {
      const perm = await Notifications.getPermissionsAsync();
      if (perm.status !== 'granted' && perm.canAskAgain) {
        const alreadyPrompted = await AsyncStorage.getItem(NOTIFICATION_PROMPTED_KEY);
        if (alreadyPrompted !== 'true') {
          let wantsNotifications = true;
          let val = await AsyncStorage.getItem(SETTINGS_KEY);
          if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
          if (val) {
            try {
              const saved = JSON.parse(val);
              wantsNotifications =
                saved.azanNotification !== false ||
                saved.fridayReminder !== false ||
                saved.dailyVerseNotification !== false ||
                saved.dhikrReminder === true;
            } catch {
              wantsNotifications = true;
            }
          }
          if (wantsNotifications) {
            shouldRequestPermission = true;
            await AsyncStorage.setItem(NOTIFICATION_PROMPTED_KEY, 'true');
          }
        }
      }
    } catch {
      // Fall back to non-prompting sync
    }

    await syncNotificationsWithSavedSettings({ requestPermission: shouldRequestPermission });
  } catch {
    // Silent fail
  }
}
