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
  purchaseCover,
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
import { COVER_PRICE, PROFILE_COVERS, type ProfileCover } from '../covers/catalog';
import { darkColors } from '../theme/colors';
import { useAppTheme } from '../theme/ThemeContext';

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
  const ACCENT = colors.cyan;
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [preview, setPreview] = useState<ChatTheme | null>(null);
  const [shopTab, setShopTab] = useState<'themes' | 'covers'>('themes');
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
        'Gemas insuficientes',
        `Este tema custa ${theme.priceGems} gemas. Você tem ${result.wallet.gems}.`,
      );
      return;
    }
    setWallet(result.wallet);
    setPreview(null);
    if (!result.alreadyOwned) {
      notifySuccess('Compra efetuada', `${theme.name} foi aplicado à conversa.`);
    } else {
      notifySuccess('Tema aplicado', theme.name);
    }
  };

  const onBuyCover = async (cover: ProfileCover) => {
    const result = await purchaseCover(cover.id, cover.priceGems);
    if (!result.ok) {
      notifyWarning(
        'Gemas insuficientes',
        `Esta capa custa ${cover.priceGems} gemas. Você tem ${result.wallet.gems}.`,
      );
      return;
    }
    setWallet(result.wallet);
    if (result.alreadyOwned) {
      notifySuccess('Já possuída', 'Aplique esta capa no perfil.');
      return;
    }
    notifySuccess('Compra efetuada', 'Capa desbloqueada. Aplique no perfil.');
  };

  const onApply = async (themeId: ChatThemeId) => {
    const result = await setActiveTheme(themeId);
    if (!result.ok) {
      notifyError('Bloqueado', 'Compre este tema na Loja primeiro.');
      return;
    }
    setWallet(result.wallet);
    setPreview(null);
    notifySuccess('Tema aplicado');
  };

  const primaryFor = (theme: ChatTheme) => {
    const isOwned = owned.has(theme.id);
    if (mode === 'shop') {
      if (isOwned) {
        return {
          label: activeId === theme.id ? 'Em uso' : 'Usar tema',
          action: () => void onApply(theme.id),
          disabled: activeId === theme.id,
        };
      }
      return {
        label: `Comprar · ${theme.priceGems} gemas`,
        action: () => void onBuy(theme),
        disabled: false,
      };
    }
    if (!isOwned) {
      return {
        label: `Comprar na Loja · ${theme.priceGems}`,
        action: () => void onBuy(theme),
        disabled: false,
      };
    }
    return {
      label: activeId === theme.id ? 'Em uso' : 'Aplicar',
      action: () => void onApply(theme.id),
      disabled: activeId === theme.id,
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
              accessibilityLabel="Voltar"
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
              {mode === 'shop' ? 'Loja' : 'Tema'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {mode === 'shop'
                ? shopTab === 'covers'
                  ? 'Capas de perfil'
                  : 'Temas de conversa'
                : 'Temas de conversa'}
            </Text>
          </View>
        </View>
        <View
          style={[styles.gemsPill, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="diamond" size={16} color={ACCENT} />
          <Text style={[styles.gemsText, { color: colors.text }]}>{gems}</Text>
        </View>
      </View>

      {mode === 'shop' ? (
        <View style={styles.shopTabs}>
          <Pressable
            onPress={() => setShopTab('themes')}
            style={[
              styles.shopTab,
              shopTab === 'themes' && { backgroundColor: colors.cyan },
            ]}
          >
            <Text
              style={[
                styles.shopTabText,
                { color: shopTab === 'themes' ? '#0a0a0c' : colors.textMuted },
              ]}
            >
              Temas
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShopTab('covers')}
            style={[
              styles.shopTab,
              shopTab === 'covers' && { backgroundColor: colors.cyan },
            ]}
          >
            <Text
              style={[
                styles.shopTabText,
                { color: shopTab === 'covers' ? '#0a0a0c' : colors.textMuted },
              ]}
            >
              Capas
            </Text>
          </Pressable>
        </View>
      ) : null}

      {mode === 'shop' && shopTab === 'covers' ? (
        <FlatList
          data={PROFILE_COVERS}
          keyExtractor={(c) => c.id}
          numColumns={COLS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.list,
            topInset === 0 && { paddingBottom: 24 },
          ]}
          renderItem={({ item }) => {
            const isOwned = (wallet?.ownedCoverIds ?? []).includes(item.id);
            return (
              <Pressable
                onPress={() => void onBuyCover(item)}
                style={({ pressed }) => [
                  styles.card,
                  { width: cardW },
                  pressed && styles.pressed,
                ]}
              >
                <Image
                  source={item.image}
                  style={[styles.coverThumb, { height: cardW * 0.62 }]}
                />
                <Text style={styles.cardMeta}>
                  {isOwned ? 'Adquirida' : `${COVER_PRICE} gemas`}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <>
          <FlatList
            data={data}
            keyExtractor={(t) => t.id}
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
                <Pressable
                onPress={() => setPreview(item)}
                style={({ pressed }) => [
                  styles.card,
                  { width: cardW },
                  pressed && styles.pressed,
                ]}
              >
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
                  <View style={styles.swatches}>
                    <View
                      style={[styles.swatch, { backgroundColor: item.npcBubble }]}
                    />
                    <View
                      style={[styles.swatch, { backgroundColor: item.mcBubble }]}
                    />
                  </View>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {isActive
                      ? 'Em uso'
                      : isOwned
                        ? 'Adquirido'
                        : `${item.priceGems} gemas`}
                  </Text>
                  <Pressable
                    onPress={() => setPreview(item)}
                    style={styles.previewChip}
                  >
                    <Ionicons name="eye-outline" size={14} color={ACCENT} />
                    <Text style={styles.previewChipText}>Preview</Text>
                  </Pressable>
                </Pressable>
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
          />
        </>
      )}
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
    paddingVertical: 8,
    borderRadius: 16,
  },
  gemsText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  shopTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  shopTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#1c1c1e',
  },
  shopTabText: { fontSize: 13, fontWeight: '700' },
  coverThumb: {
    width: '100%',
    backgroundColor: '#111',
  },
  list: { padding: 16, paddingBottom: 110 },
  row: { gap: GAP, marginBottom: GAP },
  card: {
    backgroundColor: '#1c1c1e',
    borderRadius: 14,
    overflow: 'hidden',
    paddingBottom: 10,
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
    fontWeight: '700',
    fontSize: 14,
    marginTop: 8,
    paddingHorizontal: 10,
  },
  cardMeta: {
    color: '#8e8e93',
    fontSize: 12,
    marginTop: 2,
    paddingHorizontal: 10,
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    marginHorizontal: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(92,225,255,0.35)',
  },
  previewChipText: { color: darkColors.cyan, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.85 },
});
