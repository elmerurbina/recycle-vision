import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApp, useT } from '../store/app';
import { Button, Chip, Chips, Screen } from '../ui/components';
import { useColors } from '../ui/theme';

const POINTS = [
  ['camera', 'onboardScan'],
  ['book', 'onboardLearn'],
  ['lock-closed', 'onboardPrivacy'],
] as const;

export function OnboardingScreen() {
  const t = useT();
  const colors = useColors();
  const language = useApp((s) => s.preferences.language);
  const setPreferences = useApp((s) => s.setPreferences);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen>
        <Chips label={t('language')}>
          <Chip label="Español" selected={language === 'es'} onPress={() => void setPreferences({ language: 'es' })} />
          <Chip label="English" selected={language === 'en'} onPress={() => void setPreferences({ language: 'en' })} />
        </Chips>
        <View className="gap-2 py-6">
          <Text accessibilityRole="header" className="text-4xl font-bold text-primary">
            RecycleVision
          </Text>
          <Text className="text-xl text-ink">{t('tagline')}</Text>
        </View>
        {POINTS.map(([icon, key]) => (
          <View key={key} className="flex-row items-center gap-4">
            <Ionicons name={icon} size={30} color={colors.primary} />
            <Text className="flex-1 text-lg text-ink">{t(key)}</Text>
          </View>
        ))}
        <View className="pt-6">
          <Button label={t('start')} onPress={() => void setPreferences({ onboardingCompleted: true })} testID="start" />
        </View>
      </Screen>
    </SafeAreaView>
  );
}
