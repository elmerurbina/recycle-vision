import Constants from 'expo-constants';
import { Alert, Linking, Switch, Text, View } from 'react-native';

import modelInfo from '../../assets/model/model.json';
import { REGIONS } from '../content';
import { errorCode } from '../domain/errors';
import type { Preferences, ThemePreference } from '../domain/types';
import { deleteAllActivities } from '../services/activities';
import { exportData } from '../services/files';
import { requestNotificationPermission } from '../services/notifications';
import { useApp, useLanguage, useT } from '../store/app';
import { Body, Button, Card, Chip, Chips, Heading, Screen } from '../ui/components';
import { useColors } from '../ui/theme';

const APP_VERSION = Constants.expoConfig?.version ?? '';
const THEMES: ThemePreference[] = ['system', 'light', 'dark'];
const STEP_MINUTES = 30;

export function shiftTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (h * 60 + m + minutes + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function Toggle(props: { label: string; value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  const colors = useColors();
  return (
    <View className="min-h-[48px] flex-row items-center gap-3">
      <Text className="flex-1 text-base text-ink">{props.label}</Text>
      <Switch
        accessibilityLabel={props.label}
        value={props.value}
        onValueChange={props.onChange}
        trackColor={{ true: colors.primary, false: colors.muted }}
        thumbColor="#FFFFFF"
        testID={props.testID}
      />
    </View>
  );
}

export function SettingsScreen() {
  const t = useT();
  const language = useLanguage();
  const { preferences: p, setPreferences, perform, eraseEverything, notify, db } = useApp();
  const change = (c: Partial<Preferences>) => void setPreferences(c);

  async function toggleNotifications(on: boolean) {
    let allowed = false;
    try {
      allowed = on && (await requestNotificationPermission(p.language));
    } catch {
      notify(t('notifications_failed'));
      return;
    }
    await setPreferences({ notificationsEnabled: allowed });
    if (on && !allowed) {
      Alert.alert(t('notifications'), t('notificationsDenied'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('openSettings'), onPress: () => void Linking.openSettings() },
      ]);
    }
  }

  function ask(title: string, message: string, action: string, run: () => Promise<unknown>) {
    Alert.alert(title, message, [
      { text: t('cancel'), style: 'cancel' },
      { text: action, style: 'destructive', onPress: () => void run() },
    ]);
  }

  async function share() {
    if (!db) return;
    try {
      await exportData(db, APP_VERSION);
    } catch (e) {
      notify(t(errorCode(e, 'export_failed')));
    }
  }

  return (
    <Screen>
      <Card>
        <Heading>{t('language')}</Heading>
        <Chips label={t('language')}>
          <Chip label="Español" selected={p.language === 'es'} onPress={() => change({ language: 'es' })} testID="lang-es" />
          <Chip label="English" selected={p.language === 'en'} onPress={() => change({ language: 'en' })} testID="lang-en" />
        </Chips>
      </Card>
      <Card>
        <Heading>{t('theme')}</Heading>
        <Chips label={t('theme')}>
          {THEMES.map((theme) => (
            <Chip
              key={theme}
              label={t(theme)}
              selected={p.theme === theme}
              onPress={() => change({ theme })}
              testID={`theme-${theme}`}
            />
          ))}
        </Chips>
      </Card>
      <Card>
        <Heading>{t('region')}</Heading>
        <Chips label={t('region')}>
          {REGIONS.map((r) => (
            <Chip key={r.id} label={r.name[language]} selected={p.region === r.id} onPress={() => change({ region: r.id })} />
          ))}
        </Chips>
        <Body muted>{REGIONS.find((r) => r.id === p.region)?.description[language]}</Body>
      </Card>
      <Card>
        <Heading>{t('notifications')}</Heading>
        <Toggle
          label={t('enableNotifications')}
          value={p.notificationsEnabled}
          onChange={(v) => void toggleNotifications(v)}
          testID="notifications"
        />
        {p.notificationsEnabled && (
          <>
            <Toggle label={t('notifyDaily')} value={p.notifyDaily} onChange={(v) => change({ notifyDaily: v })} />
            {p.notifyDaily && (
              <View className="gap-2">
                <Text className="text-base text-ink">{`${t('reminderTime')}: ${p.reminderTime}`}</Text>
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Button
                      kind="secondary"
                      icon="remove"
                      label={t('earlier')}
                      onPress={() => change({ reminderTime: shiftTime(p.reminderTime, -STEP_MINUTES) })}
                    />
                  </View>
                  <View className="flex-1">
                    <Button
                      kind="secondary"
                      icon="add"
                      label={t('later')}
                      onPress={() => change({ reminderTime: shiftTime(p.reminderTime, STEP_MINUTES) })}
                    />
                  </View>
                </View>
              </View>
            )}
            <Toggle
              label={t('notifyChallenges')}
              value={p.notifyChallenges}
              onChange={(v) => change({ notifyChallenges: v })}
            />
            <Toggle
              label={t('notifyIncomplete')}
              value={p.notifyIncomplete}
              onChange={(v) => change({ notifyIncomplete: v })}
            />
          </>
        )}
      </Card>
      <Card>
        <Heading>{t('data')}</Heading>
        <Button kind="secondary" icon="share" label={t('exportData')} onPress={() => void share()} testID="export" />
        <Button
          kind="danger"
          icon="trash"
          label={t('deleteHistory')}
          onPress={() => ask(t('deleteHistory'), t('deleteHistoryMsg'), t('delete'), () => perform(deleteAllActivities))}
          testID="delete-history"
        />
        <Button
          kind="danger"
          icon="warning"
          label={t('eraseAll')}
          onPress={() => ask(t('eraseAll'), t('eraseAllMsg'), t('erase'), eraseEverything)}
          testID="erase-all"
        />
      </Card>
      <Card>
        <Heading>{t('privacy')}</Heading>
        <Body>{t('privacyText')}</Body>
      </Card>
      <Card>
        <Heading>{t('about')}</Heading>
        <Body>{t('aboutText')}</Body>
        <Body muted>{t('version', { v: APP_VERSION })}</Body>
        <Body muted>
          {t('modelInfo', {
            v: modelInfo.version,
            p: Math.round(modelInfo.metrics.precision * 100),
            r: Math.round(modelInfo.metrics.recall * 100),
          })}
        </Body>
        <Text className="text-sm text-muted">{t('credits')}</Text>
      </Card>
    </Screen>
  );
}
