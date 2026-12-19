import './global.css';

import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { RootParams, TabParams } from './src/navigation/types';
import { GuideScreen, LessonScreen, MaterialScreen, ObjectScreen } from './src/screens/GuideScreens';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ChallengesScreen, HistoryScreen, ProgressScreen } from './src/screens/ProgressScreens';
import { ProjectScreen } from './src/screens/ProjectScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { useApp, useT } from './src/store/app';
import { Body, Button, Toast } from './src/ui/components';
import { useColors, type IconName } from './src/ui/theme';

void SplashScreen.preventAutoHideAsync();

const Tab = createBottomTabNavigator<TabParams>();
const Stack = createNativeStackNavigator<RootParams>();

const TAB_ICONS: Record<keyof TabParams, IconName> = {
  Home: 'home',
  Scan: 'camera',
  Guide: 'book',
  Challenges: 'flag',
  Progress: 'stats-chart',
};

function SettingsButton() {
  const t = useT();
  const colors = useColors();
  const navigation = useNavigation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('settings')}
      onPress={() => navigation.navigate('Settings')}
      className="h-12 w-12 items-center justify-center"
      testID="settings"
    >
      <Ionicons name="settings-outline" size={24} color={colors.ink} />
    </Pressable>
  );
}

const TAB_LABELS = {
  Home: 'home',
  Scan: 'scan',
  Guide: 'guide',
  Challenges: 'challenges',
  Progress: 'progress',
} as const;

function Tabs() {
  const t = useT();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} color={color} size={size} />,
        tabBarButtonTestID: `tab-${route.name}`,
        tabBarAccessibilityLabel: t(TAB_LABELS[route.name]),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: t('home'), headerTitle: 'RecycleVision', headerRight: () => <SettingsButton /> }}
      />
      <Tab.Screen name="Scan" component={ScanScreen} options={{ title: t('scan') }} />
      <Tab.Screen name="Guide" component={GuideScreen} options={{ title: t('guide') }} />
      <Tab.Screen name="Challenges" component={ChallengesScreen} options={{ title: t('challenges') }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: t('progress') }} />
    </Tab.Navigator>
  );
}

function Navigation() {
  const t = useT();
  const colors = useColors();
  const dark = useColorScheme().colorScheme === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.bg,
      card: colors.card,
      text: colors.ink,
      border: colors.line,
    },
  };
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Result" component={ResultScreen} options={{ title: t('result') }} />
        <Stack.Screen
          name="Material"
          component={MaterialScreen}
          options={({ route }) => ({ title: t(route.params.material) })}
        />
        <Stack.Screen name="Object" component={ObjectScreen} options={{ title: t('guide') }} />
        <Stack.Screen name="Lesson" component={LessonScreen} options={{ title: t('lessons') }} />
        <Stack.Screen name="Project" component={ProjectScreen} options={{ title: t('project') }} />
        <Stack.Screen name="History" component={HistoryScreen} options={{ title: t('history') }} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('settings') }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const t = useT();
  const { db, failed, start } = useApp();
  const theme = useApp((s) => s.preferences.theme);
  const onboarded = useApp((s) => s.preferences.onboardingCompleted);
  const { setColorScheme } = useColorScheme();

  useEffect(() => void start(), [start]);
  useEffect(() => setColorScheme(theme), [theme, setColorScheme]);
  useEffect(() => {
    if (db || failed) SplashScreen.hide();
  }, [db, failed]);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {failed ? (
        <View className="flex-1 justify-center gap-4 bg-bg p-6">
          <Body>{t('database_failed')}</Body>
          <Button icon="refresh" label={t('retry')} onPress={() => void start()} />
        </View>
      ) : db ? (
        onboarded ? (
          <Navigation />
        ) : (
          <OnboardingScreen />
        )
      ) : null}
      <Toast />
    </SafeAreaProvider>
  );
}
