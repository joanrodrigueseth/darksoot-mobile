import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../theme/ThemeContext';
import { PhoneShell } from '../phone/PhoneShell';

type Props = {
  topInset: number;
};

export function AppsPanel({ topInset }: Props) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.bgDeep,
          paddingTop: topInset + 8,
        },
      ]}
    >
      <PhoneShell />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
});
