import 'dart:async';
import 'dart:math';
import 'package:sensors_plus/sensors_plus.dart';

class ShakeDetectorService {
  static StreamSubscription<AccelerometerEvent>? _accelerometerSubscription;
  static DateTime? _lastShakeTime;
  static int _shakeCount = 0;
  
  // Acceleration threshold (g-force). Default: 2.7g
  static double shakeThresholdGravity = 2.7;
  static const int shakeSlopTimeMs = 500;
  static const int shakeResetTimeMs = 3000;
  static const int requiredShakes = 3;

  static void startListening({
    required Function() onShakeDetected,
    double sensitivity = 2.7,
  }) {
    stopListening();
    shakeThresholdGravity = sensitivity;

    _accelerometerSubscription = accelerometerEventStream().listen((AccelerometerEvent event) {
      double gX = event.x / 9.81;
      double gY = event.y / 9.81;
      double gZ = event.z / 9.81;

      // Calculate total g-force magnitude
      double gForce = sqrt(gX * gX + gY * gY + gZ * gZ);

      if (gForce > shakeThresholdGravity) {
        final now = DateTime.now();
        
        // Ignore shakes too close together
        if (_lastShakeTime != null && 
            now.difference(_lastShakeTime!).inMilliseconds < shakeSlopTimeMs) {
          return;
        }

        // Reset shake count if too much time has passed
        if (_lastShakeTime != null && 
            now.difference(_lastShakeTime!).inMilliseconds > shakeResetTimeMs) {
          _shakeCount = 0;
        }

        _lastShakeTime = now;
        _shakeCount++;

        print('📳 Shake detected! Count: $_shakeCount / $requiredShakes (gForce: ${gForce.toStringAsFixed(2)})');

        if (_shakeCount >= requiredShakes) {
          _shakeCount = 0;
          onShakeDetected();
        }
      }
    });
  }

  static void stopListening() {
    _accelerometerSubscription?.cancel();
    _accelerometerSubscription = null;
    _shakeCount = 0;
  }
}
