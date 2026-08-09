/**
 * Onboarding Step 4 — Voice Trigger Setup
 * 
 * Configures the zero-touch activation settings:
 * Voice trigger phrases, voice detection sensitivity, language locale,
 * a cancellation safe word, and an interactive mic testing sandbox.
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { voiceDetectionEngine } from '../../services/voiceDetection';

interface TriggerData {
  phrases: string[];
  safeWord: string;
  sensitivity: 'low' | 'medium' | 'high';
  language: string;
}

interface TriggerPhraseStepProps {
  data: TriggerData;
  onChange: (data: Partial<TriggerData>) => void;
  onSubmit: () => void;
  onBack: () => void;
}

export const TriggerPhraseStep: React.FC<TriggerPhraseStepProps> = ({ data, onChange, onSubmit, onBack }) => {
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState('');
  const [testSuccess, setTestSuccess] = useState(false);

  // Stop testing when unmounting
  useEffect(() => {
    return () => {
      voiceDetectionEngine.stopListening();
    };
  }, []);

  const handlePhraseChange = (text: string, index: number) => {
    const updatedPhrases = [...data.phrases];
    updatedPhrases[index] = text;
    onChange({ phrases: updatedPhrases });
  };

  const handleToggleTestMic = async () => {
    if (isTesting) {
      voiceDetectionEngine.stopListening();
      setIsTesting(false);
      return;
    }

    setTestResult('Listening...');
    setTestSuccess(false);
    setIsTesting(true);

    // Configure the engine with current configurations
    voiceDetectionEngine.configure({
      triggerPhrases: data.phrases,
      sensitivity: data.sensitivity,
      locale: data.language,
    });

    const success = await voiceDetectionEngine.startListening((matchedPhrase) => {
      setTestResult(`Matched: "${matchedPhrase}"!`);
      setTestSuccess(true);
      voiceDetectionEngine.stopListening();
      setIsTesting(false);
    });

    if (!success) {
      setTestResult('Permission denied or microphone error');
      setIsTesting(false);
    }
  };

  const isValid = 
    data.phrases.some(p => p.trim().length > 0) && 
    data.safeWord.trim().length >= 4;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Voice Trigger Activation</Text>
      <Text style={styles.subtitle}>
        Configure the phrases you will say in an emergency to trigger hands-free help. Keep them distinct.
      </Text>

      {/* Trigger Phrase Inputs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Trigger Phrases</Text>
        {data.phrases.map((phrase, index) => (
          <View key={index} style={styles.inputWrapper}>
            <MaterialCommunityIcons name="bullhorn" size={20} color={Colors.dark.primary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={`Trigger Phrase ${index + 1} (e.g. "help me now")`}
              placeholderTextColor={Colors.dark.textTertiary}
              value={phrase}
              onChangeText={(text) => handlePhraseChange(text, index)}
            />
          </View>
        ))}
      </View>

      {/* Safe Word Input */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cancellation Safe Word</Text>
        <Text style={styles.sectionDesc}>
          The secret word or phrase used to dismiss a false alarm. Must be at least 4 characters.
        </Text>
        <View style={styles.inputWrapper}>
          <MaterialCommunityIcons name="key" size={20} color={Colors.dark.safe} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="e.g. Strawberry (Case-insensitive)"
            placeholderTextColor={Colors.dark.textTertiary}
            value={data.safeWord}
            onChangeText={(text) => onChange({ safeWord: text })}
            secureTextEntry={false}
          />
        </View>
      </View>

      {/* Settings Grid (Sensitivity & Language) */}
      <View style={styles.grid}>
        {/* Sensitivity */}
        <View style={styles.gridCol}>
          <Text style={styles.sectionTitle}>Sensitivity</Text>
          <View style={styles.selectorRow}>
            {(['low', 'medium', 'high'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.selectorBtn, data.sensitivity === s && styles.selectorBtnActive]}
                onPress={() => onChange({ sensitivity: s })}
              >
                <Text style={[styles.selectorText, data.sensitivity === s && styles.selectorTextActive]}>
                  {s.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Language */}
        <View style={styles.gridCol}>
          <Text style={styles.sectionTitle}>Language Locale</Text>
          <View style={styles.selectorRow}>
            {[
              { code: 'en-US', label: 'EN' },
              { code: 'es-ES', label: 'ES' },
              { code: 'hi-IN', label: 'HI' },
              { code: 'ta-IN', label: 'TA' }
            ].map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[styles.selectorBtn, data.language === lang.code && styles.selectorBtnActive]}
                onPress={() => onChange({ language: lang.code })}
              >
                <Text style={[styles.selectorText, data.language === lang.code && styles.selectorTextActive]}>
                  {lang.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Interactive Mic Tester */}
      <View style={styles.sandbox}>
        <View style={styles.sandboxHeader}>
          <MaterialCommunityIcons name="microphone-settings" size={24} color={Colors.dark.primary} />
          <Text style={styles.sandboxTitle}>Trigger Phrase Sandbox</Text>
        </View>
        <Text style={styles.sandboxDesc}>
          Tap the test button and speak one of your trigger phrases to test how it works locally.
        </Text>
        
        <View style={styles.sandboxControls}>
          <TouchableOpacity 
            style={[styles.micBtn, isTesting && styles.micBtnActive]} 
            onPress={handleToggleTestMic}
          >
            {isTesting ? (
              <ActivityIndicator size="small" color={Colors.dark.text} />
            ) : (
              <MaterialCommunityIcons name="microphone" size={22} color={Colors.dark.textInverse} />
            )}
            <Text style={[styles.micBtnText, isTesting && styles.micBtnTextActive]}>
              {isTesting ? 'Listening...' : 'Test Wake Phrase'}
            </Text>
          </TouchableOpacity>

          {testResult ? (
            <View style={[styles.resultBadge, testSuccess ? styles.badgeSuccess : styles.badgePrompt]}>
              <MaterialCommunityIcons 
                name={testSuccess ? 'check-circle' : 'information-outline'} 
                size={16} 
                color={testSuccess ? Colors.dark.safe : Colors.dark.textSecondary} 
              />
              <Text style={[styles.resultText, testSuccess && styles.resultTextSuccess]}>
                {testResult}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.submitBtn, !isValid && styles.submitBtnDisabled]} 
          onPress={onSubmit}
          disabled={!isValid}
        >
          <Text style={styles.submitBtnText}>Complete Setup</Text>
          <MaterialCommunityIcons name="shield-check" size={20} color={isValid ? Colors.dark.textInverse : Colors.dark.textTertiary} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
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
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.sm,
    lineHeight: 16,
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
  grid: {
    flexDirection: 'column',
    gap: Spacing.md,
    marginBottom: Spacing['2xl'],
  },
  gridCol: {
    flex: 1,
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
  sandbox: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing['2xl'],
  },
  sandboxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  sandboxTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
  },
  sandboxDesc: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    lineHeight: 16,
    marginBottom: Spacing.md,
  },
  sandboxControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  micBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.primary,
    height: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },
  micBtnActive: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  micBtnText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.textInverse,
  },
  micBtnTextActive: {
    color: Colors.dark.text,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    height: 40,
    borderRadius: BorderRadius.md,
  },
  badgePrompt: {
    backgroundColor: '#222830',
  },
  badgeSuccess: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.2)',
  },
  resultText: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
  },
  resultTextSuccess: {
    color: Colors.dark.safe,
    fontWeight: Typography.weights.bold,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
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
  submitBtn: {
    flex: 2,
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  submitBtnDisabled: {
    backgroundColor: Colors.dark.surface,
    borderColor: Colors.dark.border,
    borderWidth: 1,
  },
  submitBtnText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
});
