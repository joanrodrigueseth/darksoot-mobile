import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ProfileCover } from '../covers/catalog';
import { ShopButton, type ShopButtonVariant } from './ShopButton';
import { useAppTheme } from '../theme/ThemeContext';
import { Fonts } from '../theme/fonts';
import { useI18n } from '../i18n/I18nContext';

type Props = {
  visible: boolean;
  cover: ProfileCover | null;
  avatarUri?: string | null;
  displayName?: string;
  onClose: () => void;
  primaryLabel: string;
  onPrimary?: () => void;
  primaryDisabled?: boolean;
  primaryVariant?: ShopButtonVariant;
  primaryPrice?: number;
};

export function CoverPreviewModal({
  visible,
  cover,
  avatarUri,
  displayName,
  onClose,
  primaryLabel,
  onPrimary,
  primaryDisabled,
  primaryVariant = 'apply',
  primaryPrice,
}: Props) {
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const name = displayName?.trim() || t('common.you');
  if (!cover) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.wrap,
          { backgroundColor: colors.bg, paddingTop: insets.top },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Preview</Text>
          <View style={styles.iconBtn} />
        </View>

        <View
          style={[
            styles.frame,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <Image source={cover.image} style={styles.banner} resizeMode="cover" />
          <View style={styles.avatarRow}>
            <View
              style={[
                styles.avatarRing,
                {
                  borderColor: scheme === 'light' ? '#ffffff' : '#000000',
                  backgroundColor: colors.bg,
                },
              ]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} />
              ) : (
                <View
                  style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Ionicons name="person" size={36} color={colors.textMuted} />
                </View>
              )}
            </View>
          </View>
          <View style={styles.info}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {name}
            </Text>
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              {t('shop.coverPreviewHint')}
            </Text>
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          {onPrimary ? (
            <ShopButton
              label={primaryLabel}
              variant={primaryDisabled ? 'active' : primaryVariant}
              price={primaryPrice}
              onPress={onPrimary}
              disabled={primaryDisabled}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
  },
  frame: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  banner: {
    width: '100%',
    height: 168,
    backgroundColor: '#111',
  },
  avatarRow: {
    marginTop: -48,
    paddingHorizontal: 16,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: '#14161a',
  },
  avatar: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
  },
  name: {
    fontFamily: Fonts.profileName,
    fontSize: 22,
    letterSpacing: -0.2,
  },
  hint: { fontSize: 13, marginTop: 4 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
});
