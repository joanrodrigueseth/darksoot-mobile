import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { playConfigs, stopAllSounds, stopConfigs } from '../audio/sounds';
import { notifyError, notifySuccess, notifyWarning } from '../notify/AppNotify';
import { useI18n } from '../i18n/I18nContext';
import {
  DEFAULT_SETTINGS,
  FAST_SPEED_PRICE,
  loadSettings,
  saveSettings,
  type AppearancePreference,
  type AppSettings,
  type LangPreference,
  type MessageSpeed,
} from '../settings/storage';
import { spendGems, subscribeWallet } from '../themes/storage';
import { GemIcon } from '../components/GemIcon';
import { useAppTheme } from '../theme/ThemeContext';
import type { AppColors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const APPEARANCE_OPTIONS: {
  id: AppearancePreference;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'light', icon: 'sunny-outline' },
  { id: 'dark', icon: 'moon-outline' },
  { id: 'system', icon: 'phone-portrait-outline' },
];

const LANG_OPTIONS: { id: LangPreference; code: string }[] = [
  { id: 'pt', code: 'POR' },
  { id: 'en', code: 'ENG' },
  { id: 'es', code: 'ESP' },
  { id: 'system', code: 'SIS' },
];

const SPEED_OPTIONS: MessageSpeed[] = ['fast', 'normal', 'slow'];

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, appearance, setAppearance } = useAppTheme();
  const { t, preference, setPreference } = useI18n();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [gems, setGems] = useState(0);

  const styles = useMemo(() => createStyles(colors), [colors]);
  const gameBlue = '#5ce1ff';
  const selectedBg = gameBlue;
  const iconTint = gameBlue;

  useEffect(() => subscribeWallet((w) => setGems(w.gems)), []);

  useFocusEffect(
    useCallback(() => {
      void loadSettings().then(setSettings);
      void playConfigs();
      return () => {
        void stopConfigs();
      };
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

  const onSpeed = (id: MessageSpeed) => {
    if (id !== 'fast' || settings.fastSpeedOwned) {
      void update({ messageSpeed: id });
      return;
    }
    Alert.alert(
      t('settings.speedUnlock'),
      t('settings.speedUnlockMsg', { price: FAST_SPEED_PRICE, gems }),
      [
        { text: t('settings.cancel'), style: 'cancel' },
        {
          text: t('shop.buy'),
          onPress: () => {
            void (async () => {
              const result = await spendGems(FAST_SPEED_PRICE);
              if (!result.ok) {
                notifyWarning(
                  t('shop.noGems'),
                  t('settings.speedUnlockMsg', {
                    price: FAST_SPEED_PRICE,
                    gems: result.wallet.gems,
                  }),
                );
                return;
              }
              await update({ fastSpeedOwned: true, messageSpeed: 'fast' });
              notifySuccess(t('settings.speedBought'));
            })();
          },
        },
      ],
    );
  };

  const confirmReset = (
    title: string,
    message: string,
    action: () => Promise<unknown>,
  ) => {
    Alert.alert(title, message, [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('settings.restart'),
        style: 'destructive',
        onPress: async () => {
          if (busy) return;
          setBusy(true);
          try {
            await action();
            notifySuccess(t('settings.resetOk'));
            navigation.reset({
              index: 0,
              routes: [{ name: 'Inbox' }],
            });
          } catch (e) {
            notifyError(t('error'), formatApiError(e, t('settings.resetFail')));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const appearanceLabel = (id: AppearancePreference) =>
    id === 'system'
      ? t('lang.system')
      : id === 'dark'
        ? t('settings.dark')
        : t('settings.light');

  const speedLabel = (id: MessageSpeed) =>
    id === 'fast'
      ? t('settings.speedFast')
      : id === 'slow'
        ? t('settings.speedSlow')
        : t('settings.speedNormal');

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
        <Text style={styles.title}>{t('settings.title')}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 28 },
        ]}
      >
        <View style={styles.card}>
          <CardHead
            icon="globe-outline"
            tint={iconTint}
            title={t('settings.language')}
            hint={t('settings.languageHint')}
            colors={colors}
          />
          <View style={styles.langGrid}>
            {LANG_OPTIONS.map((opt) => {
              const active = preference === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => void setPreference(opt.id)}
                  style={[
                    styles.langCell,
                    active && {
                      borderColor: selectedBg,
                      backgroundColor: `${selectedBg}22`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langCode,
                      { color: active ? selectedBg : colors.text },
                    ]}
                  >
                    {opt.code}
                  </Text>
                  <Text
                    style={[
                      styles.langName,
                      { color: active ? selectedBg : colors.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {opt.id === 'system'
                      ? t('lang.system')
                      : opt.id === 'pt'
                        ? t('lang.pt')
                        : opt.id === 'en'
                          ? t('lang.en')
                          : t('lang.es')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <CardHead
            icon="speedometer-outline"
            tint={iconTint}
            title={t('settings.speed')}
            hint={t('settings.speedHint')}
            colors={colors}
          />
          <View style={styles.segmentRow}>
            {SPEED_OPTIONS.map((id) => {
              const active = settings.messageSpeed === id;
              const locked = id === 'fast' && !settings.fastSpeedOwned;
              return (
                <Pressable
                  key={id}
                  onPress={() => onSpeed(id)}
                  style={[
                    styles.segment,
                    active && !locked && {
                      borderColor: selectedBg,
                      backgroundColor: `${selectedBg}22`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color:
                          active && !locked ? selectedBg : colors.text,
                      },
                    ]}
                  >
                    {speedLabel(id)}
                  </Text>
                  {locked ? (
                    <View style={styles.lockRow}>
                      <Ionicons
                        name="lock-closed"
                        size={11}
                        color={colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.speedPrice,
                          { color: colors.textMuted },
                        ]}
                      >
                        {FAST_SPEED_PRICE}
                      </Text>
                      <GemIcon size={12} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <CardHead
            icon="musical-notes-outline"
            tint={iconTint}
            title={t('settings.audio')}
            colors={colors}
          />
          <Row
            label={t('settings.gameSounds')}
            labelColor={colors.text}
            right={
              <Switch
                value={settings.soundEnabled}
                onValueChange={(v) => void update({ soundEnabled: v })}
                trackColor={{ false: colors.border, true: gameBlue }}
                thumbColor="#fff"
              />
            }
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row
            label={t('settings.notifySounds')}
            labelColor={colors.text}
            right={
              <Switch
                value={settings.notifyEnabled}
                onValueChange={(v) => void update({ notifyEnabled: v })}
                trackColor={{ false: colors.border, true: gameBlue }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        <View style={styles.card}>
          <CardHead
            icon="color-palette-outline"
            tint={iconTint}
            title={t('settings.appearance')}
            hint={t('settings.appearanceHint')}
            colors={colors}
          />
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
                      borderColor: selectedBg,
                      backgroundColor: `${selectedBg}22`,
                    },
                  ]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={18}
                    color={active ? selectedBg : colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: active ? selectedBg : colors.text },
                    ]}
                  >
                    {appearanceLabel(opt.id)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <CardHead
            icon="refresh-outline"
            tint={iconTint}
            title={t('settings.progress')}
            colors={colors}
          />
          <Pressable
            onPress={() =>
              confirmReset(
                t('settings.resetEpisode'),
                t('settings.resetEpisodeMsg'),
                () => resetEpisode(),
              )
            }
            disabled={busy}
            style={({ pressed }) => [
              styles.rowPress,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <View style={styles.actionText}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                {t('settings.resetEpisode')}
              </Text>
              <Text style={[styles.actionHint, { color: colors.textMuted }]}>
                {t('settings.resetEpisodeHint')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            onPress={() =>
              confirmReset(
                t('settings.resetStory'),
                t('settings.resetStoryMsg'),
                () => resetStory(),
              )
            }
            disabled={busy}
            style={({ pressed }) => [
              styles.rowPress,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <View style={styles.actionText}>
              <Text style={[styles.actionTitle, { color: colors.danger }]}>
                {t('settings.resetStory')}
              </Text>
              <Text style={[styles.actionHint, { color: colors.textMuted }]}>
                {t('settings.resetStoryHint')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <Row
            label={t('settings.version')}
            labelColor={colors.text}
            right={
              <Text style={[styles.meta, { color: colors.textMuted }]}>1.0.0</Text>
            }
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row
            label={t('settings.server')}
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

function CardHead({
  icon,
  tint,
  title,
  hint,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  title: string;
  hint?: string;
  colors: AppColors;
}) {
  return (
    <View style={headStyles.wrap}>
      <View style={[headStyles.icon, { backgroundColor: `${tint}22` }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <View style={headStyles.text}>
        <Text style={[headStyles.title, { color: colors.text }]}>{title}</Text>
        {hint ? (
          <Text style={[headStyles.hint, { color: colors.textMuted }]}>
            {hint}
          </Text>
        ) : null}
      </View>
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

const headStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13, marginTop: 3, lineHeight: 18 },
});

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

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingBottom: 12,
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
    content: { paddingHorizontal: 16, paddingTop: 8 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      overflow: 'hidden',
      marginBottom: 14,
    },
    langGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      paddingHorizontal: 12,
      paddingBottom: 14,
    },
    langCell: {
      width: '48%',
      flexGrow: 1,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1.5,
      borderColor: 'transparent',
      alignItems: 'center',
      gap: 2,
    },
    langCode: {
      fontSize: 15,
      fontWeight: '800',
      letterSpacing: 0.6,
    },
    langName: { fontSize: 11, fontWeight: '600' },
    segmentRow: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 12,
      paddingBottom: 14,
    },
    segment: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 6,
      borderRadius: 12,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1.5,
      borderColor: 'transparent',
      alignItems: 'center',
      gap: 4,
    },
    segmentLabel: {
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
    lockRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    speedPrice: {
      fontSize: 11,
      fontWeight: '700',
    },
    rowPress: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    meta: { fontSize: 14 },
    actionTitle: { fontSize: 16, fontWeight: '600' },
    actionText: { flex: 1, paddingRight: 12 },
    actionHint: {
      fontSize: 13,
      marginTop: 4,
      lineHeight: 18,
    },
    disabled: { opacity: 0.5 },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 16,
    },
    pressed: { opacity: 0.7 },
  });
}
