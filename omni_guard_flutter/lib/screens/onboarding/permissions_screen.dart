import 'package:flutter/material.dart';
import 'package:permission_handler/permission_handler.dart';
import '../../config/theme.dart';
import '../../services/storage_service.dart';
import '../main_shell.dart';

class PermissionsScreen extends StatefulWidget {
  const PermissionsScreen({super.key});

  @override
  State<PermissionsScreen> createState() => _PermissionsScreenState();
}

class _PermissionsScreenState extends State<PermissionsScreen> {
  bool _locationGranted = false;
  bool _microphoneGranted = false;
  bool _notificationGranted = false;

  @override
  void initState() {
    super.initState();
    _checkPermissions();
  }

  Future<void> _checkPermissions() async {
    final loc = await Permission.location.isGranted;
    final mic = await Permission.microphone.isGranted;
    final notif = await Permission.notification.isGranted;

    setState(() {
      _locationGranted = loc;
      _microphoneGranted = mic;
      _notificationGranted = notif;
    });
  }

  Future<void> _requestPermission(Permission permission, Function(bool) onResult) async {
    final status = await permission.request();
    onResult(status.isGranted);
    _checkPermissions();
  }

  void _finishOnboarding() async {
    await StorageService.setOnboarded(true);
    if (!mounted) return;
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const MainShell()),
    );
  }

  Widget _buildPermissionItem({
    required IconData icon,
    required String title,
    required String description,
    required bool isGranted,
    required VoidCallback onRequest,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isGranted ? AppTheme.successGreen.withOpacity(0.4) : AppTheme.borderDark,
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: isGranted ? AppTheme.successGreen.withOpacity(0.15) : AppTheme.surfaceDark,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              icon,
              color: isGranted ? AppTheme.successGreen : AppTheme.textSecondary,
              size: 24,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  description,
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          isGranted
              ? const Icon(Icons.check_circle_rounded, color: AppTheme.successGreen, size: 28)
              : ElevatedButton(
                  onPressed: onRequest,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    minimumSize: const Size(60, 36),
                    backgroundColor: AppTheme.primaryCrimson,
                  ),
                  child: const Text('Allow', style: TextStyle(fontSize: 12)),
                ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 16),
              const Text(
                'Safety Permissions',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'OmniGuard requires essential permissions to track your location and listen for emergency keywords during critical situations.',
                style: TextStyle(
                  fontSize: 14,
                  color: AppTheme.textSecondary,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 32),
              Expanded(
                child: ListView(
                  children: [
                    _buildPermissionItem(
                      icon: Icons.location_on_rounded,
                      title: 'Live Location Tracking',
                      description: 'Allows emergency responders and trusted contacts to locate you during an SOS.',
                      isGranted: _locationGranted,
                      onRequest: () => _requestPermission(
                        Permission.location,
                        (granted) => setState(() => _locationGranted = granted),
                      ),
                    ),
                    _buildPermissionItem(
                      icon: Icons.mic_rounded,
                      title: 'Microphone & Voice Trigger',
                      description: 'Enables hands-free voice trigger and silent ambient evidence recording.',
                      isGranted: _microphoneGranted,
                      onRequest: () => _requestPermission(
                        Permission.microphone,
                        (granted) => setState(() => _microphoneGranted = granted),
                      ),
                    ),
                    _buildPermissionItem(
                      icon: Icons.notifications_active_rounded,
                      title: 'Emergency Notifications',
                      description: 'Receive real-time alerts, safety reminders, and fake call alerts.',
                      isGranted: _notificationGranted,
                      onRequest: () => _requestPermission(
                        Permission.notification,
                        (granted) => setState(() => _notificationGranted = granted),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _finishOnboarding,
                  child: const Text('Continue to OmniGuard'),
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }
}
