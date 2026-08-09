import 'package:socket_io_client/socket_io_client.dart' as IO;
import '../config/api_config.dart';

class SocketService {
  static IO.Socket? _socket;
  static bool _isConnected = false;

  static bool get isConnected => _isConnected;

  static void initialize() {
    if (_socket != null) return;

    try {
      _socket = IO.io(
        ApiConfig.socketUrl,
        IO.OptionBuilder()
            .setTransports(['websocket'])
            .disableAutoConnect()
            .enableReconnection()
            .setReconnectionAttempts(10)
            .build(),
      );

      _socket?.onConnect((_) {
        _isConnected = true;
        print('⚡ Socket connected to OmniGuard Server');
      });

      _socket?.onDisconnect((_) {
        _isConnected = false;
        print('⚡ Socket disconnected');
      });

      _socket?.onConnectError((err) {
        _isConnected = false;
        print('⚡ Socket Connection Error: $err');
      });

      _socket?.connect();
    } catch (e) {
      print('⚡ Socket init error: $e');
    }
  }

  static void joinEmergencyRoom(String roomId, String userId) {
    if (_socket == null || !_isConnected) {
      initialize();
    }
    _socket?.emit('emergency:join', {
      'roomId': roomId,
      'userId': userId,
      'role': 'victim',
    });
    print('🚨 Joined emergency socket room: $roomId');
  }

  static void broadcastLiveLocation({
    required String roomId,
    required double latitude,
    required double longitude,
    required double speed,
    required double heading,
    required double accuracy,
    required int batteryLevel,
  }) {
    if (_socket == null || !_isConnected) return;

    _socket?.emit('emergency:location_update', {
      'roomId': roomId,
      'latitude': latitude,
      'longitude': longitude,
      'speed': speed,
      'heading': heading,
      'accuracy': accuracy,
      'batteryLevel': batteryLevel,
      'timestamp': DateTime.now().toIso8601String(),
    });
  }

  static void leaveEmergencyRoom(String roomId) {
    if (_socket == null) return;
    _socket?.emit('emergency:leave', {'roomId': roomId});
  }

  static void dispose() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _isConnected = false;
  }
}
