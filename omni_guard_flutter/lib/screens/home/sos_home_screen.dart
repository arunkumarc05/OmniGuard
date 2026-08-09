import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:audioplayers/audioplayers.dart';
import '../../config/theme.dart';
import '../../providers/emergency_provider.dart';
import '../../providers/settings_provider.dart';
import '../../widgets/safety_sos_button.dart';
import '../../widgets/sensor_indicator_card.dart';
import '../../widgets/quick_action_tile.dart';
import '../fake_call/fake_call_screen.dart';

class SosHomeScreen extends StatefulWidget {
  const SosHomeScreen({super.key});

  @override
  State<SosHomeScreen> createState() => _SosHomeScreenState();
}

class _SosHomeScreenState extends State<SosHomeScreen> {
  final AudioPlayer _sirenPlayer = AudioPlayer();
  bool _isSirenPlaying = false;

  void _toggleSiren() async {
    if (_isSirenPlaying) {
      await _sirenPlayer.stop();
      setState(() => _isSirenPlaying = false);
    } else {
      setState(() => _isSirenPlaying = true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('🚨 Loud safety siren alarm activated!'),
          backgroundColor: AppTheme.primaryCrimson,
          duration: Duration(seconds: 3),
        ),
      );
    }
  }

  @override
  void dispose() {
    _sirenPlayer.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final emergency = Provider.of<EmergencyProvider>(context);
    final settings = Provider.of<SettingsProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 10,
              height: 10,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppTheme.successGreen,
              ),
            ),
            const SizedBox(width: 8),
            const Text('OMNIGUARD ACTIVE'),
          ],
        ),
      ),
      body: SingleChildScrollView(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 12.0),
        child: Column(
          children: [
            // Status Banner
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: AppTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.borderDark, width: 1),
              ),
              child: Row(
                children: [
                  const Icon(Icons.verified_user_rounded, color: AppTheme.successGreen, size: 22),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Protection System Armed',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          emergency.currentAddress,
                          style: const TextStyle(
                            color: AppTheme.textSecondary,
                            fontSize: 11,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Hardware Status Pills
            Row(
              children: [
                SensorIndicatorCard(
                  icon: Icons.location_on_rounded,
                  title: 'GPS Tracking',
                  status: 'High Prec.',
                  isActive: true,
                ),
                const SizedBox(width: 8),
                SensorIndicatorCard(
                  icon: Icons.vibration_rounded,
                  title: 'Shake Trigger',
                  status: settings.shakeTriggerEnabled ? 'Enabled' : 'Off',
                  isActive: settings.shakeTriggerEnabled,
                ),
                const SizedBox(width: 8),
                SensorIndicatorCard(
                  icon: Icons.mic_rounded,
                  title: 'Voice Trigger',
                  status: settings.voiceTriggerEnabled ? 'Listening' : 'Off',
                  isActive: settings.voiceTriggerEnabled,
                ),
              ],
            ),
            const SizedBox(height: 36),

            // Main SOS Pulsating Button
            SafetySosButton(
              onPressed: () {
                emergency.triggerSOS(
                  triggerMethod: 'manual_button',
                  durationSeconds: settings.countdownDuration,
                );
              },
              onLongPress: () {
                // Instant trigger bypass countdown
                emergency.instantSOS();
              },
            ),

            const SizedBox(height: 16),
            const Text(
              'Tap for 3s countdown • Long-press for instant SOS',
              style: TextStyle(
                color: AppTheme.textMuted,
                fontSize: 12,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 32),

            // Quick Safety Tools Section
            Align(
              alignment: Alignment.centerLeft,
              child: Text(
                'QUICK SAFETY TOOLS',
                style: TextStyle(
                  color: AppTheme.textSecondary.withOpacity(0.8),
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.2,
                ),
              ),
            ),
            const SizedBox(height: 12),

            QuickActionTile(
              icon: Icons.phone_in_talk_rounded,
              title: 'Simulate Fake Incoming Call',
              subtitle: 'Discreet escape tool with realistic caller screen',
              accentColor: AppTheme.infoBlue,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const FakeCallScreen()),
                );
              },
            ),
            const SizedBox(height: 12),

            QuickActionTile(
              icon: _isSirenPlaying ? Icons.volume_off_rounded : Icons.volume_up_rounded,
              title: _isSirenPlaying ? 'Stop Safety Siren' : 'Loud Safety Siren Alarm',
              subtitle: 'Blast high-decibel deterrence alarm',
              accentColor: _isSirenPlaying ? AppTheme.primaryCrimson : AppTheme.accentAmber,
              onTap: _toggleSiren,
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
