import React from 'react';
import { Image } from 'react-native';

const gem = require('../../assets/gems/gem.png');

type Props = {
  size?: number;
};

/** Ícone da moeda (gemas). */
export function GemIcon({ size = 16 }: Props) {
  return (
    <Image
      source={gem}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="gemas"
    />
  );
}
