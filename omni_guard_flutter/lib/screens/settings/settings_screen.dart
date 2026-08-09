import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/settings_provider.dart';
import '../../providers/auth_provider.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  void _showChangePinDialog(BuildContext context) {
    final settings = Provider.of<SettingsProvider>(context, listen: false);
    final pinController = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        title: const Text('Update Emergency PIN', style: TextStyle(color: Colors.white, fontSize: 18)),
        content: TextField(
          controller: pinController,
          keyboardType: TextInputType.number,
          maxLength: 4,
          obscureText: true,
          decoration: const InputDecoration(
            hintText: 'Enter new 4-digit PIN',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel', style: TextStyle(color: AppTheme.textSecondary)),
          ),
          ElevatedButton(
            onPressed: () {
              if (pinController.text.length == 4) {
                settings.updatePin(pinController.text);
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('✅ PIN successfully updated!'), backgroundColor: AppTheme.successGreen),
                );
              }
            },
            child: const Text('Save PIN'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final settings = Provider.of<SettingsProvider>(context);
    final auth = Provider.of<AuthProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: const Text('SAFETY SETTINGS'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // Triggers Section
          const Text(
            'TRIGGER MECHANISMS',
            style: TextStyle(color: AppTheme.textSecondary, fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          const SizedBox(height: 12),

          Container(
            decoration: BoxDecoration(
              color: AppTheme.cardDark,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.borderDark, width: 1),
            ),
            child: Column(
              children: [
                SwitchListTile(
                  secondary: const Icon(Icons.vibration_rounded, color: AppTheme.infoBlue),
                  title: const Text('Shake Detection', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: const Text('Trigger SOS by vigorously shaking device 3 times', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  value: settings.shakeTriggerEnabled,
                  activeColor: AppTheme.primaryCrimson,
                  onChanged: (val) => settings.setShakeEnabled(val),
                ),
                const Divider(color: AppTheme.borderDark, height: 1),
                SwitchListTile(
                  secondary: const Icon(Icons.mic_rounded, color: AppTheme.accentAmber),
                  title: const Text('Voice Keyword Detection', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: const Text('Listen for phrases like "Help", "Emergency"', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  value: settings.voiceTriggerEnabled,
                  activeColor: AppTheme.primaryCrimson,
                  onChanged: (val) => settings.setVoiceEnabled(val),
                ),
              ],
            ),
          ),

          const SizedBox(height: 28),

          // Security & Safety Parameters
          const Text(
            'SECURITY & GRACE PERIOD',
            style: TextStyle(color: AppTheme.textSecondary, fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          const SizedBox(height: 12),

          Container(
            decoration: BoxDecoration(
              color: AppTheme.cardDark,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.borderDark, width: 1),
            ),
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.pin_rounded, color: AppTheme.primaryCrimson),
                  title: const Text('Cancellation PIN', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: Text('Current PIN: ••••', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 16, color: AppTheme.textMuted),
                  onTap: () => _showChangePinDialog(context),
                ),
                const Divider(color: AppTheme.borderDark, height: 1),
                ListTile(
                  leading: const Icon(Icons.timer_outlined, color: AppTheme.successGreen),
                  title: const Text('Countdown Duration', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: Text('${settings.countdownDuration} seconds grace window', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  trailing: DropdownButton<int>(
                    value: settings.countdownDuration,
                    dropdownColor: AppTheme.cardDark,
                    underline: const SizedBox(),
                    items: [3, 5, 10].map((s) => DropdownMenuItem(value: s, child: Text('$s sec', style: const TextStyle(color: Colors.white)))).toList(),
                    onChanged: (val) {
                      if (val != null) settings.setCountdownDuration(val);
                    },
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 28),

          // User Profile & App Info
          const Text(
            'PROFILE & APP INFO',
            style: TextStyle(color: AppTheme.textSecondary, fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          const SizedBox(height: 12),

          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppTheme.cardDark,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.borderDark, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const CircleAvatar(
                      backgroundColor: AppTheme.surfaceDark,
                      child: Icon(Icons.person, color: Colors.white),
                    ),
                    const SizedBox(width: 14),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(auth.user?.displayName ?? 'Protected Citizen', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15)),
                        Text(auth.user?.email ?? 'user@omniguard.safety', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                      ],
                    ),
                  ],
                ),
                const Divider(color: AppTheme.borderDark, height: 24),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('OmniGuard Version', style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                    Text('v1.0.0 (Flutter Native)', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}
