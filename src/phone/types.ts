import type { Ionicons } from '@expo/vector-icons';
import type { ImageSourcePropType } from 'react-native';

export type PhoneAppId =
  | 'gallery'
  | 'phone'
  | 'contacts'
  | 'maps'
  | 'browser'
  | 'signal'
  | 'tema'
  | 'terminal'
  | 'vpn'
  | 'settings';

export type PhoneAppDef = {
  id: PhoneAppId;
  name: string;
  color: string;
  icon?: keyof typeof Ionicons.glyphMap;
  image?: ImageSourcePropType;
};

export type PhoneRoute = {
  id: PhoneAppId;
  params: Record<string, string>;
};
