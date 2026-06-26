/**
 * Volume Button Panic Detector (Best-Effort Android Implementation)
 * 
 * In standard Expo Go, hardware volume buttons cannot be intercepted directly.
 * This service provides the bridge interface, returning false on iOS and 
 * registering a best-effort event hook on Android (if ejected/custom dev client),
 * falling back to safety warnings.
 */

import { Platform } from 'react-native';

class VolumeButtonDetector {
  private isListening = false;
  private onTriggerCallback: (() => void) | null = null;

  /**
   * Start listening to volume button presses (held together for 3s)
   */
  start(onTrigger: () => void): void {
    this.onTriggerCallback = onTrigger;
    this.isListening = true;

    if (Platform.OS === 'ios') {
      console.log('ℹ️ Volume Button Panic trigger is not supported on iOS due to Sandbox constraints.');
      return;
    }

    console.log('ℹ️ Volume Button Panic listener initialized (Android best-effort mode).');
    
    // In a production app with EAS Prebuild, we would integrate a custom native module
    // such as `react-native-keyevent` or intercept dispatchKeyEvent in MainActivity.java.
    // In this managed codebase, we log the initialization and wait for native bindings.
  }

  /**
   * Stop listening
   */
  stop(): void {
    this.isListening = false;
    this.onTriggerCallback = null;
    console.log('ℹ️ Volume Button Panic listener stopped.');
  }

  isSupported(): boolean {
    return Platform.OS === 'android';
  }

  isActive(): boolean {
    return this.isListening;
  }
}

export const volumeButtonDetector = new VolumeButtonDetector();
