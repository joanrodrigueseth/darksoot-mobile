import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StoryChoice } from '../api/client';
import { colors } from '../theme/colors';
import { useI18n } from '../i18n/I18nContext';
import { translateStory } from '../i18n/translate';

type Props = {
  choices: StoryChoice[];
  onSelect: (choice: StoryChoice) => void;
  disabled?: boolean;
};

function cleanLabel(label: string): string {
  return label.replace(/^\s*[A-Za-z]\)\s*/, '').trim();
}

export function ChoiceBubble({ choices, onSelect, disabled }: Props) {
  const locked = useRef(false);
  const { t } = useI18n();

  return (
    <View style={styles.wrap}>
      <Text style={styles.hint}>{t('chat.choose').replace('…', '')}</Text>
      {choices.map((c) => (
        <Pressable
          key={c.id}
          disabled={disabled}
          onPress={() => {
            if (locked.current || disabled || !c.id) return;
            locked.current = true;
            onSelect(c);
            // libera se o pai não desmontar (erro)
            setTimeout(() => {
              locked.current = false;
            }, 1500);
          }}
          style={({ pressed }) => [
            styles.option,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
        >
          <Text style={styles.label}>
            {translateStory(cleanLabel(c.label))}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'stretch',
    paddingHorizontal: 12,
    marginVertical: 10,
    gap: 8,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 2,
    marginRight: 4,
  },
  option: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: colors.bubbleChoice,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#3a3a3c',
  },
  pressed: {
    backgroundColor: '#3a3a3c',
    borderColor: colors.accent,
  },
  disabled: { opacity: 0.5 },
  label: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
});
