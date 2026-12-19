import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';

import { ACHIEVEMENTS } from '../content';
import { achievementRepo, activityRepo } from '../db/repositories';
import { MATERIALS, type ChallengeView, type WasteActivity } from '../domain/types';
import { deleteActivity } from '../services/activities';
import { listChallenges } from '../services/challenges';
import { getStatistics, type PeriodSummary } from '../services/statistics';
import { useApp, useLanguage, useQuery, useT } from '../store/app';
import { ActivityRow } from '../ui/ActivityRow';
import { ChallengeCard } from '../ui/ChallengeCard';
import { Body, Button, Card, Heading, Loading, ProgressBar, Row, Screen, Stat } from '../ui/components';
import { MATERIAL_STYLE, useColors, type IconName } from '../ui/theme';

function Achievements() {
  const t = useT();
  const language = useLanguage();
  const colors = useColors();
  const earned = useQuery(achievementRepo.list);
  return (
    <Card>
      <Heading>{t('achievements')}</Heading>
      {ACHIEVEMENTS.map((a) => {
        const at = earned?.find((e) => e.code === a.code)?.earnedAt;
        const status = at
          ? t('earnedOn', { d: new Date(at).toLocaleDateString(language, { dateStyle: 'medium' }) })
          : t('locked');
        return (
          <Row
            key={a.code}
            left={
              <View
                className={`h-11 w-11 items-center justify-center rounded-full ${at ? 'bg-primary' : 'border border-line'}`}
              >
                <Ionicons
                  name={(at ? a.icon : 'lock-closed') as IconName}
                  size={22}
                  color={at ? colors.onPrimary : colors.muted}
                />
              </View>
            }
            title={a.title[language]}
            subtitle={`${a.description[language]} ${status}`}
          />
        );
      })}
    </Card>
  );
}

const FREQUENCIES: ChallengeView['frequency'][] = ['daily', 'weekly', 'permanent'];

export function ChallengesScreen() {
  const t = useT();
  const challenges = useQuery(useCallback((db) => listChallenges(db, new Date()), []));
  const stats = useQuery(getStatistics);
  if (!challenges) return <Loading />;
  return (
    <Screen>
      <View className="flex-row gap-3">
        <Stat value={stats?.points} label={t('points')} />
        <Stat value={stats?.completedChallenges} label={t('completed')} />
      </View>
      <Body muted>{t('honesty')}</Body>
      {FREQUENCIES.map((f) => (
        <View key={f} className="gap-2">
          <Heading>{t(f)}</Heading>
          {challenges
            .filter((c) => c.frequency === f)
            .sort((a, b) => Number(a.completed) - Number(b.completed))
            .map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
        </View>
      ))}
      <Achievements />
    </Screen>
  );
}

const BAR_HEIGHT = 80;

/** Every bar carries its number, so the chart also works without seeing heights. */
function Summary({ title, summary, weekly }: { title: string; summary: PeriodSummary; weekly: boolean }) {
  const t = useT();
  const language = useLanguage();
  const max = Math.max(1, ...summary.buckets.map((b) => b.count));
  return (
    <Card>
      <View className="flex-row items-end justify-between">
        <Heading>{title}</Heading>
        <Text className="text-2xl font-bold text-ink">{summary.total}</Text>
      </View>
      <View className="flex-row items-end gap-2">
        {summary.buckets.map(({ start, count }) => {
          const label = weekly
            ? start.toLocaleDateString(language, { weekday: 'short' })
            : start.toLocaleDateString(language, { day: 'numeric', month: 'short' });
          return (
            <View key={start.getTime()} accessible accessibilityLabel={`${label}: ${count}`} className="flex-1 items-center">
              <Text className="text-sm text-ink">{count}</Text>
              <View className="w-full rounded-t-md bg-primary" style={{ height: 2 + (count / max) * BAR_HEIGHT }} />
              <Text className="text-xs text-muted" numberOfLines={1}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
      <Text className="text-sm text-muted">{t('previousPeriod', { n: summary.previousTotal })}</Text>
    </Card>
  );
}

export function ProgressScreen() {
  const t = useT();
  const navigation = useNavigation();
  const stats = useQuery(getStatistics);
  if (!stats) return <Loading />;
  return (
    <Screen>
      <View className="flex-row gap-3">
        <Stat value={stats.total} label={t('totalItems')} />
        <Stat value={stats.completedChallenges} label={t('completed')} />
        <Stat value={stats.points} label={t('points')} />
      </View>
      <Card>
        <Heading>{t('byCategory')}</Heading>
        {MATERIALS.map((m) => (
          <View key={m} className="gap-1">
            <View className="flex-row items-center gap-2">
              <Ionicons name={MATERIAL_STYLE[m].icon} size={18} color={MATERIAL_STYLE[m].color} />
              <Text className="flex-1 text-base text-ink">{t(m)}</Text>
              <Text className="text-base font-semibold text-ink">{stats.byMaterial[m]}</Text>
            </View>
            <ProgressBar value={stats.byMaterial[m]} max={stats.total} color={MATERIAL_STYLE[m].color} />
          </View>
        ))}
      </Card>
      <Summary title={t('thisWeek')} summary={stats.week} weekly />
      <Summary title={t('thisMonth')} summary={stats.month} weekly={false} />
      <Button
        kind="secondary"
        icon="time"
        label={t('history')}
        onPress={() => navigation.navigate('History')}
        testID="open-history"
      />
      <Achievements />
    </Screen>
  );
}

export function HistoryScreen() {
  const t = useT();
  const colors = useColors();
  const perform = useApp((s) => s.perform);
  const activities = useQuery(activityRepo.list as (db: Parameters<typeof activityRepo.list>[0]) => Promise<WasteActivity[]>);

  function askDelete(id: string) {
    Alert.alert(t('deleteOne'), t('deleteOneMsg'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => void perform((db) => deleteActivity(db, id)) },
    ]);
  }

  if (!activities) return <Loading />;
  return (
    <FlatList
      className="flex-1 bg-bg"
      contentContainerStyle={{ padding: 16, gap: 12 }}
      data={activities}
      keyExtractor={(a) => a.id}
      ListEmptyComponent={<Body muted>{t('noActivity')}</Body>}
      renderItem={({ item }) => (
        <Card>
          <ActivityRow
            activity={item}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('delete')}
                onPress={() => askDelete(item.id)}
                className="h-12 w-12 items-center justify-center"
                testID="delete-activity"
              >
                <Ionicons name="trash" size={22} color={colors.danger} />
              </Pressable>
            }
          />
        </Card>
      )}
    />
  );
}
