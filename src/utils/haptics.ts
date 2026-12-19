import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const ImpactStyle = Haptics.ImpactFeedbackStyle;
export const NotificationType = Haptics.NotificationFeedbackType;

export function hapticSelection(): void {
  if (Platform.OS === 'web') return;
  void Haptics.selectionAsync();
}

export function hapticImpact(
  style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light,
): void {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(style);
}

export function hapticNotification(type: Haptics.NotificationFeedbackType): void {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(type);
}
