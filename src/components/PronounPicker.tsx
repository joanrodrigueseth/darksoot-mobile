import React, { useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/I18nContext';
import { useAppTheme } from '../theme/ThemeContext';
import {
  findPronoun,
  PRONOUN_OFF,
  PRONOUN_OPTIONS,
  type PronounOption,
} from '../profile/pronouns';

type Props = {
  value: string;
  onChange: (pronouns: string) => void;
};

const LIST_MAX = 320;

export function PronounPicker({ value, onChange }: Props) {
  const { t } = useI18n();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const triggerRef = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ x: 16, y: 120, w: 0, h: 0 });

  const selected = findPronoun(value);

  const openList = () => {
    triggerRef.current?.measureInWindow((x, y, w, h) => {
      setAnchor({ x, y, w, h });
      setOpen(true);
    });
  };

  const pick = (option: PronounOption | typeof PRONOUN_OFF) => {
    onChange(option.value);
    setOpen(false);
  };

  const winH = Dimensions.get('window').height;
  const winW = Dimensions.get('window').width;
  const spaceBelow = winH - (anchor.y + anchor.h) - insets.bottom - 12;
  const openAbove = spaceBelow < 220;
  const listH = Math.min(
    LIST_MAX,
    Math.max(180, openAbove ? anchor.y - insets.top - 16 : spaceBelow),
  );
  const top = openAbove
    ? Math.max(insets.top + 8, anchor.y - listH - 8)
    : anchor.y + anchor.h + 8;
  const left = Math.max(
    16,
    Math.min(anchor.x, winW - 16 - Math.max(anchor.w, 220)),
  );
  const width = Math.min(winW - 32, Math.max(anchor.w, 240));

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <Pressable
          onPress={openList}
          style={({ pressed }) => [
            styles.trigger,
            { borderBottomColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          {selected ? (
            <View style={styles.triggerRow}>
              <Ionicons name={selected.icon} size={16} color={colors.textMuted} />
              <Text style={[styles.triggerText, { color: colors.text }]}>
                {t(selected.labelKey)}
              </Text>
            </View>
          ) : (
            <View style={styles.triggerRow}>
              <Ionicons name="ban-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.triggerText, { color: colors.textMuted }]}>
                {t('zodiac.off')}
              </Text>
            </View>
          )}
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <View
            style={[
              styles.box,
              {
                top,
                left,
                width,
                maxHeight: listH,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                onPress={() => pick(PRONOUN_OFF)}
                style={({ pressed }) => [
                  styles.item,
                  !selected && styles.itemOn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="ban-outline"
                  size={18}
                  color={!selected ? colors.cyan : colors.textMuted}
                />
                <Text
                  style={[
                    styles.itemText,
                    { color: !selected ? colors.cyan : colors.text },
                  ]}
                >
                  {t('zodiac.off')}
                </Text>
              </Pressable>
              {PRONOUN_OPTIONS.map((option) => {
                const on = selected?.id === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => pick(option)}
                    style={({ pressed }) => [
                      styles.item,
                      on && styles.itemOn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={18}
                      color={on ? colors.cyan : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.itemText,
                        { color: on ? colors.cyan : colors.text },
                      ]}
                    >
                      {t(option.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a30',
    paddingBottom: 8,
    marginBottom: 10,
    minHeight: 36,
  },
  triggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  triggerText: {
    fontSize: 15,
  },
  overlay: {
    flex: 1,
  },
  box: {
    position: 'absolute',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  itemOn: {
    backgroundColor: 'rgba(92,225,255,0.12)',
  },
  itemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  pressed: { opacity: 0.75 },
});
