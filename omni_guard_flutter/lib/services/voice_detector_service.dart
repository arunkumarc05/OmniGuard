import 'package:speech_to_text/speech_to_text.dart';

class VoiceDetectorService {
  static final SpeechToText _speech = SpeechToText();
  static bool _isListening = false;
  static bool _isAvailable = false;

  static const List<String> defaultKeywords = [
    'help',
    'emergency',
    'save me',
    'danger',
    'police',
    'call 911',
    'help me',
    'protect',
  ];

  static Future<bool> init() async {
    try {
      _isAvailable = await _speech.initialize(
        onError: (err) => print('Speech recognition error: $err'),
        onStatus: (status) => print('Speech recognition status: $status'),
      );
      return _isAvailable;
    } catch (e) {
      print('Speech init failed: $e');
      return false;
    }
  }

  static Future<void> startListening({
    required Function(String phrase) onEmergencyKeywordDetected,
    List<String> keywords = defaultKeywords,
  }) async {
    if (!_isAvailable) {
      final ok = await init();
      if (!ok) return;
    }

    if (_isListening) return;

    try {
      _isListening = true;
      await _speech.listen(
        onResult: (result) {
          final words = result.recognizedWords.toLowerCase();
          for (final kw in keywords) {
            if (words.contains(kw.toLowerCase())) {
              print('🎙️ Emergency voice trigger matched keyword: "$kw" in "$words"');
              onEmergencyKeywordDetected(kw);
              break;
            }
          }
        },
        listenFor: const Duration(seconds: 30),
        pauseFor: const Duration(seconds: 3),
        partialResults: true,
        cancelOnError: false,
        listenMode: ListenMode.confirmation,
      );
    } catch (e) {
      print('Speech listening error: $e');
      _isListening = false;
    }
  }

  static Future<void> stopListening() async {
    if (_isListening) {
      await _speech.stop();
      _isListening = false;
    }
  }
}
