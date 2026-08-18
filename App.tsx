import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar as RNStatusBar, View } from 'react-native';
import {
  DefaultTheme,
  DarkTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { Roboto_700Bold } from '@expo-google-fonts/roboto';
import { SpecialElite_400Regular } from '@expo-google-fonts/special-elite';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { BootScreen } from './src/screens/BootScreen';
import { TitleScreen } from './src/screens/TitleScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { MinigameScreen } from './src/screens/MinigameScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { CharacterProfileScreen } from './src/screens/CharacterProfileScreen';
import { CallScreen } from './src/screens/CallScreen';
import { PlayerSetupScreen } from './src/screens/PlayerSetupScreen';
import { AppNotifyProvider } from './src/notify/AppNotify';
import { AppThemeProvider, useAppTheme } from './src/theme/ThemeContext';
import { I18nProvider } from './src/i18n/I18nContext';
import { VpnProvider } from './src/vpn/VpnContext';
import { AppStatusBar } from './src/components/AppStatusBar';
import type { RootStackParamList } from './src/navigation/types';
import { navigationRef } from './src/navigation/ref';
import { MessageWatcher } from './src/chat/MessageWatcher';

const Stack = createNativeStackNavigator<RootStackParamList>();

const PRE_GAME_ROUTES = new Set<string>(['Boot', 'Title', 'PlayerSetup']);

function ThemedAppFrame({
  children,
  routeName,
}: {
  children: React.ReactNode;
  routeName: string;
}) {
  const { colors } = useAppTheme();
  const inGame = !PRE_GAME_ROUTES.has(routeName);
  const bg = inGame ? colors.bg : '#000000';

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {inGame ? <AppStatusBar /> : null}
      <View style={{ flex: 1, backgroundColor: bg }}>{children}</View>
    </View>
  );
}

function RootNavigation() {
  const { colors, scheme } = useAppTheme();
  const [routeName, setRouteName] = useState('Boot');

  const syncRoute = useCallback(() => {
    const name = navigationRef.getCurrentRoute()?.name;
    if (name) setRouteName(name);
  }, []);

  useEffect(() => {
    RNStatusBar.setHidden(true, 'fade');
  }, []);

  const navTheme = useMemo(() => {
    const base = scheme === 'light' ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.bg,
        text: colors.text,
        primary: colors.accent,
        border: colors.border,
      },
    };
  }, [colors, scheme]);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      onReady={syncRoute}
      onStateChange={syncRoute}
    >
      <StatusBar hidden />
      <ThemedAppFrame routeName={routeName}>
        <MessageWatcher />
        <Stack.Navigator
          screenOptions={{ headerShown: false, animation: 'fade' }}
        >
          <Stack.Screen name="Boot" component={BootScreen} />
          <Stack.Screen name="Title" component={TitleScreen} />
          <Stack.Screen name="PlayerSetup" component={PlayerSetupScreen} />
          <Stack.Screen name="Inbox" component={InboxScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
          <Stack.Screen
            name="CharacterProfile"
            component={CharacterProfileScreen}
          />
          <Stack.Screen name="Call" component={CallScreen} />
          <Stack.Screen name="MinigamePendrive" component={MinigameScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </ThemedAppFrame>
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Roboto_700Bold,
    SpecialElite_400Regular,
    BebasNeue_400Regular,
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#0a0a0c' }} />;
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <I18nProvider>
          <VpnProvider>
            <AppNotifyProvider>
              <RootNavigation />
            </AppNotifyProvider>
          </VpnProvider>
        </I18nProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
