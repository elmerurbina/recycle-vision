import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import type { ChallengeView } from '../domain/types';
import { reportChallengeDone } from '../services/activities';
import { useApp, useLanguage, useT } from '../store/app';
import { Body, Button, Card, ProgressBar } from './components';
import { useColors } from './theme';

export function ChallengeCard({ challenge: c }: { challenge: ChallengeView }) {
  const t = useT();
  const language = useLanguage();
  const colors = useColors();
  const perform = useApp((s) => s.perform);
  return (
    <Card>
      <View className="flex-row items-start gap-2">
        <Text className="flex-1 text-base font-bold text-ink">{c.title[language]}</Text>
        <Text className="text-sm font-semibold text-primary">{t('pointsN', { n: c.points })}</Text>
      </View>
      <Body muted>{c.description[language]}</Body>
      {c.completed ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
          <Text className="text-base font-semibold text-ink">{t('done')}</Text>
        </View>
      ) : c.rule.type === 'self_report' ? (
        <Button
          kind="secondary"
          icon="checkmark"
          label={t('markDone')}
          onPress={() => void perform((db) => reportChallengeDone(db, c.id))}
          testID={`done-${c.id}`}
        />
      ) : (
        <View className="gap-1">
          <ProgressBar value={c.progress} max={c.target} />
          <Text className="text-sm text-muted">{t('progressOf', { a: c.progress, b: c.target })}</Text>
        </View>
      )}
    </Card>
  );
}
