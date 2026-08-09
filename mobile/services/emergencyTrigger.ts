/**
 * Emergency Trigger Flow Orchestrator
 * 
 * Executes the 8-step safety chain:
 * Countdown -> GPS capture -> Audio record -> Backend SOS dispatch -> Socket.io connection -> Background tracking
 */

import { locationService } from './locationService';
import { audioRecorderService } from './audioRecorder';
import { socketService } from './socketService';
import { auth } from '../config/firebase';
import axios from 'axios';
import { safeHapticNotification } from '../utils/haptics';
import * as Haptics from 'expo-haptics';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export type SOSState = 'idle' | 'countdown' | 'triggering' | 'active' | 'cancelling';

export interface EmergencySession {
  id: string;
  startTime: string;
  socketRoomId: string;
  dashboardUrl: string;
  contactsNotified: string[];
}

type StateChangeListener = (state: SOSState, session: EmergencySession | null) => void;

class EmergencyTriggerService {
  private state: SOSState = 'idle';
  private currentSession: EmergencySession | null = null;
  private listeners: Set<StateChangeListener> = new Set();
  private countdownTimer: NodeJS.Timeout | null = null;
  private audioRecordTimer: NodeJS.Timeout | null = null;

  // Track trigger details during countdown
  private pendingTriggerDetails: { method: string; phrase?: string } | null = null;

  getState(): SOSState {
    return this.state;
  }

  getCurrentSession(): EmergencySession | null {
    return this.currentSession;
  }

  subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    // Call immediately with current state
    listener(this.state, this.currentSession);
    return () => this.listeners.delete(listener);
  }

  private updateState(newState: SOSState, session: EmergencySession | null = this.currentSession) {
    this.state = newState;
    this.currentSession = session;
    console.log(`🚨 SOS Service State Change: ${newState}`);
    this.listeners.forEach(listener => listener(newState, session));
  }

  /**
   * Initiate the emergency flow (triggers the 3-second countdown)
   */
  async triggerSOS(method: string, phrase?: string): Promise<void> {
    if (this.state !== 'idle') {
      console.warn('SOS flow is already active');
      return;
    }

    // Vibrate device to notify user that countdown has started
    safeHapticNotification(Haptics.NotificationFeedbackType.Warning);

    this.pendingTriggerDetails = { method, phrase };
    this.updateState('countdown');
  }

  /**
   * Cancel the countdown (user aborted before the 3 seconds elapsed)
   */
  cancelCountdown(): void {
    if (this.state !== 'countdown') return;
    
    if (this.countdownTimer) {
      clearTimeout(this.countdownTimer);
      this.countdownTimer = null;
    }
    
    safeHapticNotification(Haptics.NotificationFeedbackType.Success);
    this.pendingTriggerDetails = null;
    this.updateState('idle', null);
  }

  /**
   * Internal method called when the countdown completes and we must execute the SOS
   */
  async executeSOS(): Promise<void> {
    if (this.state !== 'countdown' || !this.pendingTriggerDetails) return;

    this.updateState('triggering');
    const { method, phrase } = this.pendingTriggerDetails;
    this.pendingTriggerDetails = null;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    try {
      console.log('🚨 Executing Emergency safety chain...');

      // 1. Get current location (fast and highest accuracy)
      const location = await locationService.getCurrentLocation();
      const lat = location?.coords.latitude || 0;
      const lng = location?.coords.longitude || 0;
      
      // Get human-readable address
      let address = 'Location unavailable';
      if (lat !== 0 && lng !== 0) {
        address = await locationService.reverseGeocode(lat, lng);
      }

      // 2. Start recording ambient audio evidence
      await audioRecorderService.startRecording();

      // 3. Authenticate against Backend API
      const fbUser = auth.currentUser;
      if (!fbUser) {
        throw new Error('User is not authenticated via Firebase');
      }
      const idToken = await fbUser.getIdToken();

      // 4. Send dispatch request to Backend API
      // We don't upload the audio file *yet* because recording has just started.
      // The backend will create the emergency event and notify contacts.
      // We will upload the audio file when the emergency is cancelled or after a 30-min timeout.
      const response = await axios.post(
        `${API_URL}/emergency/trigger`,
        {
          triggerMethod: method,
          triggerPhrase: phrase,
          latitude: lat,
          longitude: lng,
          address,
        },
        {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        }
      );

      const { success, emergency } = response.data;
      if (!success || !emergency) {
        throw new Error('API trigger did not return emergency details');
      }

      const session: EmergencySession = {
        id: emergency.id,
        startTime: new Date().toISOString(),
        socketRoomId: emergency.socketRoomId,
        dashboardUrl: emergency.dashboardUrl,
        contactsNotified: emergency.contactsNotified || [],
      };

      this.currentSession = session;
      this.updateState('active');

      // 5. Connect Socket.io client and join the live tracking room
      socketService.connect(idToken);
      socketService.joinEmergencyRoom(session.id);

      // 6. Start streaming GPS coordinates in the background
      await locationService.startBackgroundTracking(session.id);

      // 7. Auto-stop and upload audio after 30 minutes if not already resolved
      this.audioRecordTimer = setTimeout(async () => {
        await this.stopAndUploadEvidence();
      }, 30 * 60 * 1000);

    } catch (error: any) {
      console.error('❌ Failed to execute SOS safety chain:', error.response?.data || error.message);
      this.updateState('idle', null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      throw error;
    }
  }

  /**
   * Cancel an active emergency session (requires authorization)
   */
  async cancelSOS(status: 'resolved' | 'falseAlarm', safeWord?: string): Promise<boolean> {
    if (this.state !== 'active' || !this.currentSession) {
      console.warn('No active emergency session to cancel');
      return false;
    }

    this.updateState('cancelling');

    try {
      const fbUser = auth.currentUser;
      if (!fbUser) throw new Error('Not authenticated');
      const idToken = await fbUser.getIdToken();

      // Stop GPS Tracking
      await locationService.stopBackgroundTracking();
      locationService.stopForegroundTracking();

      // Stop audio recording and get the file
      const evidence = await this.stopAndUploadEvidence();

      // Call API to mark emergency as cancelled/resolved
      await axios.post(
        `${API_URL}/emergency/${this.currentSession.id}/cancel`,
        {
          status,
          safeWord,
          audioUrl: evidence?.audioUrl || undefined,
        },
        {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        }
      );

      console.log(`⏹️ Emergency resolved. Status: ${status}`);

      // Disconnect socket
      socketService.leaveEmergencyRoom();
      socketService.disconnect();

      if (this.audioRecordTimer) {
        clearTimeout(this.audioRecordTimer);
        this.audioRecordTimer = null;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      this.updateState('idle', null);
      return true;
    } catch (error: any) {
      console.error('❌ Failed to cancel emergency:', error.response?.data || error.message);
      this.updateState('active'); // Revert back to active if cancellation failed
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      throw error;
    }
  }

  /**
   * Helper to stop the recording and upload the evidence to Firebase Storage
   */
  private async stopAndUploadEvidence(): Promise<{ audioUrl: string | null } | null> {
    try {
      if (!this.currentSession) return null;
      const fbUser = auth.currentUser;
      if (!fbUser) return null;

      const recordDetails = await audioRecorderService.stopRecording();
      if (!recordDetails) return null;

      const audioUrl = await audioRecorderService.uploadAudio(
        recordDetails.localUri,
        fbUser.uid,
        this.currentSession.id
      );

      return { audioUrl };
    } catch (e) {
      console.error('Failed to stop and upload evidence:', e);
      return null;
    }
  }
}

export const emergencyTriggerService = new EmergencyTriggerService();
