import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { incrementZikirTotal, getZikirTotal } from './spiritualStats';

const DHIKR_NOTIFICATION_KEY = '@islamimate_dhikr_notification_enabled';
const DHIKR_CATEGORY_ID = 'dhikr_session';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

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

    if (finalStatus !== 'granted') {
      return false;
    }

    return true;
  } catch {
    return false;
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
      // Send an updated notification showing the new count
      await sendDhikrProgressNotification(newTotal, 1);
    } else if (actionId === 'dhikr_count_33') {
      const newTotal = await incrementZikirTotal(33);
      await sendDhikrCompletionNotification(newTotal);
    }
    // dhikr_dismiss or default tap - do nothing extra
  });
}

/**
 * Send a dhikr progress notification (after user taps +1)
 */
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
      trigger: null, // immediately
    });
  } catch {
    // Silent fail
  }
}

/**
 * Send a dhikr completion notification (after user completes 33)
 */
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
      trigger: null,
    });
  } catch {
    // Silent fail
  }
}

/**
 * Schedule a periodic dhikr reminder notification
 */
export async function scheduleDhikrReminder(): Promise<void> {
  try {
    // Cancel existing dhikr reminders first
    await cancelDhikrReminders();

    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    // Schedule morning dhikr reminder (9:00 AM)
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F4FF} Zikir Vakti',
        body: 'G\u00FCn\u00FC zikirle g\u00FCzellestirelim. Subhanallah, Elhamd\u00FClillah, Allahu Ekber...',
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
      },
    });

    // Schedule evening dhikr reminder (9:00 PM)
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u{1F319} Ak\u015Fam Zikri',
        body: 'Yatmadan \u00F6nce 33 kez Subhanallah, 33 kez Elhamd\u00FClillah, 33 kez Allahu Ekber...',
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
      },
    });

    await AsyncStorage.setItem(DHIKR_NOTIFICATION_KEY, 'true');
  } catch (error) {
    console.warn('Failed to schedule dhikr reminder:', error);
  }
}

/**
 * Cancel all dhikr reminder notifications
 */
export async function cancelDhikrReminders(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
      const data = notification.content.data as { type?: string } | undefined;
      if (data?.type === 'dhikr_reminder') {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
    await AsyncStorage.setItem(DHIKR_NOTIFICATION_KEY, 'false');
  } catch {
    // Silent fail
  }
}

/**
 * Send a quick dhikr notification with action buttons
 * Can be triggered from the app to start a dhikr session from notification shade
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
      trigger: null,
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

/**
 * Initialize the notification system
 */
export async function initializeNotifications(): Promise<void> {
  try {
    await registerDhikrNotificationCategory();

    // Set up Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('dhikr', {
        name: 'Zikir Bildirimleri',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 100, 50, 100],
        lightColor: '#1B6B4A',
        description: 'Zikir hat\u0131rlatmalar\u0131 ve h\u0131zl\u0131 zikir bildirimleri',
      });

      await Notifications.setNotificationChannelAsync('prayer', {
        name: 'Namaz Bildirimleri',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 100, 200],
        lightColor: '#C9A84C',
        description: 'Namaz vakti bildirimleri',
      });
    }
  } catch {
    // Silent fail
  }
}
