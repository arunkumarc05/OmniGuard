import 'dart:io';
import 'package:record/record.dart';
import 'package:path_provider/path_provider.dart';

class AudioRecorderService {
  static final AudioRecorder _recorder = AudioRecorder();
  static bool _isRecording = false;
  static String? _currentRecordingPath;

  static bool get isRecording => _isRecording;

  static Future<bool> startAmbientRecording() async {
    try {
      if (await _recorder.hasPermission()) {
        final dir = await getApplicationDocumentsDirectory();
        final timestamp = DateTime.now().millisecondsSinceEpoch;
        _currentRecordingPath = '${dir.path}/sos_audio_$timestamp.m4a';

        await _recorder.start(
          const RecordConfig(
            encoder: AudioEncoder.aacLc,
            bitRate: 64000,
            sampleRate: 44100,
          ),
          path: _currentRecordingPath!,
        );

        _isRecording = true;
        print('🎙️ Ambient audio recording started: $_currentRecordingPath');
        return true;
      }
      return false;
    } catch (e) {
      print('Audio record start error: $e');
      _isRecording = false;
      return false;
    }
  }

  static Future<String?> stopAmbientRecording() async {
    try {
      if (_isRecording) {
        final path = await _recorder.stop();
        _isRecording = false;
        print('🎙️ Ambient audio recording saved: $path');
        return path;
      }
    } catch (e) {
      print('Audio record stop error: $e');
    }
    _isRecording = false;
    return null;
  }

  static void dispose() {
    _recorder.dispose();
  }
}
