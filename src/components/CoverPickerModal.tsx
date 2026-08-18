import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  COVER_PRICE,
  PROFILE_COVERS,
  type CoverId,
  type ProfileCover,
} from '../covers/catalog';
import { useAppTheme } from '../theme/ThemeContext';
import { CoverPreviewModal } from './CoverPreviewModal';
import { GemIcon } from './GemIcon';
import { useI18n } from '../i18n/I18nContext';

type Props = {
  visible: boolean;
  gems: number;
  ownedIds: CoverId[];
  activeId: CoverId | null;
  onClose: () => void;
  onSelect: (cover: ProfileCover) => void;
  avatarUri?: string | null;
  displayName?: string;
};

const { width: WIN_W } = Dimensions.get('window');
const GAP = 8;
const COLS = 2;
const PAD = 16;
const CELL = (WIN_W - PAD * 2 - GAP * (COLS - 1)) / COLS;

export function CoverPickerModal({
  visible,
  gems,
  ownedIds,
  activeId,
  onClose,
  onSelect,
  avatarUri,
  displayName,
}: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const owned = useMemo(() => new Set(ownedIds), [ownedIds]);
  const [preview, setPreview] = useState<ProfileCover | null>(null);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.wrap, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('shop.covers')}</Text>
          <View style={[styles.gemsPill, { backgroundColor: colors.surface }]}>
            <GemIcon size={14} />
            <Text style={[styles.gemsText, { color: colors.text }]}>{gems}</Text>
          </View>
        </View>

        <FlatList
          data={PROFILE_COVERS}
          keyExtractor={(c) => c.id}
          numColumns={COLS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 28 },
          ]}
          renderItem={({ item }) => {
            const isOwned = owned.has(item.id);
            const isActive = activeId === item.id;
            return (
              <Pressable
                onPress={() => setPreview(item)}
                style={({ pressed }) => [
                  styles.cell,
                  pressed && styles.pressed,
                ]}
              >
                <Image source={item.image} style={styles.thumb} />
                <View style={styles.previewChip}>
                  <Ionicons name="eye-outline" size={13} color="#fff" />
                  <Text style={styles.previewChipText}>Preview</Text>
                </View>
                {isActive ? (
                  <View style={styles.activeBadge}>
                    <Ionicons name="checkmark" size={14} color="#0a0a0c" />
                  </View>
                ) : null}
                {isOwned ? (
                  <View style={styles.ownedBadge}>
                    <Text style={styles.ownedBadgeText}>{t('shop.coverOwned')}</Text>
                  </View>
                ) : (
                  <View style={styles.lockBadge}>
                    <Ionicons name="lock-closed" size={11} color="#fff" />
                    <Text style={styles.lockText}>{COVER_PRICE}</Text>
                    <GemIcon size={12} />
                  </View>
                )}
              </Pressable>
            );
          }}
        />
        <CoverPreviewModal
          visible={preview != null}
          cover={preview}
          avatarUri={avatarUri}
          displayName={displayName}
          onClose={() => setPreview(null)}
          primaryLabel={
            preview
              ? owned.has(preview.id)
                ? activeId === preview.id
                  ? t('shop.inUse')
                  : t('shop.useCover')
                : t('shop.buy')
              : ''
          }
          primaryDisabled={
            preview != null && owned.has(preview.id) && activeId === preview.id
          }
          primaryVariant={
            preview
              ? owned.has(preview.id)
                ? activeId === preview.id
                  ? 'active'
                  : 'apply'
                : 'buy'
              : 'apply'
          }
          primaryPrice={COVER_PRICE}
          onPrimary={
            preview
              ? () => {
                  const cover = preview;
                  setPreview(null);
                  onSelect(cover);
                }
              : undefined
          }
        />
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
    fontSize: 18,
    fontWeight: '800',
  },
  gemsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 6,
  },
  gemsText: { fontWeight: '700', fontSize: 14 },
  list: { paddingHorizontal: PAD, paddingTop: 14 },
  row: { gap: GAP, marginBottom: GAP },
  cell: {
    width: CELL,
    height: CELL * 0.62,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  thumb: { width: '100%', height: '100%' },
  previewChip: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  previewChipText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  lockBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  lockText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  ownedBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: '#5ce1ff',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ownedBadgeText: {
    color: '#0a0a0c',
    fontSize: 11,
    fontWeight: '700',
  },
  activeBadge: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#5ce1ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.82 },
});
