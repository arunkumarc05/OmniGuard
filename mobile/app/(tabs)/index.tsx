/**
 * Home Screen
 * 
 * Featuring:
 * - Direct safety state monitoring (I'M SAFE / SOS)
 * - Voice Detection status bar
 * - Central pulsing SafetyButton with hold trigger
 * - Quick Action panel: Fake Call launcher, Stealth mode toggle, Test mode toggle
 * - Automatic routing redirect to /emergency on trigger
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { SafetyButton } from '../../components/home/SafetyButton';
import { ListeningIndicator } from '../../components/home/ListeningIndicator';
import { voiceDetectionEngine } from '../../services/voiceDetection';
import { emergencyTriggerService, SOSState } from '../../services/emergencyTrigger';
import { fakeCallService } from '../../services/fakeCallService';

export default function HomeScreen() {
  const { user, setLocalSettings } = useAuth();
  const router = useRouter();

  // Voice detection listening status
  const [isListening, setIsListening] = useState(false);
  const [sosState, setSosState] = useState<SOSState>('idle');

  // Monitor voice engine and emergency trigger status
  useEffect(() => {
    // 1. Subscribe to emergency status
    const unsubscribeSOS = emergencyTriggerService.subscribe((state) => {
      setSosState(state);
      if (state === 'countdown' || state === 'triggering' || state === 'active') {
        router.navigate('/emergency');
      }
    });

    // 2. Start continuous voice recognition
    startVoiceEngine();

    return () => {
      unsubscribeSOS();
      voiceDetectionEngine.stopListening();
    };
  }, [user?.settings?.sensitivity, user?.settings?.language]);

  const startVoiceEngine = async () => {
    if (!user) return;
    
    // Fetch user phrases
    // In dev / mock, default is loaded. We configure the engine
    voiceDetectionEngine.configure({
      triggerPhrases: ['help help', 'emergency', 'omniguard help'], // Fallback defaults
      sensitivity: user.settings?.sensitivity || 'medium',
      locale: user.settings?.language || 'en-US',
    });

    const success = await voiceDetectionEngine.startListening((phrase) => {
      console.log('🚨 Voice trigger detected: ', phrase);
      handleTriggerSOS('voice', phrase);
    });

    setIsListening(success);
  };

  const handleTriggerSOS = (method: string, phrase?: string) => {
    emergencyTriggerService.triggerSOS(method, phrase);
  };

  const handleCancelSOS = () => {
    // Requires safe word verification, which is handled on the Active Emergency screen.
    router.navigate('/emergency');
  };

  const handleToggleListening = () => {
    if (isListening) {
      voiceDetectionEngine.stopListening();
      setIsListening(false);
    } else {
      startVoiceEngine();
    }
  };

  const handleToggleStealthMode = async () => {
    if (!user) return;
    const current = user.settings?.stealthMode || false;
    await setLocalSettings({ stealthMode: !current });
    Alert.alert(
      !current ? 'Stealth Mode Enabled' : 'Stealth Mode Disabled',
      !current 
        ? 'In an emergency, notifications and recording will trigger with zero visible indications on your screen.'
        : 'Emergency screens will display normally when triggered.'
    );
  };

  const handleToggleTestMode = async () => {
    if (!user) return;
    const current = user.settings?.testMode || false;
    await setLocalSettings({ testMode: !current });
    Alert.alert(
      !current ? 'Test Mode Enabled' : 'Test Mode Disabled',
      !current 
        ? 'SMS, calls, and notifications will be simulated in backend sandbox.'
        : 'Emergency triggers will send actual Twilio notifications to your contacts.'
    );
  };

  const handleTriggerFakeCall = async () => {
    // Schedule a fake call in 5 seconds
    await fakeCallService.scheduleFakeCall(5, 'Dad');
    Alert.alert('Incoming Call Scheduled', 'A simulated call from "Dad" will arrive in 5 seconds.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Hello,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
          <TouchableOpacity 
            style={styles.profileBadge}
            onPress={() => router.navigate('/(tabs)/settings')}
          >
            <MaterialCommunityIcons name="account-circle" size={40} color={Colors.dark.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Voice Listening Status Bar */}
        <TouchableOpacity style={styles.indicatorWrapper} onPress={handleToggleListening}>
          <ListeningIndicator 
            isListening={isListening} 
            sensitivity={user?.settings?.sensitivity || 'medium'} 
          />
        </TouchableOpacity>

        {/* Central Safety SOS Button */}
        <View style={styles.buttonContainer}>
          <SafetyButton 
            onTriggerSOS={() => handleTriggerSOS('manual')} 
            onCancelSOS={handleCancelSOS}
            status={sosState === 'idle' ? 'idle' : sosState === 'countdown' ? 'countdown' : sosState === 'triggering' ? 'triggering' : 'active'}
          />
        </View>

        <Text style={styles.helperText}>
          {sosState === 'idle' ? 'Press and hold button for 3s to trigger manual SOS' : 'SOS Activation process started'}
        </Text>

        {/* Quick Actions Panel */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Safeguards</Text>
          
          <View style={styles.actionsGrid}>
            {/* Fake Call Trigger */}
            <TouchableOpacity style={styles.actionCard} onPress={handleTriggerFakeCall}>
              <View style={[styles.actionIconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <MaterialCommunityIcons name="phone-incoming" size={24} color={Colors.dark.info} />
              </View>
              <Text style={styles.actionTitle}>Fake Call</Text>
              <Text style={styles.actionDesc}>Schedule a dummy call to excuse yourself</Text>
            </TouchableOpacity>

            {/* Stealth Mode */}
            <TouchableOpacity style={styles.actionCard} onPress={handleToggleStealthMode}>
              <View style={[
                styles.actionIconWrapper, 
                user?.settings?.stealthMode 
                  ? { backgroundColor: 'rgba(229, 62, 62, 0.15)' } 
                  : { backgroundColor: 'rgba(110, 118, 129, 0.15)' }
              ]}>
                <MaterialCommunityIcons 
                  name={user?.settings?.stealthMode ? 'incognito' : 'incognito-off'} 
                  size={24} 
                  color={user?.settings?.stealthMode ? Colors.dark.primary : Colors.dark.textSecondary} 
                />
              </View>
              <Text style={styles.actionTitle}>Stealth SOS</Text>
              <Text style={styles.actionDesc}>
                {user?.settings?.stealthMode ? 'Stealth Mode Active' : 'Trigger SOS silently'}
              </Text>
            </TouchableOpacity>

            {/* Test Mode */}
            <TouchableOpacity style={styles.actionCard} onPress={handleToggleTestMode}>
              <View style={[
                styles.actionIconWrapper, 
                user?.settings?.testMode 
                  ? { backgroundColor: 'rgba(245, 158, 11, 0.15)' } 
                  : { backgroundColor: 'rgba(110, 118, 129, 0.15)' }
              ]}>
                <MaterialCommunityIcons 
                  name={user?.settings?.testMode ? 'flask-outline' : 'flask-empty-outline'} 
                  size={24} 
                  color={user?.settings?.testMode ? Colors.dark.warning : Colors.dark.textSecondary} 
                />
              </View>
              <Text style={styles.actionTitle}>Test Mode</Text>
              <Text style={styles.actionDesc}>
                {user?.settings?.testMode ? 'Testing Mode Active' : 'Enable dry run testing'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  welcomeText: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
  },
  userName: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.text,
  },
  profileBadge: {
    padding: 4,
  },
  indicatorWrapper: {
    marginBottom: Spacing.xl,
  },
  buttonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.xl,
    height: 240,
  },
  helperText: {
    textAlign: 'center',
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing['2xl'],
  },
  quickActions: {
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  actionsGrid: {
    gap: Spacing.md,
  },
  actionCard: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  actionIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
  },
  actionDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    flex: 1,
    marginLeft: Spacing.xs,
  },
});
