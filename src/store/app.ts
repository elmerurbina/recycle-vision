import { getLocales } from 'expo-localization';
import { openDatabaseAsync } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { ACHIEVEMENTS } from '../content';
import type { Database } from '../db/database';
import { transaction } from '../db/database';
import { migrate } from '../db/migrations';
import { defaultPreferences, preferencesRepo } from '../db/repositories';
import { seedContent } from '../db/seed';
import { errorCode, guarded, logError } from '../domain/errors';
import type { Language, Preferences } from '../domain/types';
import { translate, type StringKey } from '../i18n/strings';
import { eraseAllData } from '../services/activities';
import { listChallenges, syncProgress, type Rewards } from '../services/challenges';
import { planNotifications } from '../services/notificationPlan';
import { applyNotificationPlan } from '../services/notifications';

function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
}

interface AppState {
  db: Database | null;
  failed: boolean;
  preferences: Preferences;
  /** Goes up after every write, which makes mounted queries run again. */
  revision: number;
  message: string | null;
  start(): Promise<void>;
  setPreferences(change: Partial<Preferences>): Promise<void>;
  /** Runs a write, refreshes the screens, and announces rewards and errors. */
  perform(work: (db: Database) => Promise<Rewards | void>): Promise<boolean>;
  eraseEverything(): Promise<void>;
  notify(message: string | null): void;
}

export const useApp = create<AppState>((set, get) => {
  const t = (key: StringKey, params?: Record<string, string | number>) =>
    translate(get().preferences.language, key, params);

  async function refreshNotifications() {
    const { db, preferences } = get();
    if (!db) return;
    try {
      const now = new Date();
      const plan = planNotifications(preferences, await listChallenges(db, now), now);
      await applyNotificationPlan(plan, preferences.language);
    } catch (e) {
      logError(e);
      if (preferences.notificationsEnabled) set({ message: t('notifications_failed') });
    }
  }

  function announce({ challenges, achievements }: Rewards) {
    const { language } = get().preferences;
    const lines = [
      ...challenges.map((c) => t('challengeDone', { name: c.title[language], n: c.points })),
      ...ACHIEVEMENTS.filter((a) => achievements.includes(a.code)).map((a) =>
        t('achievementEarned', { name: a.title[language] }),
      ),
    ];
    if (lines.length) set({ message: lines.join('\n') });
  }

  return {
    db: null,
    failed: false,
    preferences: defaultPreferences(deviceLanguage()),
    revision: 0,
    message: null,

    async start() {
      set({ failed: false });
      try {
        await guarded('database_failed', async () => {
          const db: Database = await openDatabaseAsync('recyclevision.db');
          await migrate(db);
          await seedContent(db);
          await transaction(db, () => syncProgress(db, new Date()));
          const preferences = await preferencesRepo.load(db, defaultPreferences(deviceLanguage()));
          set({ db, preferences });
        });
        void refreshNotifications();
      } catch {
        set({ failed: true });
      }
    },

    async setPreferences(change) {
      const { db, preferences } = get();
      const next = { ...preferences, ...change };
      set({ preferences: next });
      if (!db) return;
      try {
        await guarded('database_failed', () => transaction(db, () => preferencesRepo.save(db, next)));
      } catch {
        set({ preferences, message: t('database_failed') });
      }
      void refreshNotifications();
    },

    async perform(work) {
      const { db } = get();
      if (!db) return false;
      try {
        const rewards = await guarded('database_failed', () => work(db));
        set((s) => ({ revision: s.revision + 1 }));
        if (rewards) announce(rewards);
        void refreshNotifications();
        return true;
      } catch (e) {
        set({ message: t(errorCode(e, 'database_failed')) });
        return false;
      }
    },

    async eraseEverything() {
      if (await get().perform(eraseAllData)) {
        set({ preferences: defaultPreferences(deviceLanguage()) });
        void refreshNotifications();
      }
    },

    notify: (message) => set({ message }),
  };
});

/** Reads from SQLite and reads again whenever something is written. `load` must be a stable function. */
export function useQuery<T>(load: (db: Database) => Promise<T>): T | undefined {
  const db = useApp((s) => s.db);
  const revision = useApp((s) => s.revision);
  const [data, setData] = useState<T>();
  useEffect(() => {
    if (!db) return;
    let current = true;
    guarded('database_failed', () => load(db)).then(
      (value) => current && setData(value),
      () => {
        const { notify, preferences } = useApp.getState();
        notify(translate(preferences.language, 'database_failed'));
      },
    );
    return () => {
      current = false;
    };
  }, [db, revision, load]);
  return data;
}

export function useLanguage(): Language {
  return useApp((s) => s.preferences.language);
}

export function useT() {
  const language = useLanguage();
  return (key: StringKey, params?: Record<string, string | number>) => translate(language, key, params);
}
