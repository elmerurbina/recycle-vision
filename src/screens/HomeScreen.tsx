import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { activityRepo } from '../db/repositories';
import { listChallenges } from '../services/challenges';
import { getStatistics } from '../services/statistics';
import { useQuery, useT } from '../store/app';
import { ActivityRow } from '../ui/ActivityRow';
import { ChallengeCard } from '../ui/ChallengeCard';
import { Body, Button, Card, Heading, Screen, Stat } from '../ui/components';

export function HomeScreen() {
  const t = useT();
  const navigation = useNavigation();
  const stats = useQuery(getStatistics);
  const recent = useQuery(useCallback((db) => activityRepo.list(db, 3), []));
  const challenges = useQuery(useCallback((db) => listChallenges(db, new Date()), []));
  const today = challenges?.find((c) => c.frequency === 'daily' && !c.completed) ?? challenges?.[0];

  return (
    <Screen>
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink">
          {t('welcome')}
        </Text>
        <Body muted>{t('welcomeSub')}</Body>
      </View>
      <Button
        label={t('scanNow')}
        icon="camera"
        onPress={() => navigation.navigate('Tabs', { screen: 'Scan' })}
        testID="home-scan"
      />
      <View className="flex-row gap-3">
        <Stat value={stats?.total} label={t('identified')} />
        <Stat value={stats?.completedChallenges} label={t('completed')} />
        <Stat value={stats?.points} label={t('points')} />
      </View>
      {today && (
        <View className="gap-2">
          <Heading>{t('todayChallenge')}</Heading>
          <ChallengeCard challenge={today} />
        </View>
      )}
      <View className="gap-2">
        <Heading>{t('recent')}</Heading>
        <Card>
          {recent?.length === 0 && <Body muted>{t('noActivity')}</Body>}
          {recent?.map((a) => (
            <ActivityRow key={a.id} activity={a} />
          ))}
          {!!recent?.length && (
            <Button kind="secondary" label={t('seeAll')} onPress={() => navigation.navigate('History')} />
          )}
        </Card>
      </View>
      <Button
        kind="secondary"
        icon="book"
        label={t('openGuide')}
        onPress={() => navigation.navigate('Tabs', { screen: 'Guide' })}
      />
    </Screen>
  );
}
