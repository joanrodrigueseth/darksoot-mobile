import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProfilePanel } from '../components/ProfilePanel';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

/** Mantido para navegação direta; o perfil principal vive na aba PERFIL. */
export function ProfileScreen({ navigation }: Props) {
  return (
    <ProfilePanel showBack onBack={() => navigation.goBack()} />
  );
}
