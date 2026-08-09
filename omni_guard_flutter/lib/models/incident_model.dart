class IncidentModel {
  final String id;
  final String timestamp;
  final String triggerMethod;
  final String status; // 'resolved', 'cancelled', 'escalated'
  final double latitude;
  final double longitude;
  final String? address;
  final String? audioRecordingUrl;
  final int durationSeconds;

  IncidentModel({
    required this.id,
    required this.timestamp,
    required this.triggerMethod,
    required this.status,
    required this.latitude,
    required this.longitude,
    this.address,
    this.audioRecordingUrl,
    this.durationSeconds = 0,
  });

  factory IncidentModel.fromJson(Map<String, dynamic> json) {
    return IncidentModel(
      id: json['id'] ?? json['_id'] ?? '',
      timestamp: json['timestamp'] ?? json['createdAt'] ?? DateTime.now().toIso8601String(),
      triggerMethod: json['triggerMethod'] ?? 'manual_button',
      status: json['status'] ?? 'resolved',
      latitude: (json['latitude'] ?? 0.0).toDouble(),
      longitude: (json['longitude'] ?? 0.0).toDouble(),
      address: json['address'],
      audioRecordingUrl: json['audioRecordingUrl'],
      durationSeconds: json['durationSeconds'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'timestamp': timestamp,
      'triggerMethod': triggerMethod,
      'status': status,
      'latitude': latitude,
      'longitude': longitude,
      'address': address,
      'audioRecordingUrl': audioRecordingUrl,
      'durationSeconds': durationSeconds,
    };
  }
}
