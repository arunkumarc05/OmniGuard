/**
 * Shake Detection Service
 * 
 * Uses the device Accelerometer (expo-sensors) to detect panic shakes.
 * Triggers an emergency countdown if 5 rapid shakes are detected within 3 seconds.
 */

import { Accelerometer } from 'expo-sensors';
import { Subscription } from 'expo-sensors/build/DeviceSensor';

class ShakeDetectorService {
  private subscription: Subscription | null = null;
  private shakeCount = 0;
  private lastShakeTime = 0;
  private onShakeCallback: (() => void) | null = null;
  
  // Configuration
  private SHAKE_THRESHOLD = 2.2; // G-force threshold (1.0 is gravity)
  private SHAKE_WINDOW_MS = 3000; // 3 second window to count shakes
  private SHAKE_COUNT_REQUIRED = 5; // Number of shakes required
  private DEBOUNCE_MS = 5000; // Pause detection for 5s after triggering
  private isThrottled = false;

  /**
   * Start listening to device motion
   */
  start(onShake: () => void, sensitivity: 'low' | 'medium' | 'high' = 'medium'): void {
    this.onShakeCallback = onShake;
    
    // Adjust threshold based on sensitivity settings
    if (sensitivity === 'high') {
      this.SHAKE_THRESHOLD = 1.8;
      this.SHAKE_COUNT_REQUIRED = 4;
    } else if (sensitivity === 'low') {
      this.SHAKE_THRESHOLD = 2.6;
      this.SHAKE_COUNT_REQUIRED = 6;
    } else {
      this.SHAKE_THRESHOLD = 2.2;
      this.SHAKE_COUNT_REQUIRED = 5;
    }

    Accelerometer.setUpdateInterval(100); // 10 pings per second is ideal

    if (this.subscription) {
      this.subscription.remove();
    }

    this.subscription = Accelerometer.addListener(data => {
      if (this.isThrottled) return;

      const { x, y, z } = data;
      // Calculate total force (g-force)
      const force = Math.sqrt(x * x + y * y + z * z);

      if (force > this.SHAKE_THRESHOLD) {
        const now = Date.now();
        
        // Reset shake count if window expired
        if (now - this.lastShakeTime > this.SHAKE_WINDOW_MS) {
          this.shakeCount = 0;
        }

        this.shakeCount++;
        this.lastShakeTime = now;

        console.log(`Shake detected! Count: ${this.shakeCount}/${this.SHAKE_COUNT_REQUIRED}, Force: ${force.toFixed(2)}g`);

        if (this.shakeCount >= this.SHAKE_COUNT_REQUIRED) {
          console.log('🚨 Panic shake threshold met! Triggering SOS.');
          this.triggerSOS();
        }
      }
    });
  }

  /**
   * Stop shake detection
   */
  stop(): void {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.shakeCount = 0;
    this.onShakeCallback = null;
  }

  private triggerSOS(): void {
    if (this.onShakeCallback) {
      this.onShakeCallback();
    }
    
    // Throttle further triggers
    this.isThrottled = true;
    this.shakeCount = 0;
    setTimeout(() => {
      this.isThrottled = false;
    }, this.DEBOUNCE_MS);
  }
}

export const shakeDetectorService = new ShakeDetectorService();
