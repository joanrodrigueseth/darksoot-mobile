import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToChat(contactId: string) {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('Chat', { contactId });
}
