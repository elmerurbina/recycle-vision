import * as Notifications from 'expo-notifications';

import { translate } from '../i18n/strings';
import type { Language } from '../domain/types';
import type { PlannedNotification } from './notificationPlan';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Asks only when the user turns reminders on. Android 13+ needs the channel to exist first. */
export async function requestNotificationPermission(language: Language): Promise<boolean> {
  await createChannel(language);
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return current.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false;
}

async function createChannel(language: Language): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: translate(language, 'channelName'),
    // eslint-disable-next-line import/namespace -- exported through a type-only re-export the rule cannot follow
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

let queue: Promise<void> = Promise.resolve();

/** Replaces everything scheduled. Calls run in order, so a stale plan never wins. */
export function applyNotificationPlan(plan: PlannedNotification[], language: Language): Promise<void> {
  const run = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (plan.length === 0) return;
    await createChannel(language);
    for (const { id, title, body, when } of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title, body },
        trigger:
          'date' in when
            ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when.date, channelId: CHANNEL }
            : { type: Notifications.SchedulableTriggerInputTypes.DAILY, ...when, channelId: CHANNEL },
      });
    }
  });
  queue = run.catch(() => undefined);
  return run;
}
