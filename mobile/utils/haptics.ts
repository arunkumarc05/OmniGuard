/**
 * Safe Haptics Utility
 * 
 * Provides platform-safe wrappers around expo-haptics.
 * Silently ignores haptics on Web to prevent UnavailabilityError crashes.
 */

import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const safeHapticImpact = async (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) => {
  if (Platform.OS !== 'web') {
    try {
      await Haptics.impactAsync(style);
    } catch {
      // Haptics unavailable on this device/platform
    }
  }
};

export const safeHapticNotification = async (type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success) => {
  if (Platform.OS !== 'web') {
    try {
      await Haptics.notificationAsync(type);
    } catch {
      // Haptics unavailable on this device/platform
    }
  }
};

export const safeHapticSelection = async () => {
  if (Platform.OS !== 'web') {
    try {
      await Haptics.selectionAsync();
    } catch {
      // Haptics unavailable on this device/platform
    }
  }
};
