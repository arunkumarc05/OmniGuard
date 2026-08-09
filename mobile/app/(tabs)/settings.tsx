/**
 * Settings Screen
 * 
 * Configures profile information, custom trigger phrases, safe words, 
 * voice detection sensitivity, language locales, stealth mode toggles, and biometric locks.
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  Switch, 
  Alert 
} from 'react-native';
import { useAuth, UserProfile } from '../../contexts/AuthContext';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const { user, logout, setLocalSettings } = useAuth();
  
  // Settings Form State
  const [phrases, setPhrases] = useState<string[]>(['', '', '']);
  const [safeWord, setSafeWord] = useState('');
  const [biometricLock, setBiometricLock] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    // Load local lock setting
    const lockEnabled = await AsyncStorage.getItem('omniguard_app_lock_enabled');
    setBiometricLock(lockEnabled === 'true');

    // Load trigger phrases from Firestore
    try {
      const docRef = doc(db, `users/${user.uid}/triggerPhrases`, 'default');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().phrases) {
        const dbPhrases = docSnap.data().phrases as string[];
        const loadedPhrases = [...phrases];
        dbPhrases.forEach((p, idx) => {
          if (idx < 3) loadedPhrases[idx] = p;
        });
        setPhrases(loadedPhrases);
      }
    } catch (err) {
      console.warn('Failed to load trigger phrases:', err);
    }

    setSafeWord(user.settings?.safeWord || '');
  };

  const handlePhraseChange = (text: string, index: number) => {
    const updated = [...phrases];
    updated[index] = text;
    setPhrases(updated);
  };

  const handleToggleBiometrics = async (value: boolean) => {
    setBiometricLock(value);
    await AsyncStorage.setItem('omniguard_app_lock_enabled', value ? 'true' : 'false');
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    
    if (safeWord.trim().length < 4) {
      Alert.alert('Validation Error', 'Secret safe word must be at least 4 characters.');
      return;
    }

    setIsSaving(true);

    try {
      // 1. Update Profile Settings (Sensitivity/Language/SafeWord)
      await setLocalSettings({
        safeWord: safeWord.toLowerCase().trim()
      });

      // 2. Update trigger phrases in Firestore
      const docRef = doc(db, `users/${user.uid}/triggerPhrases`, 'default');
      await updateDoc(docRef, {
        phrases: phrases.filter(p => p.trim() !== ''),
        updatedAt: new Date().toISOString()
      });

      Alert.alert('Success', 'Safety configurations updated successfully.');
    } catch (error) {
      console.error('Save settings error:', error);
      Alert.alert('Error', 'Failed to update safety configurations.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of OmniGuard?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: logout }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Safety Center</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* User Card */}
        <View style={styles.userCard}>
          <MaterialCommunityIcons name="account-circle-outline" size={56} color={Colors.dark.primary} />
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userSub}>{user?.email}</Text>
            {user?.phone ? <Text style={styles.userSub}>{user?.phone}</Text> : null}
          </View>
        </View>

        {/* Trigger Phrases Config */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Voice Phrases</Text>
          <Text style={styles.sectionDesc}>Edit your 3 custom voice triggers below. Fuzzy matching is applied.</Text>
          
          {phrases.map((phrase, idx) => (
            <View key={idx} style={styles.inputWrapper}>
              <MaterialCommunityIcons name="bullhorn" size={18} color={Colors.dark.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={`Phrase ${idx + 1}`}
                placeholderTextColor={Colors.dark.textTertiary}
                value={phrase}
                onChangeText={(text) => handlePhraseChange(text, idx)}
              />
            </View>
          ))}
        </View>

        {/* Safe Word Config */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Secret Safe Word</Text>
          <Text style={styles.sectionDesc}>Used to cancel an active SOS or false alarm. Keep it secret.</Text>
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="key" size={18} color={Colors.dark.safe} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Strawberry"
              placeholderTextColor={Colors.dark.textTertiary}
              value={safeWord}
              onChangeText={setSafeWord}
            />
          </View>
        </View>

        {/* Sensitivity Configuration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Voice sensitivity</Text>
          <View style={styles.selectorRow}>
            {(['low', 'medium', 'high'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.selectorBtn, user?.settings?.sensitivity === s && styles.selectorBtnActive]}
                onPress={() => setLocalSettings({ sensitivity: s })}
              >
                <Text style={[styles.selectorText, user?.settings?.sensitivity === s && styles.selectorTextActive]}>
                  {s.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* System Settings & Toggles */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device Locks & Safety Options</Text>
          
          {/* Biometrics Lock Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={styles.toggleLabel}>PIN / Biometric App Lock</Text>
              <Text style={styles.toggleDesc}>Require unlock when resuming the application.</Text>
            </View>
            <Switch
              value={biometricLock}
              onValueChange={handleToggleBiometrics}
              trackColor={{ false: Colors.dark.border, true: Colors.dark.safe }}
              thumbColor={Colors.dark.text}
            />
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]} 
            onPress={handleSaveSettings}
            disabled={isSaving}
          >
            <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : 'Save Safety Configurations'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Log Out Account</Text>
          </TouchableOpacity>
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.dark.text,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing['4xl'],
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: Spacing.xl,
  },
  userInfo: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  userName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
  },
  userSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.md,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: Spacing.md,
    height: 48,
    marginBottom: Spacing.sm,
  },
  inputIcon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
    height: '100%',
  },
  selectorRow: {
    flexDirection: 'row',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  selectorBtn: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
  },
  selectorBtnActive: {
    backgroundColor: '#222830',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  selectorText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.textSecondary,
  },
  selectorTextActive: {
    color: Colors.dark.primary,
    fontWeight: Typography.weights.bold,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.dark.surface,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  toggleText: {
    flex: 1,
    marginRight: Spacing.md,
  },
  toggleLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
  },
  toggleDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginTop: 2,
    lineHeight: 14,
  },
  actionsContainer: {
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  saveBtn: {
    height: 50,
    backgroundColor: Colors.dark.primary,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  logoutBtn: {
    height: 50,
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  logoutBtnText: {
    color: Colors.dark.primaryLight,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
});
