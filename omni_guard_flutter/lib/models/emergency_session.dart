enum SOSState {
  idle,
  countdown,
  triggering,
  active,
  cancelling,
}

class EmergencySession {
  final String id;
  final String startTime;
  final String socketRoomId;
  final String dashboardUrl;
  final String triggerMethod; // 'manual_button', 'shake', 'voice', 'volume_button'
  final List<String> contactsNotified;
  final double initialLatitude;
  final double initialLongitude;
  final String? initialAddress;

  EmergencySession({
    required this.id,
    required this.startTime,
    required this.socketRoomId,
    required this.dashboardUrl,
    required this.triggerMethod,
    this.contactsNotified = const [],
    required this.initialLatitude,
    required this.initialLongitude,
    this.initialAddress,
  });

  factory EmergencySession.fromJson(Map<String, dynamic> json) {
    return EmergencySession(
      id: json['id'] ?? json['sessionId'] ?? json['_id'] ?? '',
      startTime: json['startTime'] ?? DateTime.now().toIso8601String(),
      socketRoomId: json['socketRoomId'] ?? json['roomId'] ?? json['id'] ?? '',
      dashboardUrl: json['dashboardUrl'] ?? '',
      triggerMethod: json['triggerMethod'] ?? 'manual_button',
      contactsNotified: List<String>.from(json['contactsNotified'] ?? []),
      initialLatitude: (json['initialLatitude'] ?? json['latitude'] ?? 0.0).toDouble(),
      initialLongitude: (json['initialLongitude'] ?? json['longitude'] ?? 0.0).toDouble(),
      initialAddress: json['initialAddress'] ?? json['address'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'startTime': startTime,
      'socketRoomId': socketRoomId,
      'dashboardUrl': dashboardUrl,
      'triggerMethod': triggerMethod,
      'contactsNotified': contactsNotified,
      'initialLatitude': initialLatitude,
      'initialLongitude': initialLongitude,
      'initialAddress': initialAddress,
    };
  }
}
