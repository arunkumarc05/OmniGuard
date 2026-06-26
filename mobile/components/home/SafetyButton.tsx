/**
 * SafetyButton Component
 * 
 * The core manual trigger button.
 * Supports a 3-second long press with visual feedback, haptic ticking,
 * and animations to prevent accidental activation.
 */

import React, { useRef, useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Animated, 
  Pressable 
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

interface SafetyButtonProps {
  onTriggerSOS: () => void;
  onCancelSOS: () => void;
  status: 'idle' | 'countdown' | 'triggering' | 'active';
}

export const SafetyButton: React.FC<SafetyButtonProps> = ({ 
  onTriggerSOS, 
  onCancelSOS, 
  status 
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pressTimer = useRef<NodeJS.Timeout | null>(null);

  // Pulse animation for active/listening states
  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    
    if (status === 'idle' || status === 'active') {
      pulseAnim.setValue(1);
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: status === 'active' ? 1000 : 2000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: status === 'active' ? 1000 : 2000,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
    } else {
      pulseAnim.setValue(1);
    }

    return () => {
      if (animation) {
        animation.stop();
      }
    };
  }, [status]);

  const handlePressIn = () => {
    if (status === 'active' || status === 'triggering') return;
    
    setIsPressing(true);
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 3000, // 3 seconds to full trigger
        useNativeDriver: false,
      })
    ]).start();

    // Trigger haptic tick every 500ms
    let ticks = 0;
    const interval = setInterval(() => {
      if (ticks < 6) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        ticks++;
      } else {
        clearInterval(interval);
      }
    }, 500);

    pressTimer.current = setTimeout(() => {
      clearInterval(interval);
      setIsPressing(false);
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
      progressAnim.setValue(0);
      onTriggerSOS();
    }, 3000);
  };

  const handlePressOut = () => {
    if (status === 'active' || status === 'triggering') return;

    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    
    setIsPressing(false);
    
    // Animate back to default state
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: false,
      })
    ]).start();
  };

  const getButtonColor = () => {
    if (status === 'active') return Colors.dark.primary;
    if (status === 'countdown' || status === 'triggering') return Colors.dark.warning;
    return Colors.dark.safe;
  };

  const getButtonText = () => {
    if (status === 'active') return 'SOS ACTIVE';
    if (isPressing) return 'HOLD FOR SOS...';
    return 'I\'M SAFE';
  };

  // Interpolate progress to border height/width or percentage display
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.container}>
      {/* Pulse Outer Rings */}
      {(status === 'idle' || status === 'active') && (
        <Animated.View 
          style={[
            styles.pulseRing, 
            {
              transform: [{ scale: pulseAnim }],
              borderColor: getButtonColor(),
              opacity: pulseAnim.interpolate({
                inputRange: [1, 1.15],
                outputRange: [0.4, 0]
              })
            }
          ]} 
        />
      )}

      {/* Main Trigger Button */}
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          style={[
            styles.button, 
            { backgroundColor: getButtonColor() }
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={() => {
            if (status === 'active') {
              onCancelSOS();
            }
          }}
        >
          <MaterialCommunityIcons 
            name={status === 'active' ? 'alert-octagon' : 'shield-check'} 
            size={44} 
            color={Colors.dark.textInverse} 
          />
          <Text style={styles.btnText}>{getButtonText()}</Text>
          {isPressing && (
            <Text style={styles.timerText}>Release to abort</Text>
          )}
        </Pressable>
      </Animated.View>

      {/* Press Progress Bar Indicator */}
      {isPressing && (
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressWidth, backgroundColor: Colors.dark.primary }]} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 220,
    height: 220,
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 8,
  },
  button: {
    width: 190,
    height: 190,
    borderRadius: 95,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  btnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.extrabold,
    color: Colors.dark.textInverse,
    marginTop: Spacing.sm,
    letterSpacing: 1,
    textAlign: 'center',
  },
  timerText: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textInverse,
    opacity: 0.8,
    marginTop: 4,
  },
  progressTrack: {
    position: 'absolute',
    bottom: -Spacing.2xl,
    width: 180,
    height: 6,
    backgroundColor: Colors.dark.surface,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  progressBar: {
    height: '100%',
  },
});
