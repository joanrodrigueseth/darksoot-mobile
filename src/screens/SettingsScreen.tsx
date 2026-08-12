import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { API_URL, resetEpisode, resetStory } from '../api/client';
import { stopAllSounds } from '../audio/sounds';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type AppSettings,
} from '../settings/storage';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const ACCENT = '#5ce1ff';

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void loadSettings().then(setSettings);
    }, []),
  );

  const update = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(next);
    if (!next.soundEnabled) {
      await stopAllSounds();
    }
  };

  const confirmReset = (
    title: string,
    message: string,
    action: () => Promise<unknown>,
  ) => {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Reiniciar',
        style: 'destructive',
        onPress: async () => {
          if (busy) return;
          setBusy(true);
          try {
            await action();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Inbox' }],
            });
          } catch (e) {
            Alert.alert(
              'Erro',
              e instanceof Error ? e.message : 'Falha ao reiniciar',
            );
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const onResetEpisode = () => {
    confirmReset(
      'Reiniciar episódio',
      'Volta o Capítulo 1 do zero (mensagens e minigame). Seu perfil e conta são mantidos.',
      () => resetEpisode(),
    );
  };

  const onResetStory = () => {
    confirmReset(
      'Reiniciar história',
      'Apaga todo o progresso da história e recomeça do início. Seu perfil e conta são mantidos.',
      () => resetStory(),
    );
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </Pressable>
        <Text style={styles.title}>Configurações</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Text style={styles.section}>ÁUDIO</Text>
        <View style={styles.card}>
          <Row
            label="Sons do jogo"
            right={
              <Switch
                value={settings.soundEnabled}
                onValueChange={(v) => void update({ soundEnabled: v })}
                trackColor={{ false: '#3a3a3e', true: ACCENT }}
                thumbColor="#fff"
              />
            }
          />
          <View style={styles.divider} />
          <Row
            label="Notificações sonoras"
            right={
              <Switch
                value={settings.notifyEnabled}
                onValueChange={(v) => void update({ notifyEnabled: v })}
                trackColor={{ false: '#3a3a3e', true: ACCENT }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        <Text style={styles.section}>PROGRESSO</Text>
        <View style={styles.card}>
          <Pressable
            onPress={onResetEpisode}
            disabled={busy}
            style={({ pressed }) => [
              styles.rowPress,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <View style={styles.actionText}>
              <Text style={styles.danger}>Reiniciar episódio</Text>
              <Text style={styles.actionHint}>
                Só o capítulo atual (Cap. 1)
              </Text>
            </View>
            <Ionicons name="refresh" size={18} color={colors.pink} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            onPress={onResetStory}
            disabled={busy}
            style={({ pressed }) => [
              styles.rowPress,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <View style={styles.actionText}>
              <Text style={styles.danger}>Reiniciar história</Text>
              <Text style={styles.actionHint}>
                Todo o progresso da campanha
              </Text>
            </View>
            <Ionicons name="trash-outline" size={18} color={colors.pink} />
          </Pressable>
        </View>

        <Text style={styles.section}>SOBRE</Text>
        <View style={styles.card}>
          <Row label="Versão" right={<Text style={styles.meta}>1.0.0</Text>} />
          <View style={styles.divider} />
          <Row
            label="Servidor"
            right={
              <Text style={styles.meta} numberOfLines={1}>
                {API_URL.replace(/^https?:\/\//, '')}
              </Text>
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

function Row({
  label,
  right,
}: {
  label: string;
  right: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#14161a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: { width: 44 },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  section: {
    color: '#6a6a70',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#1c1c1e',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowPress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  rowLabel: { color: '#fff', fontSize: 16, flexShrink: 1 },
  rowRight: { flexShrink: 1, maxWidth: '55%', alignItems: 'flex-end' },
  meta: { color: '#8e8e93', fontSize: 14 },
  danger: { color: colors.pink, fontSize: 16, fontWeight: '600' },
  actionText: { flex: 1, paddingRight: 12 },
  actionHint: {
    color: '#8e8e93',
    fontSize: 13,
    marginTop: 4,
  },
  disabled: { opacity: 0.5 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 16,
  },
  pressed: { opacity: 0.7 },
});
