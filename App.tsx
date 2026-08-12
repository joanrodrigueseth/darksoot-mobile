import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BootScreen } from './src/screens/BootScreen';
import { TitleScreen } from './src/screens/TitleScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { MinigameScreen } from './src/screens/MinigameScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { CharacterProfileScreen } from './src/screens/CharacterProfileScreen';
import { CallScreen } from './src/screens/CallScreen';
import type { RootStackParamList } from './src/navigation/types';
import { colors } from './src/theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    primary: colors.accent,
    border: colors.border,
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={theme}>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{ headerShown: false, animation: 'fade' }}
        >
          <Stack.Screen name="Boot" component={BootScreen} />
          <Stack.Screen name="Title" component={TitleScreen} />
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
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
