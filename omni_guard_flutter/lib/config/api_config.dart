class ApiConfig {
  // For local Android emulator, use 10.0.2.2. For physical phone or iOS simulator, use your LAN IP (e.g. 192.168.1.X) or localhost
  static const String baseUrl = 'http://10.0.2.2:3000';
  static const String socketUrl = 'http://10.0.2.2:3000';

  // API Endpoints
  static const String registerEndpoint = '/api/auth/register';
  static const String loginEndpoint = '/api/auth/login';
  static const String meEndpoint = '/api/auth/me';
  
  static const String sosTriggerEndpoint = '/api/emergency/sos';
  static const String sosCancelEndpoint = '/api/emergency/cancel';
  static const String sosUpdateLocationEndpoint = '/api/emergency/location';
  static const String sosUploadAudioEndpoint = '/api/emergency/audio';
  
  static const String contactsEndpoint = '/api/contacts';
  static const String incidentsEndpoint = '/api/emergency/history';
  static const String settingsEndpoint = '/api/user/settings';
}
