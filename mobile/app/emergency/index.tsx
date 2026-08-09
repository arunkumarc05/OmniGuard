/**
 * Active Emergency Screen
 * 
 * Handles two states:
 * 1. Countdown Mode (3-second cancellable countdown to prevent false alarms).
 * 2. Active Mode (dispatches alerts, records ambient audio, streams location).
 * 
 * Stealth Mode:
 * If user enabled Stealth Mode in settings, the screen renders a fake calculator UI.
 * A triple tap on the calculator display reveals the Safe Word Cancellation form.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  SafeAreaView, 
  ActivityIndicator, 
  Alert 
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { emergencyTriggerService, SOSState, EmergencySession } from '../../services/emergencyTrigger';
import { locationService } from '../../services/locationService';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { safeHapticImpact, safeHapticNotification } from '../../utils/haptics';
import * as Haptics from 'expo-haptics';

export default function EmergencyScreen() {
  const { user } = useAuth();
  const router = useRouter();

  // Active SOS States
  const [sosState, setSosState] = useState<SOSState>('idle');
  const [session, setSession] = useState<EmergencySession | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [timerVal, setTimerVal] = useState(0);
  const [address, setAddress] = useState('Determining address...');

  // Safe Word Cancellation
  const [showCancelInput, setShowCancelInput] = useState(false);
  const [safeWordInput, setSafeWordInput] = useState('');
  const [cancellingLoading, setCancellingLoading] = useState(false);

  // Stealth Mode Interactions
  const [stealthActive, setStealthActive] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState('0');
  const calcTapCount = useRef(0);
  const calcTapTimer = useRef<NodeJS.Timeout | null>(null);

  // Timers
  const countdownTimer = useRef<NodeJS.Timeout | null>(null);
  const stopWatchTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Determine if stealth mode should be active
    if (user?.settings?.stealthMode) {
      setStealthActive(true);
    }

    // Subscribe to emergency orchestrator state changes
    const unsubscribe = emergencyTriggerService.subscribe((state, currentSession) => {
      setSosState(state);
      setSession(currentSession);

      if (state === 'idle') {
        router.replace('/(tabs)');
      }
    });

    // Handle countdown timer
    const currentState = emergencyTriggerService.getState();
    if (currentState === 'countdown') {
      startCountdown();
    } else if (currentState === 'active') {
      startStopwatch();
      fetchCurrentAddress();
    }

    return () => {
      cleanupTimers();
      unsubscribe();
    };
  }, []);

  // Sync state if it transitions from countdown to active
  useEffect(() => {
    if (sosState === 'active') {
      cleanupTimers();
      startStopwatch();
      fetchCurrentAddress();
    }
  }, [sosState]);

  const cleanupTimers = () => {
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    if (stopWatchTimer.current) clearInterval(stopWatchTimer.current);
  };

  const startCountdown = () => {
    setCountdown(3);
    countdownTimer.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimer.current!);
          // Execute the emergency
          triggerSOS();
          return 0;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        return prev - 1;
      });
    }, 1000);
  };

  const startStopwatch = () => {
    setTimerVal(0);
    stopWatchTimer.current = setInterval(() => {
      setTimerVal((prev) => prev + 1);
    }, 1000);
  };

  const fetchCurrentAddress = async () => {
    const loc = await locationService.getCurrentLocation();
    if (loc) {
      const addr = await locationService.reverseGeocode(loc.coords.latitude, loc.coords.longitude);
      setAddress(addr);
    }
  };

  const triggerSOS = async () => {
    try {
      await emergencyTriggerService.executeSOS();
    } catch (e) {
      Alert.alert('Activation Error', 'Failed to initialize emergency dispatch.');
    }
  };

  const handleAbortCountdown = () => {
    emergencyTriggerService.cancelCountdown();
  };

  const handleRevealCancelSOS = () => {
    setShowCancelInput(true);
  };

  const handleConfirmCancelSOS = async () => {
    if (!safeWordInput.trim()) {
      Alert.alert('Required Field', 'Please enter your safe word.');
      return;
    }

    setCancellingLoading(true);
    try {
      const success = await emergencyTriggerService.cancelSOS(
        'resolved', 
        safeWordInput.trim().toLowerCase()
      );
      if (success) {
        setSafeWordInput('');
        setShowCancelInput(false);
      }
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Incorrect secret safe word.';
      Alert.alert('Verification Failed', msg);
    } finally {
      setCancellingLoading(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Stealth Calculator Actions
  const handleCalcPress = (char: string) => {
    safeHapticImpact(Haptics.ImpactFeedbackStyle.Light);
    
    if (char === 'C') {
      setCalcDisplay('0');
      return;
    }

    if (calcDisplay === '0') {
      setCalcDisplay(char);
    } else {
      setCalcDisplay(prev => prev + char);
    }
  };

  const handleCalcHeaderPress = () => {
    // Secret trigger: Triple tap header within 2 seconds to show cancellation form
    calcTapCount.current += 1;
    
    if (calcTapTimer.current) {
      clearTimeout(calcTapTimer.current);
    }

    calcTapTimer.current = setTimeout(() => {
      calcTapCount.current = 0;
    }, 2000);

    if (calcTapCount.current >= 3) {
      safeHapticNotification(Haptics.NotificationFeedbackType.Success);
      setStealthActive(false);
      setShowCancelInput(true);
      calcTapCount.current = 0;
    }
  };

  // ─── RENDERS ──────────────────────────────────────────────────────────────

  // 1. Stealth Calculator Screen
  if (sosState === 'active' && stealthActive) {
    return (
      <SafeAreaView style={styles.stealthContainer}>
        {/* Fake Calculator Top Header */}
        <TouchableOpacity style={styles.fakeHeader} onPress={handleCalcHeaderPress} activeOpacity={1}>
          <Text style={styles.fakeHeaderTitle}>Calculator</Text>
        </TouchableOpacity>

        {/* Display */}
        <View style={styles.calcDisplayContainer}>
          <Text style={styles.calcDisplayText}>{calcDisplay}</Text>
        </View>

        {/* Buttons Grid */}
        <View style={styles.calcGrid}>
          {[['C', '(', ')', '/'], ['7', '8', '9', '*'], ['4', '5', '6', '-'], ['1', '2', '3', '+'], ['0', '.', '=', '']].map((row, rIdx) => (
            <View key={rIdx} style={styles.calcRow}>
              {row.map((btn, bIdx) => {
                if (btn === '') return <View key={bIdx} style={styles.calcButtonEmpty} />;
                return (
                  <TouchableOpacity 
                    key={bIdx} 
                    style={[styles.calcButton, btn === '=' && styles.calcButtonEqual]}
                    onPress={() => handleCalcPress(btn)}
                  >
                    <Text style={[styles.calcButtonText, btn === '=' && styles.calcButtonTextEqual]}>{btn}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  // 2. Countdown Screen
  if (sosState === 'countdown') {
    return (
      <SafeAreaView style={styles.countdownContainer}>
        <View style={styles.countdownContent}>
          <MaterialCommunityIcons name="alert" size={72} color={Colors.dark.warning} />
          
          <Text style={styles.countdownTitle}>SOS Activating</Text>
          <Text style={styles.countdownSubtitle}>Sending emergency alerts to contacts in:</Text>
          
          <View style={styles.numberCircle}>
            <Text style={styles.countdownNumber}>{countdown}</Text>
          </View>

          <TouchableOpacity style={styles.abortBtn} onPress={handleAbortCountdown}>
            <Text style={styles.abortBtnText}>ABORT ALERT</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 3. Normal Active Emergency UI
  return (
    <SafeAreaView style={styles.normalContainer}>
      <View style={styles.normalContent}>
        {/* Pulsing Alert Banner */}
        <View style={styles.alertBanner}>
          <MaterialCommunityIcons name="alert-circle" size={32} color={Colors.dark.text} />
          <Text style={styles.alertTitle}>OMNIGUARD ACTIVE SOS</Text>
        </View>

        {/* Duration StopWatch */}
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>Live Duration</Text>
          <Text style={styles.timerText}>{formatTimer(timerVal)}</Text>
        </View>

        {/* Status Indicators */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Dispatch Channels Status</Text>
          <View style={styles.statusRow}>
            <MaterialCommunityIcons name="check-circle" size={20} color={Colors.dark.safe} />
            <Text style={styles.statusLabel}>Tamper-Proof GPS Captured</Text>
          </View>
          <View style={styles.statusRow}>
            <MaterialCommunityIcons name="check-circle" size={20} color={Colors.dark.safe} />
            <Text style={styles.statusLabel}>Ambient Recording Active</Text>
          </View>
          <View style={styles.statusRow}>
            <MaterialCommunityIcons 
              name={session && session.contactsNotified.length > 0 ? 'check-circle' : 'circle-outline'} 
              size={20} 
              color={session && session.contactsNotified.length > 0 ? Colors.dark.safe : Colors.dark.textTertiary} 
            />
            <Text style={styles.statusLabel}>
              {session && session.contactsNotified.length > 0 
                ? `SMS Alerts Dispatched (${session.contactsNotified.filter(c=>c.startsWith('sms')).length})` 
                : 'SMS Alerts Dispatching...'}
            </Text>
          </View>
        </View>

        {/* Location Box */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Live Location Address</Text>
          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker" size={20} color={Colors.dark.primary} />
            <Text style={styles.locationText}>{address}</Text>
          </View>
        </View>

        {/* Resolution Cancellation Interface */}
        {showCancelInput ? (
          <View style={styles.cancelForm}>
            <Text style={styles.cancelTitle}>Enter Cancellation Safe Word</Text>
            <View style={styles.inputWrapper}>
              <MaterialCommunityIcons name="key" size={20} color={Colors.dark.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.cancelInput}
                placeholder="Secret Safe Word"
                placeholderTextColor={Colors.dark.textTertiary}
                value={safeWordInput}
                onChangeText={setSafeWordInput}
                autoCapitalize="none"
                secureTextEntry
              />
            </View>
            <View style={styles.cancelFormBtns}>
              <TouchableOpacity 
                style={styles.cancelFormAbort} 
                onPress={() => setShowCancelInput(false)}
                disabled={cancellingLoading}
              >
                <Text style={styles.cancelFormAbortText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.cancelFormConfirm} 
                onPress={handleConfirmCancelSOS}
                disabled={cancellingLoading}
              >
                {cancellingLoading ? (
                  <ActivityIndicator color={Colors.dark.textInverse} />
                ) : (
                  <Text style={styles.cancelFormConfirmText}>Resolve SOS</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.deactivateBtn} onPress={handleRevealCancelSOS}>
            <Text style={styles.deactivateBtnText}>Deactivate SOS</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Stealth Styles
  stealthContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  fakeHeader: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  fakeHeaderTitle: {
    color: '#888888',
    fontSize: Typography.sizes.sm,
  },
  calcDisplayContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: Spacing['2xl'],
  },
  calcDisplayText: {
    color: '#FFFFFF',
    fontSize: 56,
    fontWeight: '300',
  },
  calcGrid: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.sm,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  calcButton: {
    flex: 1,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcButtonEqual: {
    backgroundColor: '#FF9500',
  },
  calcButtonEmpty: {
    flex: 1,
  },
  calcButtonText: {
    color: '#FFFFFF',
    fontSize: Typography.sizes['2xl'],
    fontWeight: '400',
  },
  calcButtonTextEqual: {
    color: '#FFFFFF',
  },

  // Countdown Styles
  countdownContainer: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  countdownContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing['2xl'],
  },
  countdownTitle: {
    fontSize: Typography.sizes['3xl'],
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.text,
    marginTop: Spacing.md,
  },
  countdownSubtitle: {
    fontSize: Typography.sizes.base,
    color: Colors.dark.textSecondary,
    marginTop: Spacing.xs,
    marginBottom: Spacing['3xl'],
  },
  numberCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    borderColor: Colors.dark.warning,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing['4xl'],
  },
  countdownNumber: {
    fontSize: 64,
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.text,
  },
  abortBtn: {
    width: '100%',
    height: 54,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  abortBtnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    letterSpacing: 1,
  },

  // Active Normal Styles
  normalContainer: {
    flex: 1,
    backgroundColor: '#0F0000', // Deep danger red/black background
  },
  normalContent: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing['2xl'],
    paddingBottom: Spacing.xl,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.primary,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
    marginBottom: Spacing['2xl'],
  },
  alertTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.text,
    letterSpacing: 0.5,
  },
  timerBox: {
    alignItems: 'center',
    marginBottom: Spacing['3xl'],
  },
  timerLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timerText: {
    fontSize: 56,
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.text,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  cardHeader: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  statusLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.text,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  locationText: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  deactivateBtn: {
    height: 52,
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
  },
  deactivateBtnText: {
    color: Colors.dark.primaryLight,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },

  // Cancel Form
  cancelForm: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.lg,
    marginTop: 'auto',
  },
  cancelTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.inputBackground,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: Spacing.md,
    height: 48,
    marginBottom: Spacing.lg,
  },
  inputIcon: {
    marginRight: Spacing.sm,
  },
  cancelInput: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
  },
  cancelFormBtns: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  cancelFormAbort: {
    flex: 1,
    height: 46,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  cancelFormAbortText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
  },
  cancelFormConfirm: {
    flex: 2,
    height: 46,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dark.safe,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFormConfirmText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
});
