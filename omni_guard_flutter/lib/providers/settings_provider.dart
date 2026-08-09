import 'package:flutter/material.dart';
import '../services/shake_detector_service.dart';
import '../services/voice_detector_service.dart';
import '../services/storage_service.dart';

class SettingsProvider extends ChangeNotifier {
  bool _shakeTriggerEnabled = true;
  bool _voiceTriggerEnabled = true;
  double _shakeSensitivity = 2.7;
  int _countdownDuration = 3;
  String _cancellationPin = '1234';

  bool get shakeTriggerEnabled => _shakeTriggerEnabled;
  bool get voiceTriggerEnabled => _voiceTriggerEnabled;
  double get shakeSensitivity => _shakeSensitivity;
  int get countdownDuration => _countdownDuration;
  String get cancellationPin => _cancellationPin;

  SettingsProvider() {
    _initSettings();
  }

  Future<void> _initSettings() async {
    _cancellationPin = await StorageService.getPin();
    notifyListeners();
  }

  void setShakeEnabled(bool value, {Function()? onTrigger}) {
    _shakeTriggerEnabled = value;
    if (value && onTrigger != null) {
      ShakeDetectorService.startListening(
        onShakeDetected: onTrigger,
        sensitivity: _shakeSensitivity,
      );
    } else {
      ShakeDetectorService.stopListening();
    }
    notifyListeners();
  }

  void setVoiceEnabled(bool value, {Function(String)? onTrigger}) {
    _voiceTriggerEnabled = value;
    if (value && onTrigger != null) {
      VoiceDetectorService.startListening(
        onEmergencyKeywordDetected: onTrigger,
      );
    } else {
      VoiceDetectorService.stopListening();
    }
    notifyListeners();
  }

  void setCountdownDuration(int seconds) {
    _countdownDuration = seconds;
    notifyListeners();
  }

  Future<void> updatePin(String newPin) async {
    _cancellationPin = newPin;
    await StorageService.savePin(newPin);
    notifyListeners();
  }
}
