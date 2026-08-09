import 'dart:async';
import 'package:audioplayers/audioplayers.dart';
import 'package:vibration/vibration.dart';

class FakeCallService {
  static final AudioPlayer _audioPlayer = AudioPlayer();
  static Timer? _scheduledTimer;
  static bool _isRinging = false;

  static bool get isRinging => _isRinging;

  static void scheduleFakeCall({
    required int delaySeconds,
    required String callerName,
    required String callerNumber,
    required Function() onTriggerCall,
  }) {
    cancelScheduledCall();

    print('📞 Scheduled fake call from "$callerName" in $delaySeconds seconds');
    _scheduledTimer = Timer(Duration(seconds: delaySeconds), () {
      _startRinging();
      onTriggerCall();
    });
  }

  static void _startRinging() async {
    _isRinging = true;
    try {
      // Vibrate phone pattern
      if (await Vibration.hasVibrator() ?? false) {
        Vibration.vibrate(
          pattern: [500, 1000, 500, 1000, 500, 1000],
          repeat: 0,
        );
      }
    } catch (_) {}
  }

  static void stopRinging() async {
    _isRinging = false;
    try {
      await Vibration.cancel();
      await _audioPlayer.stop();
    } catch (_) {}
  }

  static void cancelScheduledCall() {
    _scheduledTimer?.cancel();
    _scheduledTimer = null;
    stopRinging();
  }
}
