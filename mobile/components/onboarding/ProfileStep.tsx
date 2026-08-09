/**
 * Onboarding Step 2 — Profile Setup
 * 
 * Captures user profile fields and medical details for emergency context:
 * Name, profile photo, blood type, allergies, and critical medical info.
 */

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

interface ProfileData {
  name: string;
  bloodType: string;
  allergies: string;
  medicalInfo: string;
  profilePhoto: string;
}

interface ProfileStepProps {
  data: ProfileData;
  onChange: (data: Partial<ProfileData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const BLOOD_TYPES = ['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const ProfileStep: React.FC<ProfileStepProps> = ({ data, onChange, onNext, onBack }) => {
  const [showBloodDropdown, setShowBloodDropdown] = useState(false);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Permission to access media library is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      onChange({ profilePhoto: result.assets[0].uri });
    }
  };

  const isFormValid = data.name.trim().length > 0;

  return (
    <KeyboardAvoidingView 
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Emergency Medical Profile</Text>
        <Text style={styles.subtitle}>
          This data will be shown to emergency responders and trusted contacts when you trigger an SOS alert.
        </Text>

        {/* Profile Image Picker */}
        <View style={styles.photoContainer}>
          <TouchableOpacity style={styles.photoPicker} onPress={handlePickImage}>
            {data.profilePhoto ? (
              <Image source={{ uri: data.profilePhoto }} style={styles.photo} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialCommunityIcons name="camera-plus" size={32} color={Colors.dark.textSecondary} />
                <Text style={styles.photoText}>Add Photo</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Name Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name *</Text>
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="account" size={20} color={Colors.dark.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={Colors.dark.textTertiary}
              value={data.name}
              onChangeText={(text) => onChange({ name: text })}
            />
          </View>
        </View>

        {/* Blood Type Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Blood Type</Text>
          <TouchableOpacity 
            style={styles.dropdownTrigger}
            onPress={() => setShowBloodDropdown(!showBloodDropdown)}
          >
            <MaterialCommunityIcons name="water" size={20} color={Colors.dark.primary} style={styles.inputIcon} />
            <Text style={[styles.dropdownValue, !data.bloodType && styles.placeholderText]}>
              {data.bloodType || 'Select blood type'}
            </Text>
            <MaterialCommunityIcons 
              name={showBloodDropdown ? 'chevron-up' : 'chevron-down'} 
              size={20} 
              color={Colors.dark.textSecondary} 
            />
          </TouchableOpacity>

          {showBloodDropdown && (
            <View style={styles.dropdownList}>
              {BLOOD_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.dropdownItem, data.bloodType === type && styles.dropdownItemActive]}
                  onPress={() => {
                    onChange({ bloodType: type });
                    setShowBloodDropdown(false);
                  }}
                >
                  <Text style={[styles.dropdownItemText, data.bloodType === type && styles.dropdownItemTextActive]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Allergies Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Allergies</Text>
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="alert-decagram" size={20} color={Colors.dark.warning} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Penicillin, Peanuts (or 'None')"
              placeholderTextColor={Colors.dark.textTertiary}
              value={data.allergies}
              onChangeText={(text) => onChange({ allergies: text })}
            />
          </View>
        </View>

        {/* Medical Conditions / Info */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Critical Medical Info</Text>
          <View style={[styles.inputWrapper, styles.multilineWrapper]}>
            <MaterialCommunityIcons name="medical-bag" size={20} color={Colors.dark.safe} style={[styles.inputIcon, styles.multilineIcon]} />
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="e.g. Asthma, Diabetes, Heart condition, Medications..."
              placeholderTextColor={Colors.dark.textTertiary}
              multiline
              numberOfLines={3}
              value={data.medicalInfo}
              onChangeText={(text) => onChange({ medicalInfo: text })}
            />
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.nextBtn, !isFormValid && styles.nextBtnDisabled]} 
            onPress={onNext}
            disabled={!isFormValid}
          >
            <Text style={styles.nextBtnText}>Continue</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={isFormValid ? Colors.dark.textInverse : Colors.dark.textTertiary} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing['4xl'],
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
    marginBottom: Spacing.xl,
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  photoPicker: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: {
    fontSize: 10,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: Spacing.md,
    height: 50,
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
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: Spacing.md,
    height: 50,
  },
  dropdownValue: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
  },
  placeholderText: {
    color: Colors.dark.textTertiary,
  },
  dropdownList: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginTop: Spacing.xs,
    padding: Spacing.xs,
    maxHeight: 200,
    overflow: 'scroll',
  },
  dropdownItem: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(229, 62, 62, 0.1)',
  },
  dropdownItemText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
  },
  dropdownItemTextActive: {
    color: Colors.dark.primary,
    fontWeight: Typography.weights.bold,
  },
  multilineWrapper: {
    height: 90,
    alignItems: 'flex-start',
    paddingVertical: Spacing.md,
  },
  multilineIcon: {
    marginTop: 2,
  },
  multilineInput: {
    height: '100%',
    textAlignVertical: 'top',
  },
  btnRow: {
    flexDirection: 'row',
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  backBtn: {
    flex: 1,
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },
  nextBtn: {
    flex: 2,
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  nextBtnDisabled: {
    backgroundColor: Colors.dark.surface,
    borderColor: Colors.dark.border,
    borderWidth: 1,
  },
  nextBtnText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
});
