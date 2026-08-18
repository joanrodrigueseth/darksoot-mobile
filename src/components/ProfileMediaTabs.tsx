import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

export type ProfileMediaTab = 'grid' | 'link';

type Props = {
  tab: ProfileMediaTab;
  onChange: (tab: ProfileMediaTab) => void;
  rightSlot?: React.ReactNode;
  showLinks?: boolean;
};

export function ProfileMediaTabs({
  tab,
  onChange,
  rightSlot,
  showLinks = true,
}: Props) {
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const dividerColor =
    scheme === 'light'
      ? 'rgba(18, 20, 26, 0.48)'
      : 'rgba(255, 255, 255, 0.88)';

  return (
    <View style={[styles.section, { borderColor: colors.border }]}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.textMuted }]}>
          {t('profile.media')}
        </Text>
        {rightSlot}
      </View>
      <View style={styles.bar}>
        <Pressable
          onPress={() => onChange('grid')}
          style={styles.tab}
          hitSlop={8}
        >
          <Ionicons
            name="grid"
            size={20}
            color={tab === 'grid' ? colors.cyan : colors.textMuted}
          />
        </Pressable>
        {showLinks ? (
          <>
            <View style={[styles.divider, { backgroundColor: dividerColor }]} />
            <Pressable
              onPress={() => onChange('link')}
              style={styles.tab}
              hitSlop={8}
            >
              <Ionicons
                name="link"
                size={20}
                color={tab === 'link' ? colors.cyan : colors.textMuted}
              />
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 4,
    minHeight: 32,
  },
  label: {
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 2,
  },
  bar: {
    paddingBottom: 16,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 2,
    height: 28,
    borderRadius: 1,
  },
});
