import 'package:flutter/material.dart';
import '../models/emergency_session.dart';
import '../services/emergency_orchestrator.dart';
import '../services/location_service.dart';

class EmergencyProvider extends ChangeNotifier {
  final EmergencyOrchestrator _orchestrator = EmergencyOrchestrator();
  
  SOSState get state => _orchestrator.state;
  EmergencySession? get currentSession => _orchestrator.currentSession;
  int get remainingSeconds => _orchestrator.remainingSeconds;

  double _currentLatitude = 37.7749;
  double _currentLongitude = -122.4194;
  String _currentAddress = 'Detecting current location...';

  double get currentLatitude => _currentLatitude;
  double get currentLongitude => _currentLongitude;
  String get currentAddress => _currentAddress;

  EmergencyProvider() {
    _orchestrator.addListener((state, session) {
      notifyListeners();
    });
    _fetchInitialLocation();
  }

  Future<void> _fetchInitialLocation() async {
    final pos = await LocationService.getCurrentPosition();
    if (pos != null) {
      _currentLatitude = pos.latitude;
      _currentLongitude = pos.longitude;
      _currentAddress = await LocationService.getAddressFromCoordinates(pos.latitude, pos.longitude);
      notifyListeners();
    }
  }

  void triggerSOS({
    String triggerMethod = 'manual_button',
    int durationSeconds = 3,
    Function()? onComplete,
  }) {
    _orchestrator.startCountdown(
      triggerMethod: triggerMethod,
      durationSeconds: durationSeconds,
      onCountdownComplete: onComplete,
    );
  }

  void cancelCountdown() {
    _orchestrator.abortCountdown();
  }

  Future<bool> cancelActiveSOS(String pin) async {
    return await _orchestrator.cancelActiveSOS(pin);
  }

  Future<void> instantSOS() async {
    await _orchestrator.executeSOS();
  }
}
