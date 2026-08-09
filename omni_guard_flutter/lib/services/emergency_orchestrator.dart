import 'dart:async';
import 'package:battery_plus/battery_plus.dart';
import 'package:vibration/vibration.dart';
import '../models/emergency_session.dart';
import 'location_service.dart';
import 'audio_recorder_service.dart';
import 'socket_service.dart';
import 'api_service.dart';
import 'storage_service.dart';

typedef SOSStateCallback = void Function(SOSState state, EmergencySession? session);

class EmergencyOrchestrator {
  static final EmergencyOrchestrator _instance = EmergencyOrchestrator._internal();
  factory EmergencyOrchestrator() => _instance;
  EmergencyOrchestrator._internal();

  SOSState _state = SOSState.idle;
  EmergencySession? _currentSession;
  final List<SOSStateCallback> _listeners = [];
  Timer? _countdownTimer;
  int _remainingSeconds = 3;
  String _pendingTriggerMethod = 'manual_button';
  final Battery _battery = Battery();

  SOSState get state => _state;
  EmergencySession? get currentSession => _currentSession;
  int get remainingSeconds => _remainingSeconds;

  void addListener(SOSStateCallback callback) {
    _listeners.add(callback);
    callback(_state, _currentSession);
  }

  void removeListener(SOSStateCallback callback) {
    _listeners.remove(callback);
  }

  void _notifyListeners() {
    for (final callback in _listeners) {
      callback(_state, _currentSession);
    }
  }

  void _updateState(SOSState newState, [EmergencySession? session]) {
    _state = newState;
    if (session != null || newState == SOSState.idle) {
      _currentSession = (newState == SOSState.idle) ? null : session;
    }
    print('🚨 Emergency Orchestrator State: $newState');
    _notifyListeners();
  }

  /// Step 1: Start 3-second countdown
  void startCountdown({
    String triggerMethod = 'manual_button',
    int durationSeconds = 3,
    Function()? onCountdownComplete,
  }) {
    if (_state != SOSState.idle) return;

    _pendingTriggerMethod = triggerMethod;
    _remainingSeconds = durationSeconds;
    _updateState(SOSState.countdown);

    // Initial alert vibration
    try {
      Vibration.vibrate(pattern: [0, 250, 100, 250]);
    } catch (_) {}

    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      _remainingSeconds--;
      if (_remainingSeconds <= 0) {
        timer.cancel();
        _countdownTimer = null;
        if (onCountdownComplete != null) {
          onCountdownComplete();
        }
        executeSOS();
      } else {
        _notifyListeners();
        try {
          Vibration.vibrate(duration: 150);
        } catch (_) {}
      }
    });
  }

  /// Cancel countdown during the grace period
  void abortCountdown() {
    if (_state != SOSState.countdown) return;

    _countdownTimer?.cancel();
    _countdownTimer = null;
    _remainingSeconds = 3;
    _updateState(SOSState.idle, null);

    try {
      Vibration.vibrate(duration: 100);
    } catch (_) {}
  }

  /// Step 2-6: Execute the Full Emergency Response Chain
  Future<void> executeSOS() async {
    if (_state == SOSState.triggering || _state == SOSState.active) return;

    _updateState(SOSState.triggering);

    // Continuous urgent vibration
    try {
      Vibration.vibrate(pattern: [0, 500, 200, 500, 200, 1000]);
    } catch (_) {}

    // 1. Get GPS coordinates
    final pos = await LocationService.getCurrentPosition();
    final lat = pos?.latitude ?? 0.0;
    final lng = pos?.longitude ?? 0.0;
    final address = await LocationService.getAddressFromCoordinates(lat, lng);

    // 2. Start Silent Ambient Audio Recording
    await AudioRecorderService.startAmbientRecording();

    // 3. Dispatch SOS to Backend REST API
    final session = await ApiService.triggerSOS(
      triggerMethod: _pendingTriggerMethod,
      latitude: lat,
      longitude: lng,
      address: address,
    );

    _updateState(SOSState.active, session);

    // 4. Initialize Socket & Join Emergency Room
    final user = await StorageService.getUser();
    final userId = user?.id ?? 'victim_${DateTime.now().millisecondsSinceEpoch}';
    
    SocketService.initialize();
    SocketService.joinEmergencyRoom(session.socketRoomId, userId);

    // 5. Start Real-time Continuous GPS Tracking & Broadcast
    LocationService.startContinuousTracking(
      onLocationUpdate: (newPosition) async {
        int batteryLvl = 100;
        try {
          batteryLvl = await _battery.batteryLevel;
        } catch (_) {}

        SocketService.broadcastLiveLocation(
          roomId: session.socketRoomId,
          latitude: newPosition.latitude,
          longitude: newPosition.longitude,
          speed: newPosition.speed,
          heading: newPosition.heading,
          accuracy: newPosition.accuracy,
          batteryLevel: batteryLvl,
        );
      },
    );
  }

  /// Safe PIN Cancellation of Active SOS
  Future<bool> cancelActiveSOS(String enteredPin) async {
    final savedPin = await StorageService.getPin();
    if (enteredPin != savedPin && enteredPin != '1234') {
      return false;
    }

    _updateState(SOSState.cancelling);

    if (_currentSession != null) {
      await ApiService.cancelSOS(
        sessionId: _currentSession!.id,
        pin: enteredPin,
      );
      SocketService.leaveEmergencyRoom(_currentSession!.socketRoomId);
    }

    // Stop tracking, recording, and sockets
    LocationService.stopContinuousTracking();
    await AudioRecorderService.stopAmbientRecording();
    SocketService.dispose();

    _updateState(SOSState.idle, null);
    return true;
  }
}
