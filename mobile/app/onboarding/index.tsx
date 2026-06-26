/**
 * Onboarding Layout / Wizard Page
 * 
 * Orchestrates the 4 onboarding steps:
 * 1. Permissions setup
 * 2. Medical profile details
 * 3. Emergency contacts list (max 5)
 * 4. Trigger words & cancellation safe word configuration
 * 
 * Saves configuration details to Firestore on completion and redirects to Tab Layout.
 */

import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { doc, setDoc, writeBatch, collection } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Colors } from '../../constants/theme';

// Steps
import { PermissionStep } from '../../components/onboarding/PermissionStep';
import { ProfileStep } from '../../components/onboarding/ProfileStep';
import { ContactsStep, EmergencyContact } from '../../components/onboarding/ContactsStep';
import { TriggerPhraseStep } from '../../components/onboarding/TriggerPhraseStep';

export default function OnboardingScreen() {
  const { user, refreshProfile, setOnboardingComplete } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);

  // Profile data state
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    bloodType: 'Unknown',
    allergies: '',
    medicalInfo: '',
    profilePhoto: '',
  });

  // Contacts state
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);

  // Trigger words state
  const [triggerData, setTriggerData] = useState({
    phrases: ['help help', 'emergency', 'omniguard help'],
    safeWord: '',
    sensitivity: 'medium' as 'low' | 'medium' | 'high',
    language: 'en-US',
  });

  const nextStep = () => setCurrentStep(prev => prev + 1);
  const prevStep = () => setCurrentStep(prev => Math.max(0, prev - 1));

  const handleCompleteSetup = async () => {
    if (!user) return;

    try {
      console.log('💾 Saving onboarding data to Firestore...');
      
      const batch = writeBatch(db);

      // 1. Save Profile info
      const userRef = doc(db, 'users', user.uid);
      batch.update(userRef, {
        name: profileData.name,
        profilePhoto: profileData.profilePhoto,
        bloodType: profileData.bloodType,
        allergies: profileData.allergies,
        medicalInfo: profileData.medicalInfo,
        onboardingComplete: true,
        // Update user settings
        settings: {
          language: triggerData.language,
          theme: 'dark',
          sensitivity: triggerData.sensitivity,
          stealthMode: false,
          testMode: true,
          evidenceRetentionDays: 90,
          safeWord: triggerData.safeWord.toLowerCase().trim(),
        }
      });

      // 2. Save Trigger Phrases as sub-collection or fields
      // For simplicity and matching Firestore rules:
      const phraseRef = doc(collection(db, `users/${user.uid}/triggerPhrases`), 'default');
      batch.set(phraseRef, {
        phrases: triggerData.phrases.filter(p => p.trim() !== ''),
        updatedAt: new Date().toISOString()
      });

      // 3. Save Emergency Contacts as sub-collection documents
      contacts.forEach(contact => {
        const contactRef = doc(collection(db, `users/${user.uid}/contacts`), contact.id);
        batch.set(contactRef, {
          name: contact.name,
          phone: contact.phone,
          email: contact.email,
          relationship: contact.relationship,
          priority: contact.priority,
          notifyViaSMS: contact.notifyViaSMS,
          notifyViaCall: contact.notifyViaCall,
          notifyViaPush: contact.notifyViaPush,
        });
      });

      await batch.commit();
      console.log('✅ Onboarding setup successfully committed');

      // Update Auth context state
      await setOnboardingComplete(true);
      await refreshProfile();

      // Redirect to main tabs (home)
      router.replace('/(tabs)');
    } catch (error) {
      console.error('❌ Failed to complete onboarding setup:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.progressContainer}>
        {[0, 1, 2, 3].map((stepIdx) => (
          <View 
            key={stepIdx} 
            style={[
              styles.progressBar, 
              stepIdx <= currentStep ? styles.progressBarActive : styles.progressBarInactive
            ]} 
          />
        ))}
      </View>

      <View style={styles.stepContainer}>
        {currentStep === 0 && (
          <PermissionStep onNext={nextStep} />
        )}
        {currentStep === 1 && (
          <ProfileStep 
            data={profileData} 
            onChange={(newData) => setProfileData(prev => ({ ...prev, ...newData }))} 
            onNext={nextStep} 
            onBack={prevStep} 
          />
        )}
        {currentStep === 2 && (
          <ContactsStep 
            contacts={contacts} 
            onChange={setContacts} 
            onNext={nextStep} 
            onBack={prevStep} 
          />
        )}
        {currentStep === 3 && (
          <TriggerPhraseStep 
            data={triggerData} 
            onChange={(newData) => setTriggerData(prev => ({ ...prev, ...newData }))} 
            onSubmit={handleCompleteSetup} 
            onBack={prevStep} 
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 15,
    gap: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressBarActive: {
    backgroundColor: Colors.dark.primary,
  },
  progressBarInactive: {
    backgroundColor: Colors.dark.border,
  },
  stepContainer: {
    flex: 1,
  },
});
