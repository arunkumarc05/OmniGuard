/**
 * Onboarding Step 1 — Permissions Setup
 * 
 * Explains and requests all essential permissions for OmniGuard's operations:
 * Microphone, Location, Speech Recognition, and Push Notifications.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { locationService } from '../../services/locationService';
import { audioRecorderService } from '../../services/audioRecorder';
import { voiceDetectionEngine } from '../../services/voiceDetection';
import { notificationService } from '../../services/notificationService';

interface PermissionStepProps {
  onNext: () => void;
}

type PermissionStatus = 'prompt' | 'granted' | 'denied';

export const PermissionStep: React.FC<PermissionStepProps> = ({ onNext }) => {
  const [micPermission, setMicPermission] = useState<PermissionStatus>('prompt');
  const [locationPermission, setLocationPermission] = useState<PermissionStatus>('prompt');
  const [speechPermission, setSpeechPermission] = useState<PermissionStatus>('prompt');
  const [notificationPermission, setNotificationPermission] = useState<PermissionStatus>('prompt');
  const [isProcessing, setIsProcessing] = useState(false);

  // Check existing permission statuses on mount
  useEffect(() => {
    checkInitialPermissions();
  }, []);

  const checkInitialPermissions = async () => {
    // Basic checks
    // We can assume prompt status initially, or do active check.
    // For simplicity, we trigger the request directly, which acts as check.
  };

  const handleRequestLocation = async () => {
    setIsProcessing(true);
    const granted = await locationService.requestPermissions();
    setLocationPermission(granted ? 'granted' : 'denied');
    setIsProcessing(false);
  };

  const handleRequestMic = async () => {
    setIsProcessing(true);
    const granted = await audioRecorderService.requestPermission();
    setMicPermission(granted ? 'granted' : 'denied');
    setIsProcessing(false);
  };

  const handleRequestSpeech = async () => {
    setIsProcessing(true);
    const granted = await voiceDetectionEngine.requestPermissions();
    setSpeechPermission(granted ? 'granted' : 'denied');
    setIsProcessing(false);
  };

  const handleRequestNotification = async () => {
    setIsProcessing(true);
    const token = await notificationService.registerForPushNotifications();
    setNotificationPermission(token ? 'granted' : 'denied');
    setIsProcessing(false);
  };

  const handleGrantAll = async () => {
    setIsProcessing(true);
    
    // Request sequentially
    const loc = await locationService.requestPermissions();
    setLocationPermission(loc ? 'granted' : 'denied');
    
    const mic = await audioRecorderService.requestPermission();
    setMicPermission(mic ? 'granted' : 'denied');

    const speech = await voiceDetectionEngine.requestPermissions();
    setSpeechPermission(speech ? 'granted' : 'denied');

    const notif = await notificationService.registerForPushNotifications();
    setNotificationPermission(notif ? 'granted' : 'denied');

    setIsProcessing(false);
  };

  const allGranted = 
    micPermission === 'granted' && 
    locationPermission === 'granted' && 
    speechPermission === 'granted' && 
    notificationPermission === 'granted';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Grant Lifeline Permissions</Text>
      <Text style={styles.subtitle}>
        OmniGuard runs entirely on-device and requires these permissions to protect you. No data is shared until an emergency is triggered.
      </Text>

      <View style={styles.list}>
        {/* Location Permission */}
        <TouchableOpacity 
          style={[
            styles.card, 
            locationPermission === 'granted' && styles.cardGranted,
            locationPermission === 'denied' && styles.cardDenied
          ]}
          onPress={handleRequestLocation}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="map-marker-radius" 
              size={28} 
              color={locationPermission === 'granted' ? Colors.dark.safe : Colors.dark.textSecondary} 
            />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Background Location</Text>
            <Text style={styles.cardDesc}>Streams your live GPS to trusted contacts during an active SOS.</Text>
          </View>
          <View style={styles.statusContainer}>
            {locationPermission === 'granted' ? (
              <MaterialCommunityIcons name="check-circle" size={24} color={Colors.dark.safe} />
            ) : locationPermission === 'denied' ? (
              <MaterialCommunityIcons name="close-circle" size={24} color={Colors.dark.primary} />
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.dark.textTertiary} />
            )}
          </View>
        </TouchableOpacity>

        {/* Microphone Permission */}
        <TouchableOpacity 
          style={[
            styles.card, 
            micPermission === 'granted' && styles.cardGranted,
            micPermission === 'denied' && styles.cardDenied
          ]}
          onPress={handleRequestMic}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="microphone" 
              size={28} 
              color={micPermission === 'granted' ? Colors.dark.safe : Colors.dark.textSecondary} 
            />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Ambient Audio Recording</Text>
            <Text style={styles.cardDesc}>Records ambient sound for analysis and evidence collection once SOS triggers.</Text>
          </View>
          <View style={styles.statusContainer}>
            {micPermission === 'granted' ? (
              <MaterialCommunityIcons name="check-circle" size={24} color={Colors.dark.safe} />
            ) : micPermission === 'denied' ? (
              <MaterialCommunityIcons name="close-circle" size={24} color={Colors.dark.primary} />
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.dark.textTertiary} />
            )}
          </View>
        </TouchableOpacity>

        {/* Speech Recognition Permission */}
        <TouchableOpacity 
          style={[
            styles.card, 
            speechPermission === 'granted' && styles.cardGranted,
            speechPermission === 'denied' && styles.cardDenied
          ]}
          onPress={handleRequestSpeech}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="account-voice" 
              size={28} 
              color={speechPermission === 'granted' ? Colors.dark.safe : Colors.dark.textSecondary} 
            />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Speech Recognition</Text>
            <Text style={styles.cardDesc}>Listens locally for your custom wake phrase to start hands-free SOS.</Text>
          </View>
          <View style={styles.statusContainer}>
            {speechPermission === 'granted' ? (
              <MaterialCommunityIcons name="check-circle" size={24} color={Colors.dark.safe} />
            ) : speechPermission === 'denied' ? (
              <MaterialCommunityIcons name="close-circle" size={24} color={Colors.dark.primary} />
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.dark.textTertiary} />
            )}
          </View>
        </TouchableOpacity>

        {/* Notification Permission */}
        <TouchableOpacity 
          style={[
            styles.card, 
            notificationPermission === 'granted' && styles.cardGranted,
            notificationPermission === 'denied' && styles.cardDenied
          ]}
          onPress={handleRequestNotification}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="bell-ring" 
              size={28} 
              color={notificationPermission === 'granted' ? Colors.dark.safe : Colors.dark.textSecondary} 
            />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Push Alerts & Status</Text>
            <Text style={styles.cardDesc}>Used to keep voice service alive and receive critical emergency status updates.</Text>
          </View>
          <View style={styles.statusContainer}>
            {notificationPermission === 'granted' ? (
              <MaterialCommunityIcons name="check-circle" size={24} color={Colors.dark.safe} />
            ) : notificationPermission === 'denied' ? (
              <MaterialCommunityIcons name="close-circle" size={24} color={Colors.dark.primary} />
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.dark.textTertiary} />
            )}
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        {isProcessing ? (
          <ActivityIndicator size="large" color={Colors.dark.primary} />
        ) : !allGranted ? (
          <TouchableOpacity style={styles.grantAllButton} onPress={handleGrantAll}>
            <Text style={styles.buttonTextText}>Grant All Permissions</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.nextButton} onPress={onNext}>
            <Text style={styles.buttonText}>Continue</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={Colors.dark.textInverse} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.sizes.sm * Typography.lineHeights.normal,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing['2xl'],
  },
  list: {
    flex: 1,
    gap: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  cardGranted: {
    borderColor: 'rgba(34, 197, 94, 0.4)',
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  cardDenied: {
    borderColor: 'rgba(229, 62, 62, 0.4)',
    backgroundColor: 'rgba(229, 62, 62, 0.05)',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: '#222830',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    lineHeight: 16,
  },
  statusContainer: {
    marginLeft: Spacing.sm,
  },
  footer: {
    paddingVertical: Spacing['2xl'],
    alignItems: 'center',
  },
  grantAllButton: {
    width: '100%',
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButton: {
    width: '100%',
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  buttonTextText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
  },
  buttonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.textInverse,
  },
});
