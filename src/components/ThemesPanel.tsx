import React, { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  CHAT_THEMES,
  PAID_CHAT_THEMES,
  type ChatTheme,
  type ChatThemeId,
} from '../themes/catalog';
import {
  loadWallet,
  purchaseTheme,
  setActiveTheme,
  type WalletState,
} from '../themes/storage';
import {
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../notify/AppNotify';
import { ThemePreviewModal } from './ThemePreviewModal';
import { ShopButton, type ShopButtonVariant } from './ShopButton';
import { GemIcon } from './GemIcon';
import { darkColors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

const { width: WIN_W } = Dimensions.get('window');
const GAP = 10;
const COLS = 2;

type Mode = 'shop' | 'apps';

type Props = {
  mode: Mode;
  topInset: number;
  onBack?: () => void;
};

export function ThemesPanel({ mode, topInset, onBack }: Props) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const ACCENT = colors.cyan;
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [preview, setPreview] = useState<ChatTheme | null>(null);
  const [listW, setListW] = useState(WIN_W);
  const cardW = Math.max(120, (listW - 32 - GAP) / COLS);

  const reload = useCallback(() => {
    void loadWallet().then(setWallet);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const data = useMemo(
    () => (mode === 'shop' ? PAID_CHAT_THEMES : CHAT_THEMES),
    [mode],
  );

  const owned = new Set(wallet?.ownedThemeIds ?? ['default']);
  const activeId = wallet?.activeThemeId ?? 'default';
  const gems = wallet?.gems ?? 0;

  const onBuy = async (theme: ChatTheme) => {
    const result = await purchaseTheme(theme.id, theme.priceGems);
    if (!result.ok) {
      notifyWarning(
        t('shop.noGems'),
        t('shop.themeCost', {
          price: theme.priceGems,
          gems: result.wallet.gems,
        }),
      );
      return;
    }
    setWallet(result.wallet);
    setPreview(null);
    if (!result.alreadyOwned) {
      notifySuccess(
        t('shop.bought'),
        t('shop.themeApplied', { name: theme.name }),
      );
    } else {
      notifySuccess(t('shop.themeOn'), theme.name);
    }
  };

  const onApply = async (themeId: ChatThemeId) => {
    const result = await setActiveTheme(themeId);
    if (!result.ok) {
      notifyError(t('profile.blocked'), t('shop.lockedBuy'));
      return;
    }
    setWallet(result.wallet);
    setPreview(null);
    notifySuccess(t('shop.themeOn'));
  };

  const primaryFor = (theme: ChatTheme): {
    label: string;
    action: () => void;
    disabled: boolean;
    variant: ShopButtonVariant;
    price?: number;
  } => {
    const isOwned = owned.has(theme.id);
    if (mode === 'shop') {
      if (isOwned) {
        const inUse = activeId === theme.id;
        return {
          label: inUse ? t('shop.inUse') : t('shop.useTheme'),
          action: () => void onApply(theme.id),
          disabled: inUse,
          variant: (inUse ? 'active' : 'apply') as ShopButtonVariant,
        };
      }
      return {
        label: t('shop.buy'),
        action: () => void onBuy(theme),
        disabled: false,
        variant: 'buy' as ShopButtonVariant,
        price: theme.priceGems,
      };
    }
    if (!isOwned) {
      return {
        label: t('shop.buy'),
        action: () => void onBuy(theme),
        disabled: false,
        variant: 'buy' as ShopButtonVariant,
        price: theme.priceGems,
      };
    }
    const inUse = activeId === theme.id;
    return {
      label: inUse ? t('shop.inUse') : t('shop.apply'),
      action: () => void onApply(theme.id),
      disabled: inUse,
      variant: (inUse ? 'active' : 'apply') as ShopButtonVariant,
    };
  };

  return (
    <View
      style={[styles.wrap, { backgroundColor: colors.bg }]}
      onLayout={(e) => setListW(e.nativeEvent.layout.width)}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + (topInset === 0 ? 6 : 14),
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={10}
              style={({ pressed }) => [
                styles.backBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel={t('common.back')}
            >
              <Ionicons name="chevron-back" size={24} color={colors.text} />
            </Pressable>
          ) : null}
          <View>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: topInset === 0 ? 20 : 28 },
              ]}
            >
              {mode === 'shop' ? t('shop.title') : t('shop.theme')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t('shop.chatThemes')}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.gemsPill,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <GemIcon size={16} />
          <Text style={[styles.gemsText, { color: colors.text }]}>{gems}</Text>
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        numColumns={COLS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.list,
          topInset === 0 && { paddingBottom: 24 },
        ]}
        renderItem={({ item }) => {
          const isOwned = owned.has(item.id);
          const isActive = activeId === item.id;
          return (
            <View style={[styles.card, { width: cardW }]}>
              <Pressable onPress={() => setPreview(item)}>
                {item.wallpaper ? (
                  <Image
                    source={item.wallpaper}
                    style={[styles.thumb, { height: cardW * 1.25 }]}
                  />
                ) : (
                  <View
                    style={[
                      styles.thumb,
                      styles.thumbDefault,
                      { height: cardW * 1.25 },
                    ]}
                  >
                    <Ionicons name="chatbubbles" size={28} color="#666" />
                  </View>
                )}
                {isOwned ? (
                  <View style={styles.ownedBadge} pointerEvents="none">
                    <Ionicons name="checkmark-circle" size={13} color="#0a0a0c" />
                    <Text style={styles.ownedBadgeText}>{t('shop.owned')}</Text>
                  </View>
                ) : null}
              </Pressable>
              <View style={styles.swatches}>
                <View
                  style={[styles.swatch, { backgroundColor: item.npcBubble }]}
                />
                <View
                  style={[styles.swatch, { backgroundColor: item.mcBubble }]}
                />
              </View>
              <Text style={styles.cardName} numberOfLines={1}>
                {item.id === 'default' ? t('shop.themeDefault') : item.name}
              </Text>
              <View style={styles.cardActions}>
                <ShopButton
                  compact
                  variant={isActive ? 'active' : isOwned ? 'apply' : 'buy'}
                  label={
                    isActive
                      ? t('shop.inUse')
                      : isOwned
                        ? t('shop.owned')
                        : t('shop.buy')
                  }
                  price={item.priceGems}
                  onPress={() => setPreview(item)}
                />
              </View>
            </View>
          );
        }}
      />

      <ThemePreviewModal
        visible={preview != null}
        theme={preview}
        onClose={() => setPreview(null)}
        primaryLabel={preview ? primaryFor(preview).label : ''}
        onPrimary={preview ? primaryFor(preview).action : undefined}
        primaryDisabled={preview ? primaryFor(preview).disabled : true}
        primaryVariant={preview ? primaryFor(preview).variant : 'apply'}
        primaryPrice={preview ? primaryFor(preview).price : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#14161a' },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: darkColors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 2,
  },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#8e8e93', marginTop: 4, fontSize: 14 },
  gemsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1c1c1e',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  gemsText: {
    color: '#fff',
    fontFamily: Fonts.semibold,
    fontSize: 14,
  },
  list: { padding: 16, paddingBottom: 110 },
  row: { gap: GAP, marginBottom: GAP },
  card: {
    backgroundColor: '#1c1c1e',
    borderRadius: 16,
    overflow: 'hidden',
    paddingBottom: 10,
  },
  ownedBadge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#5ce1ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ownedBadgeText: {
    color: '#0a0a0c',
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  thumb: {
    width: '100%',
    backgroundColor: '#111',
  },
  thumbDefault: { alignItems: 'center', justifyContent: 'center' },
  swatches: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    marginTop: 8,
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#00000055',
  },
  cardName: {
    color: '#fff',
    fontFamily: Fonts.semibold,
    fontSize: 14,
    marginTop: 8,
    paddingHorizontal: 10,
  },
  cardActions: {
    marginTop: 10,
    marginHorizontal: 10,
  },
  pressed: { opacity: 0.85 },
});
