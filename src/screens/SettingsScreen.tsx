import React, { useCallback, useMemo, useState } from 'react';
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
import { formatApiError } from '../api/errors';
import { stopAllSounds } from '../audio/sounds';
import { notifyError, notifySuccess } from '../notify/AppNotify';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type AppearancePreference,
  type AppSettings,
} from '../settings/storage';
import { useAppTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const APPEARANCE_OPTIONS: {
  id: AppearancePreference;
  label: string;
}[] = [
  { id: 'system', label: 'Sistema' },
  { id: 'dark', label: 'Escuro' },
  { id: 'light', label: 'Claro' },
];

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, appearance, setAppearance, scheme } = useAppTheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);

  const styles = useMemo(() => createStyles(colors), [colors]);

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

  const onAppearance = (next: AppearancePreference) => {
    void (async () => {
      await setAppearance(next);
      setSettings((s) => ({ ...s, appearance: next }));
    })();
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
            notifySuccess('Progresso reiniciado');
            navigation.reset({
              index: 0,
              routes: [{ name: 'Inbox' }],
            });
          } catch (e) {
            notifyError('Erro', formatApiError(e, 'Falha ao reiniciar'));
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
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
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
        <Text style={styles.section}>APARÊNCIA</Text>
        <View style={styles.card}>
          <View style={styles.segmentRow}>
            {APPEARANCE_OPTIONS.map((opt) => {
              const active = appearance === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onAppearance(opt.id)}
                  style={[
                    styles.segment,
                    active && {
                      backgroundColor:
                        scheme === 'light' ? colors.accent : colors.cyan,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      active && styles.segmentLabelActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.appearanceHint}>
            Padrão: seguir o tema do sistema. Claro usa o tema white.
          </Text>
        </View>

        <Text style={styles.section}>ÁUDIO</Text>
        <View style={styles.card}>
          <Row
            label="Sons do jogo"
            labelColor={colors.text}
            right={
              <Switch
                value={settings.soundEnabled}
                onValueChange={(v) => void update({ soundEnabled: v })}
                trackColor={{ false: colors.border, true: colors.cyan }}
                thumbColor="#fff"
              />
            }
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row
            label="Notificações sonoras"
            labelColor={colors.text}
            right={
              <Switch
                value={settings.notifyEnabled}
                onValueChange={(v) => void update({ notifyEnabled: v })}
                trackColor={{ false: colors.border, true: colors.cyan }}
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
              <Text style={[styles.danger, { color: colors.pink }]}>
                Reiniciar episódio
              </Text>
              <Text style={[styles.actionHint, { color: colors.textMuted }]}>
                Só o capítulo atual (Cap. 1)
              </Text>
            </View>
            <Ionicons name="refresh" size={18} color={colors.pink} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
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
              <Text style={[styles.danger, { color: colors.pink }]}>
                Reiniciar história
              </Text>
              <Text style={[styles.actionHint, { color: colors.textMuted }]}>
                Todo o progresso da campanha
              </Text>
            </View>
            <Ionicons name="trash-outline" size={18} color={colors.pink} />
          </Pressable>
        </View>

        <Text style={styles.section}>SOBRE</Text>
        <View style={styles.card}>
          <Row
            label="Versão"
            labelColor={colors.text}
            right={<Text style={[styles.meta, { color: colors.textMuted }]}>1.0.0</Text>}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row
            label="Servidor"
            labelColor={colors.text}
            right={
              <Text
                style={[styles.meta, { color: colors.textMuted }]}
                numberOfLines={1}
              >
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
  labelColor,
}: {
  label: string;
  right: React.ReactNode;
  labelColor: string;
}) {
  return (
    <View style={rowStyles.row}>
      <Text style={[rowStyles.rowLabel, { color: labelColor }]}>{label}</Text>
      <View style={rowStyles.rowRight}>{right}</View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowLabel: { fontSize: 16, flexShrink: 1 },
  rowRight: { flexShrink: 1, maxWidth: '55%', alignItems: 'flex-end' },
});

function createStyles(colors: {
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  surfaceElevated: string;
}) {
  return StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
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
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    headerSpacer: { width: 44 },
    content: { paddingHorizontal: 16, paddingTop: 20 },
    section: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.2,
      marginBottom: 8,
      marginTop: 8,
      marginLeft: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      overflow: 'hidden',
      marginBottom: 20,
    },
    segmentRow: {
      flexDirection: 'row',
      gap: 6,
      padding: 10,
    },
    segment: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.surfaceElevated,
      alignItems: 'center',
    },
    segmentLabel: {
      color: colors.textMuted,
      fontSize: 13,
      fontWeight: '700',
    },
    segmentLabelActive: { color: '#fff' },
    appearanceHint: {
      color: colors.textMuted,
      fontSize: 12,
      lineHeight: 17,
      paddingHorizontal: 14,
      paddingBottom: 12,
    },
    rowPress: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    meta: { fontSize: 14 },
    danger: { fontSize: 16, fontWeight: '600' },
    actionText: { flex: 1, paddingRight: 12 },
    actionHint: {
      fontSize: 13,
      marginTop: 4,
    },
    disabled: { opacity: 0.5 },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 16,
    },
    pressed: { opacity: 0.7 },
  });
}
