/**
 * Fake Call Screen
 * 
 * Simulates a realistic incoming call UI to help users safely exit uncomfortable environments.
 * Plays a looping ringtone on mount, and transitions to a voice timer playing
 * pre-recorded call voice upon answering.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  Platform 
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fakeCallService } from '../services/fakeCallService';
import { safeHapticImpact, safeHapticNotification } from '../utils/haptics';
import * as Haptics from 'expo-haptics';

export default function FakeCallScreen() {
  const router = useRouter();
  const [callState, setCallState] = useState<'incoming' | 'active'>('incoming');
  const [timerVal, setTimerVal] = useState(0);
  const callTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Start playing ringtone on mount
    fakeCallService.playRingtone();
    
    return () => {
      // Clean up audio and stopwatch on unmount
      fakeCallService.stopCallAudio();
      if (callTimer.current) clearInterval(callTimer.current);
    };
  }, []);

  const handleDecline = () => {
    safeHapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    fakeCallService.stopCallAudio();
    router.replace('/(tabs)');
  };

  const handleAnswer = () => {
    safeHapticNotification(Haptics.NotificationFeedbackType.Success);
    setCallState('active');
    
    // Stop ringtone and play conversation simulation voice
    fakeCallService.playConversationVoice();
    
    // Start active call timer
    setTimerVal(0);
    callTimer.current = setInterval(() => {
      setTimerVal(prev => prev + 1);
    }, 1000);
  };

  const formatCallTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ─── RENDERS ──────────────────────────────────────────────────────────────

  if (callState === 'active') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.callerInfo}>
          <Text style={styles.callerName}>Dad</Text>
          <Text style={styles.callStatus}>{formatCallTime(timerVal)}</Text>
        </View>

        {/* Action Grid (Mute, Keypad, Speaker, etc.) */}
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="microphone-off" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>mute</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="dialpad" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>keypad</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="volume-high" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>speaker</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="plus" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>add call</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="video" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>video</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridButton}>
              <View style={styles.gridIconWrapper}>
                <MaterialCommunityIcons name="account-circle" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.gridLabel}>contacts</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* End Call Button */}
        <View style={styles.footer}>
          <TouchableOpacity style={[styles.circleBtn, styles.declineBtn]} onPress={handleDecline}>
            <MaterialCommunityIcons name="phone-hangup" size={32} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Incoming Screen
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.callerInfo}>
        <Text style={styles.callerName}>Dad</Text>
        <Text style={styles.callStatus}>OmniGuard Fake Call</Text>
      </View>

      <View style={styles.incomingFooter}>
        <View style={styles.buttonsRow}>
          {/* Decline Button */}
          <View style={styles.btnContainer}>
            <TouchableOpacity style={[styles.circleBtn, styles.declineBtn]} onPress={handleDecline}>
              <MaterialCommunityIcons name="phone-hangup" size={32} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.btnLabel}>Decline</Text>
          </View>

          {/* Answer Button */}
          <View style={styles.btnContainer}>
            <TouchableOpacity style={[styles.circleBtn, styles.answerBtn]} onPress={handleAnswer}>
              <MaterialCommunityIcons name="phone" size={32} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.btnLabel}>Answer</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C1C1E', // Dark grey representing call screen background
    justifyContent: 'space-between',
    paddingVertical: 60,
  },
  callerInfo: {
    alignItems: 'center',
    marginTop: 40,
  },
  callerName: {
    fontSize: 36,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  callStatus: {
    fontSize: 18,
    color: '#8A8A8E',
    marginTop: 8,
  },
  grid: {
    paddingHorizontal: 30,
    gap: 30,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  gridButton: {
    alignItems: 'center',
    width: 80,
  },
  gridIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#3A3A3C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  gridLabel: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  incomingFooter: {
    alignItems: 'center',
    marginBottom: 40,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 40,
  },
  btnContainer: {
    alignItems: 'center',
  },
  circleBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  declineBtn: {
    backgroundColor: '#FF3B30', // Standard Phone red
  },
  answerBtn: {
    backgroundColor: '#34C759', // Standard Phone green
  },
  btnLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 10,
    fontWeight: '500',
  },
});
