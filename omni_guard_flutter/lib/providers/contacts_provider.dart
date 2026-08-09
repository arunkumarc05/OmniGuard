import 'package:flutter/material.dart';
import '../models/contact_model.dart';
import '../services/storage_service.dart';
import '../services/api_service.dart';

class ContactsProvider extends ChangeNotifier {
  List<EmergencyContact> _contacts = [];
  bool _isLoading = false;

  List<EmergencyContact> get contacts => _contacts;
  bool get isLoading => _isLoading;

  ContactsProvider() {
    loadContacts();
  }

  Future<void> loadContacts() async {
    _isLoading = true;
    notifyListeners();

    _contacts = await ApiService.fetchContacts();
    if (_contacts.isEmpty) {
      // Default sample emergency contacts
      _contacts = [
        EmergencyContact(
          id: 'contact_1',
          name: 'Primary Contact (Family)',
          phoneNumber: '+1 (555) 234-5678',
          relationship: 'Parent / Spouse',
          isPrimary: true,
        ),
        EmergencyContact(
          id: 'contact_2',
          name: 'Emergency Dispatch (Local)',
          phoneNumber: '911',
          relationship: 'Emergency Services',
          isPrimary: false,
        ),
      ];
      await StorageService.saveContacts(_contacts);
    }

    _isLoading = false;
    notifyListeners();
  }

  Future<void> addContact(EmergencyContact contact) async {
    _contacts.add(contact);
    await StorageService.saveContacts(_contacts);
    await ApiService.saveContact(contact);
    notifyListeners();
  }

  Future<void> removeContact(String id) async {
    _contacts.removeWhere((c) => c.id == id);
    await StorageService.saveContacts(_contacts);
    notifyListeners();
  }

  Future<void> togglePrimary(String id) async {
    _contacts = _contacts.map((c) {
      if (c.id == id) {
        return c.copyWith(isPrimary: true);
      } else {
        return c.copyWith(isPrimary: false);
      }
    }).toList();
    await StorageService.saveContacts(_contacts);
    notifyListeners();
  }
}
