/**
 * Fake Call Service
 * 
 * Schedules realistic dummy calls to extricate users from uncomfortable situations.
 * Integrates with expo-notifications for background triggers and handles pre-recorded audio playback.
 */

import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Audio } from 'expo-av';

class FakeCallService {
  private sound: Audio.Sound | null = null;
  private notificationSubscription: Notifications.Subscription | null = null;

  init() {
    // Listen for notification interactions to launch fake call screen
    this.notificationSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        if (data && data.type === 'fake-call') {
          router.navigate('/fake-call');
        }
      }
    );
  }

  cleanup() {
    if (this.notificationSubscription) {
      this.notificationSubscription.remove();
    }
    this.stopCallAudio();
  }

  /**
   * Schedule a fake call after a delay (in seconds)
   */
  async scheduleFakeCall(seconds: number, callerName: string = 'Mom'): Promise<string> {
    const triggerId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Incoming Call: ${callerName}`,
        body: 'Tap to answer',
        data: { type: 'fake-call', callerName },
        sound: true,
        categoryIdentifier: 'fake-call',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + seconds * 1000),
      },
    });

    console.log(`📞 Fake call scheduled in ${seconds}s with ID: ${triggerId}`);
    return triggerId;
  }

  /**
   * Cancel a scheduled fake call
   */
  async cancelScheduledCall(id: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(id);
    console.log(`📞 Cancelled scheduled fake call: ${id}`);
  }

  /**
   * Play ringtone audio
   */
  async playRingtone() {
    try {
      if (this.sound) {
        await this.sound.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        require('../assets/sounds/ringtone.mp3'),
        { isLooping: true }
      );
      this.sound = sound;
      await this.sound.playAsync();
    } catch (error) {
      console.warn('Ringtone failed to play (mock mode):', error);
    }
  }

  /**
   * Play pre-recorded phone conversation voice
   */
  async playConversationVoice() {
    try {
      if (this.sound) {
        await this.sound.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        require('../assets/sounds/conversation.mp3'),
        { isLooping: false }
      );
      this.sound = sound;
      await this.sound.playAsync();
    } catch (error) {
      console.warn('Conversation voice failed to play (mock mode):', error);
    }
  }

  /**
   * Stop any playing audio
   */
  async stopCallAudio() {
    try {
      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
      }
    } catch (error) {
      console.error('Failed to stop call audio:', error);
    }
  }
}

export const fakeCallService = new FakeCallService();
export type { FakeCallService };
