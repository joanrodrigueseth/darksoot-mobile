import React from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { openExternalUrl, splitTextWithUrls } from '../linking/openExternal';
import { useAppTheme } from '../theme/ThemeContext';

type Props = {
  text: string;
  style?: StyleProp<TextStyle>;
  linkStyle?: StyleProp<TextStyle>;
};

/** Renders text with tappable URLs that open externally. */
export function LinkedText({ text, style, linkStyle }: Props) {
  const { colors } = useAppTheme();
  const parts = splitTextWithUrls(text);

  return (
    <Text style={style}>
      {parts.map((part, i) =>
        part.url ? (
          <Text
            key={`l-${i}`}
            style={[
              { color: colors.cyan, textDecorationLine: 'underline' },
              linkStyle,
            ]}
            onPress={() => {
              void openExternalUrl(part.url!);
            }}
          >
            {part.text}
          </Text>
        ) : (
          <Text key={`t-${i}`}>{part.text}</Text>
        ),
      )}
    </Text>
  );
}
