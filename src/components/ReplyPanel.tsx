import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { StoryChoice } from '../api/client';
import { loadProfile } from '../profile/storage';
import { UserAvatar } from './UserAvatar';
import { Fonts } from '../theme/fonts';
import { useI18n } from '../i18n/I18nContext';
import { translateStory } from '../i18n/translate';
import { playChoiceSpecial, playChoiceSpecial1 } from '../audio/sounds';
import { refundGems, spendGems } from '../themes/storage';
import { notifyWarning } from '../notify/AppNotify';
import { GemIcon } from './GemIcon';

const premiumIcon = require('../../assets/chat/premium_icon.png');
const loveIcon = require('../../assets/chat/love_icon.png');

type Props = {
  choices: StoryChoice[];
  onSelect: (choice: StoryChoice) => void | Promise<void>;
  disabled?: boolean;
};

function cleanLabel(label: string): string {
  return label.replace(/^\s*[A-Za-z]\)\s*/, '').trim();
}

function isPremiumChoice(choice: StoryChoice): boolean {
  return Boolean(choice.premium) || (choice.priceGems ?? 0) > 0;
}

function premiumPrice(choice: StoryChoice): number {
  return choice.priceGems && choice.priceGems > 0 ? choice.priceGems : 15;
}

function choiceBadge(choice: StoryChoice) {
  if (choice.romantic) return loveIcon;
  if (isPremiumChoice(choice)) return premiumIcon;
  return null;
}

/** Painel de respostas no rodapé (estilo Duskwood/Moonvale). */
export function ReplyPanel({ choices, onSelect, disabled }: Props) {
  const locked = useRef(false);
  const { t } = useI18n();
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const panelOpacity = useRef(new Animated.Value(0)).current;
  const panelTranslate = useRef(new Animated.Value(28)).current;
  const avatarScale = useRef(new Animated.Value(0.85)).current;
  const optionAnimsRef = useRef<Animated.Value[]>([]);

  const choicesKey = useMemo(
    () => choices.map((c) => c.id).join('|'),
    [choices],
  );
  const hasPremium = choices.some(isPremiumChoice);

  if (optionAnimsRef.current.length !== choices.length) {
    optionAnimsRef.current = choices.map(
      (_, i) => optionAnimsRef.current[i] ?? new Animated.Value(0),
    );
  }

  useEffect(() => {
    void loadProfile().then((p) => setAvatarUri(p.avatarUri));
  }, []);

  useEffect(() => {
    if (hasPremium) void playChoiceSpecial();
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
  }, [choicesKey, hasPremium, panelOpacity, panelTranslate, avatarScale]);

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
          const premium = isPremiumChoice(c);
          const price = premiumPrice(c);
          const badge = choiceBadge(c);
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
                  void (async () => {
                    let charged = 0;
                    try {
                      if (premium) {
                        const paid = await spendGems(price);
                        if (!paid.ok) {
                          notifyWarning(
                            t('shop.noGems'),
                            t('chat.premiumCost', {
                              price,
                              gems: paid.wallet.gems,
                            }),
                          );
                          locked.current = false;
                          return;
                        }
                        charged = price;
                        void playChoiceSpecial1();
                      }
                      await Promise.resolve(onSelect(c));
                    } catch {
                      if (charged > 0) await refundGems(charged);
                    } finally {
                      setTimeout(() => {
                        locked.current = false;
                      }, 1500);
                    }
                  })();
                }}
                style={({ pressed }) => [
                  styles.option,
                  c.id === 'open_minigame' && styles.special,
                  i > 0 && styles.optionBorder,
                  pressed && styles.pressed,
                  disabled && styles.disabled,
                ]}
              >
                <View style={styles.labelRow}>
                  <Text
                    style={[
                      styles.label,
                      c.id === 'open_minigame' && styles.specialLabel,
                    ]}
                  >
                    {translateStory(cleanLabel(c.label))}
                  </Text>
                  {badge ? (
                    <Image
                      source={badge}
                      style={styles.choiceIcon}
                      resizeMode="contain"
                    />
                  ) : null}
                </View>
                {premium ? (
                  <View style={styles.priceChip}>
                    <GemIcon size={14} />
                    <Text style={styles.priceText}>{price}</Text>
                  </View>
                ) : null}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  choiceIcon: {
    width: 22,
    height: 22,
  },
  label: {
    color: '#1a1a1a',
    fontFamily: Fonts.regular,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
    flexShrink: 1,
  },
  special: {
    backgroundColor: 'rgba(92, 225, 255, 0.16)',
  },
  specialLabel: {
    color: '#0a5a70',
    fontWeight: '700',
  },
  priceChip: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  priceText: {
    color: '#1a1a1a',
    fontFamily: Fonts.semibold,
    fontSize: 13,
  },
});
