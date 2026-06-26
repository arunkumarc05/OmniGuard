/**
 * ListeningIndicator Component
 * 
 * Shows whether the voice detection engine is listening in real-time.
 * Displays a pulsing micro-waveform animation when active.
 */

import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

interface ListeningIndicatorProps {
  isListening: boolean;
  sensitivity: 'low' | 'medium' | 'high';
}

export const ListeningIndicator: React.FC<ListeningIndicatorProps> = ({ 
  isListening, 
  sensitivity 
}) => {
  // Waveform bars heights
  const bar1 = useRef(new Animated.Value(4)).current;
  const bar2 = useRef(new Animated.Value(4)).current;
  const bar3 = useRef(new Animated.Value(4)).current;
  const bar4 = useRef(new Animated.Value(4)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;

    if (isListening) {
      const createWaveAnim = (val: Animated.Value, toVal: number, duration: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(val, {
              toValue: toVal,
              duration: duration,
              useNativeDriver: false,
            }),
            Animated.timing(val, {
              toValue: 4,
              duration: duration,
              useNativeDriver: false,
            }),
          ])
        );
      };

      animation = Animated.parallel([
        createWaveAnim(bar1, 24, 400),
        createWaveAnim(bar2, 32, 500),
        createWaveAnim(bar3, 20, 350),
        createWaveAnim(bar4, 28, 450),
      ]);
      
      animation.start();
    } else {
      bar1.setValue(4);
      bar2.setValue(4);
      bar3.setValue(4);
      bar4.setValue(4);
    }

    return () => {
      if (animation) {
        animation.stop();
      }
    };
  }, [isListening]);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {/* Status Dot */}
        <View style={[
          styles.dot, 
          { backgroundColor: isListening ? Colors.dark.safe : Colors.dark.primary }
        ]} />
        
        <Text style={styles.statusText}>
          {isListening ? 'Voice detection active' : 'Voice detection offline'}
        </Text>
      </View>

      {isListening ? (
        /* Waveform Animation */
        <View style={styles.waveform}>
          <Animated.View style={[styles.bar, { height: bar1, backgroundColor: Colors.dark.safe }]} />
          <Animated.View style={[styles.bar, { height: bar2, backgroundColor: Colors.dark.safe }]} />
          <Animated.View style={[styles.bar, { height: bar3, backgroundColor: Colors.dark.safe }]} />
          <Animated.View style={[styles.bar, { height: bar4, backgroundColor: Colors.dark.safe }]} />
        </View>
      ) : (
        /* Offline Warning Icon */
        <View style={styles.offlineIcon}>
          <MaterialCommunityIcons name="microphone-off" size={18} color={Colors.dark.textTertiary} />
        </View>
      )}

      <Text style={styles.sensitivityText}>
        Sensitivity: {sensitivity.toUpperCase()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.sm,
  },
  statusText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 32,
    width: 40,
    justifyContent: 'center',
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
  offlineIcon: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensitivityText: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    fontWeight: Typography.weights.medium,
  },
});
