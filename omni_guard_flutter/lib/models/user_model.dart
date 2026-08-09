class UserModel {
  final String id;
  final String email;
  final String displayName;
  final String phoneNumber;
  final String? cancellationPin;
  final bool shakeTriggerEnabled;
  final bool voiceTriggerEnabled;
  final int countdownDurationSeconds;

  UserModel({
    required this.id,
    required this.email,
    required this.displayName,
    required this.phoneNumber,
    this.cancellationPin = '1234',
    this.shakeTriggerEnabled = true,
    this.voiceTriggerEnabled = true,
    this.countdownDurationSeconds = 3,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? json['_id'] ?? '',
      email: json['email'] ?? '',
      displayName: json['displayName'] ?? json['name'] ?? '',
      phoneNumber: json['phoneNumber'] ?? json['phone'] ?? '',
      cancellationPin: json['cancellationPin'] ?? '1234',
      shakeTriggerEnabled: json['shakeTriggerEnabled'] ?? true,
      voiceTriggerEnabled: json['voiceTriggerEnabled'] ?? true,
      countdownDurationSeconds: json['countdownDurationSeconds'] ?? 3,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'displayName': displayName,
      'phoneNumber': phoneNumber,
      'cancellationPin': cancellationPin,
      'shakeTriggerEnabled': shakeTriggerEnabled,
      'voiceTriggerEnabled': voiceTriggerEnabled,
      'countdownDurationSeconds': countdownDurationSeconds,
    };
  }

  UserModel copyWith({
    String? id,
    String? email,
    String? displayName,
    String? phoneNumber,
    String? cancellationPin,
    bool? shakeTriggerEnabled,
    bool? voiceTriggerEnabled,
    int? countdownDurationSeconds,
  }) {
    return UserModel(
      id: id ?? this.id,
      email: email ?? this.email,
      displayName: displayName ?? this.displayName,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      cancellationPin: cancellationPin ?? this.cancellationPin,
      shakeTriggerEnabled: shakeTriggerEnabled ?? this.shakeTriggerEnabled,
      voiceTriggerEnabled: voiceTriggerEnabled ?? this.voiceTriggerEnabled,
      countdownDurationSeconds: countdownDurationSeconds ?? this.countdownDurationSeconds,
    );
  }
}
