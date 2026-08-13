import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StoryChoice } from '../api/client';
import { loadProfile } from '../profile/storage';
import { UserAvatar } from './UserAvatar';
import { Fonts } from '../theme/fonts';

type Props = {
  choices: StoryChoice[];
  onSelect: (choice: StoryChoice) => void;
  disabled?: boolean;
};

function cleanLabel(label: string): string {
  return label.replace(/^\s*[A-Za-z]\)\s*/, '').trim();
}

/** Painel de respostas no rodapé (estilo Duskwood/Moonvale). */
export function ReplyPanel({ choices, onSelect, disabled }: Props) {
  const locked = useRef(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const panelOpacity = useRef(new Animated.Value(0)).current;
  const panelTranslate = useRef(new Animated.Value(28)).current;
  const avatarScale = useRef(new Animated.Value(0.85)).current;
  const optionAnimsRef = useRef<Animated.Value[]>([]);

  const choicesKey = useMemo(
    () => choices.map((c) => c.id).join('|'),
    [choices],
  );

  if (optionAnimsRef.current.length !== choices.length) {
    optionAnimsRef.current = choices.map(
      (_, i) => optionAnimsRef.current[i] ?? new Animated.Value(0),
    );
  }

  useEffect(() => {
    void loadProfile().then((p) => setAvatarUri(p.avatarUri));
  }, []);

  useEffect(() => {
    panelOpacity.setValue(0);
    panelTranslate.setValue(28);
    avatarScale.setValue(0.85);
    optionAnimsRef.current.forEach((a) => a.setValue(0));

    const anim = Animated.parallel([
      Animated.timing(panelOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(panelTranslate, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(avatarScale, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.stagger(
        55,
        optionAnimsRef.current.map((a) =>
          Animated.timing(a, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ),
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, [choicesKey, panelOpacity, panelTranslate, avatarScale]);

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: panelOpacity,
          transform: [{ translateY: panelTranslate }],
        },
      ]}
    >
      <Animated.View
        style={[styles.avatar, { transform: [{ scale: avatarScale }] }]}
      >
        <UserAvatar uri={avatarUri} size={48} />
      </Animated.View>
      <View style={styles.panel}>
        {choices.map((c, i) => {
          const anim = optionAnimsRef.current[i];
          return (
            <Animated.View
              key={c.id}
              style={{
                opacity: anim,
                transform: [
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              }}
            >
              <Pressable
                disabled={disabled}
                onPress={() => {
                  if (locked.current || disabled || !c.id) return;
                  locked.current = true;
                  onSelect(c);
                  setTimeout(() => {
                    locked.current = false;
                  }, 1500);
                }}
                style={({ pressed }) => [
                  styles.option,
                  i > 0 && styles.optionBorder,
                  pressed && styles.pressed,
                  disabled && styles.disabled,
                ]}
              >
                <Text style={styles.label}>{cleanLabel(c.label)}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    paddingTop: 26,
  },
  avatar: {
    position: 'absolute',
    right: 18,
    top: 0,
    zIndex: 2,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#3a3a3c',
    overflow: 'hidden',
  },
  panel: {
    backgroundColor: '#e8e8ed',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    overflow: 'hidden',
    minHeight: 132,
  },
  option: {
    paddingVertical: 20,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.18)',
  },
  pressed: {
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  disabled: { opacity: 0.5 },
  label: {
    color: '#1a1a1a',
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
});
