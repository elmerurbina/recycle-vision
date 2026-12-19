import { CHALLENGES } from '../content';
import { startOfDay, startOfWeek } from '../domain/dates';
import type { ChallengeView, Preferences } from '../domain/types';
import { translate } from '../i18n/strings';
import { pickDaily } from './challenges';

export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  /** Either repeats every day at a time, or fires once on a date. */
  when: { hour: number; minute: number } | { date: Date };
}

const CHALLENGE_HOUR = 9;
const INCOMPLETE_HOUR = 17;
const DAYS_AHEAD = 7;

function at(day: Date, hour: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
}

/**
 * Decides which local notifications should exist right now. It is recomputed
 * after every change, so finished challenges stop producing reminders.
 */
export function planNotifications(p: Preferences, challenges: ChallengeView[], now: Date): PlannedNotification[] {
  if (!p.notificationsEnabled) return [];
  const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate(p.language, key, params);
  const plan: PlannedNotification[] = [];

  if (p.notifyDaily) {
    const [hour, minute] = p.reminderTime.split(':').map(Number);
    plan.push({ id: 'daily', title: t('notifReminderTitle'), body: t('notifReminderBody'), when: { hour, minute } });
  }

  if (p.notifyChallenges) {
    const daily = CHALLENGES.filter((c) => c.active && c.frequency === 'daily');
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const date = at(startOfDay(now, i), CHALLENGE_HOUR);
      const challenge = pickDaily(daily, date)[0];
      if (!challenge || date <= now) continue;
      plan.push({
        id: `challenge-${i}`,
        title: t('notifChallengeTitle', { name: challenge.title[p.language] }),
        body: challenge.description[p.language],
        when: { date },
      });
    }
  }

  if (p.notifyIncomplete) {
    const sunday = at(startOfDay(startOfWeek(now), 6), INCOMPLETE_HOUR);
    const started = challenges.find((c) => c.frequency === 'weekly' && !c.completed && c.progress > 0);
    if (started && sunday > now) {
      plan.push({
        id: 'incomplete',
        title: t('notifIncompleteTitle'),
        body: t('notifIncompleteBody', {
          name: started.title[p.language],
          a: started.progress,
          b: started.target,
        }),
        when: { date: sunday },
      });
    }
  }
  return plan;
}
