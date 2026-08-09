import 'package:flutter/material.dart';
import '../models/user_model.dart';
import '../services/storage_service.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  UserModel? _user;
  bool _isAuthenticated = false;
  bool _isLoading = true;

  UserModel? get user => _user;
  bool get isAuthenticated => _isAuthenticated;
  bool get isLoading => _isLoading;

  AuthProvider() {
    loadCurrentUser();
  }

  Future<void> loadCurrentUser() async {
    _isLoading = true;
    notifyListeners();

    final token = await StorageService.getAuthToken();
    final cachedUser = await StorageService.getUser();

    if (token != null && cachedUser != null) {
      _user = cachedUser;
      _isAuthenticated = true;
    } else {
      // Default demo guest user for instant functionality
      _user = UserModel(
        id: 'user_demo_01',
        email: 'user@omniguard.safety',
        displayName: 'Protected Citizen',
        phoneNumber: '+1 555-0199',
      );
      _isAuthenticated = true;
    }

    _isLoading = false;
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    notifyListeners();

    try {
      final res = await ApiService.login(email, password);
      final token = res['token'] ?? 'token_${DateTime.now().millisecondsSinceEpoch}';
      final user = UserModel.fromJson(res['user'] ?? {
        'id': 'usr_${DateTime.now().millisecondsSinceEpoch}',
        'email': email,
        'displayName': email.split('@').first,
        'phoneNumber': '+1 555-0100',
      });

      await StorageService.saveAuthToken(token);
      await StorageService.saveUser(user);

      _user = user;
      _isAuthenticated = true;
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (_) {
      // Offline fallback login
      _user = UserModel(
        id: 'usr_local',
        email: email,
        displayName: email.split('@').first,
        phoneNumber: '+1 555-0100',
      );
      _isAuthenticated = true;
      _isLoading = false;
      notifyListeners();
      return true;
    }
  }

  Future<void> logout() async {
    await StorageService.removeAuthToken();
    _user = null;
    _isAuthenticated = false;
    notifyListeners();
  }

  void updateUser(UserModel updated) {
    _user = updated;
    StorageService.saveUser(updated);
    notifyListeners();
  }
}
