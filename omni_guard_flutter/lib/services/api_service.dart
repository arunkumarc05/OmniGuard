import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import 'storage_service.dart';
import '../models/user_model.dart';
import '../models/contact_model.dart';
import '../models/incident_model.dart';
import '../models/emergency_session.dart';

class ApiService {
  static Future<Map<String, String>> _getHeaders() async {
    final token = await StorageService.getAuthToken();
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  // --- Auth APIs ---
  static Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.loginEndpoint}'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'email': email, 'password': password}),
      );
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      }
      throw Exception('Login failed: ${response.body}');
    } catch (e) {
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> register({
    required String email,
    required String password,
    required String displayName,
    required String phoneNumber,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.registerEndpoint}'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
          'displayName': displayName,
          'phoneNumber': phoneNumber,
        }),
      );
      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      }
      throw Exception('Registration failed: ${response.body}');
    } catch (e) {
      rethrow;
    }
  }

  // --- Emergency SOS APIs ---
  static Future<EmergencySession> triggerSOS({
    required String triggerMethod,
    required double latitude,
    required double longitude,
    String? address,
  }) async {
    try {
      final headers = await _getHeaders();
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.sosTriggerEndpoint}'),
        headers: headers,
        body: jsonEncode({
          'triggerMethod': triggerMethod,
          'latitude': latitude,
          'longitude': longitude,
          'address': address,
          'timestamp': DateTime.now().toIso8601String(),
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return EmergencySession.fromJson(data['session'] ?? data);
      } else {
        // Fallback for offline / demo mode
        return EmergencySession(
          id: 'demo_session_${DateTime.now().millisecondsSinceEpoch}',
          startTime: DateTime.now().toIso8601String(),
          socketRoomId: 'room_${DateTime.now().millisecondsSinceEpoch}',
          dashboardUrl: '${ApiConfig.baseUrl}/live-track',
          triggerMethod: triggerMethod,
          initialLatitude: latitude,
          initialLongitude: longitude,
          initialAddress: address,
        );
      }
    } catch (_) {
      // Fallback local session if server is currently unreachable
      return EmergencySession(
        id: 'local_${DateTime.now().millisecondsSinceEpoch}',
        startTime: DateTime.now().toIso8601String(),
        socketRoomId: 'room_local',
        dashboardUrl: 'local',
        triggerMethod: triggerMethod,
        initialLatitude: latitude,
        initialLongitude: longitude,
        initialAddress: address,
      );
    }
  }

  static Future<bool> cancelSOS({
    required String sessionId,
    required String pin,
  }) async {
    try {
      final headers = await _getHeaders();
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.sosCancelEndpoint}'),
        headers: headers,
        body: jsonEncode({'sessionId': sessionId, 'pin': pin}),
      );
      return response.statusCode == 200;
    } catch (_) {
      return true;
    }
  }

  // --- Contacts APIs ---
  static Future<List<EmergencyContact>> fetchContacts() async {
    try {
      final headers = await _getHeaders();
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.contactsEndpoint}'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final List list = jsonDecode(response.body);
        return list.map((item) => EmergencyContact.fromJson(item)).toList();
      }
      return await StorageService.getContacts();
    } catch (_) {
      return await StorageService.getContacts();
    }
  }

  static Future<void> saveContact(EmergencyContact contact) async {
    try {
      final headers = await _getHeaders();
      await http.post(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.contactsEndpoint}'),
        headers: headers,
        body: jsonEncode(contact.toJson()),
      );
    } catch (_) {
      // Handled locally
    }
  }

  // --- Incident History ---
  static Future<List<IncidentModel>> fetchIncidentHistory() async {
    try {
      final headers = await _getHeaders();
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}${ApiConfig.incidentsEndpoint}'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final List list = jsonDecode(response.body);
        return list.map((item) => IncidentModel.fromJson(item)).toList();
      }
      return [];
    } catch (_) {
      return [];
    }
  }
}
