import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/emergency_provider.dart';
import '../../widgets/custom_pin_dialog.dart';

class ActiveSosScreen extends StatefulWidget {
  const ActiveSosScreen({super.key});

  @override
  State<ActiveSosScreen> createState() => _ActiveSosScreenState();
}

class _ActiveSosScreenState extends State<ActiveSosScreen> with SingleTickerProviderStateMixin {
  late AnimationController _radarController;
  late Animation<double> _radarAnimation;

  @override
  void initState() {
    super.initState();
    _radarController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    _radarAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(_radarController);
  }

  @override
  void dispose() {
    _radarController.dispose();
    super.dispose();
  }

  void _showPinDialog() {
    final emergency = Provider.of<EmergencyProvider>(context, listen: false);
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) => CustomPinDialog(
        onPinSubmit: (enteredPin) async {
          final success = await emergency.cancelActiveSOS(enteredPin);
          if (success) {
            Navigator.pop(dialogCtx);
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('✅ Emergency SOS cancelled and disarmed.'),
                backgroundColor: AppTheme.successGreen,
              ),
            );
          } else {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('❌ Invalid PIN! Emergency mode is still active.'),
                backgroundColor: AppTheme.primaryCrimson,
              ),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final emergency = Provider.of<EmergencyProvider>(context);
    final session = emergency.currentSession;

    return Scaffold(
      backgroundColor: const Color(0xFF150406),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            children: [
              // Header Badge
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: BoxDecoration(
                  color: AppTheme.primaryCrimson.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppTheme.primaryCrimson, width: 1.5),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.emergency_rounded, color: AppTheme.primaryCrimson, size: 20),
                    SizedBox(width: 8),
                    Text(
                      'LIVE EMERGENCY BROADCAST',
                      style: TextStyle(
                        color: AppTheme.primaryCrimson,
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 28),

              // Animated Radar Beacon
              Expanded(
                child: Center(
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      AnimatedBuilder(
                        animation: _radarAnimation,
                        builder: (context, child) {
                          return Container(
                            width: 220 * _radarAnimation.value + 60,
                            height: 220 * _radarAnimation.value + 60,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppTheme.primaryCrimson.withOpacity(
                                (1.0 - _radarAnimation.value) * 0.4,
                              ),
                            ),
                          );
                        },
                      ),
                      Container(
                        width: 140,
                        height: 140,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppTheme.primaryCrimson,
                          boxShadow: [
                            BoxShadow(
                              color: AppTheme.primaryCrimson.withOpacity(0.6),
                              blurRadius: 24,
                              spreadRadius: 6,
                            ),
                          ],
                        ),
                        child: const Center(
                          child: Icon(
                            Icons.fmd_good_rounded,
                            color: Colors.white,
                            size: 64,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Live Telemetry Cards
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceDark,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppTheme.borderDark, width: 1),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.radio_button_checked, color: AppTheme.primaryCrimson, size: 18),
                        const SizedBox(width: 8),
                        const Text(
                          'Ambient Audio Recording',
                          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                        ),
                        const Spacer(),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppTheme.primaryCrimson.withOpacity(0.2),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Text('LIVE REC', style: TextStyle(color: AppTheme.primaryCrimson, fontSize: 10, fontWeight: FontWeight.w900)),
                        ),
                      ],
                    ),
                    const Divider(color: AppTheme.borderDark, height: 24),
                    Row(
                      children: [
                        const Icon(Icons.my_location_rounded, color: AppTheme.infoBlue, size: 18),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('GPS Coordinates', style: TextStyle(color: AppTheme.textSecondary, fontSize: 11)),
                              Text(
                                '${emergency.currentLatitude.toStringAsFixed(5)}, ${emergency.currentLongitude.toStringAsFixed(5)}',
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppTheme.successGreen.withOpacity(0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Text('STREAMING', style: TextStyle(color: AppTheme.successGreen, fontSize: 10, fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                    if (session != null) ...[
                      const Divider(color: AppTheme.borderDark, height: 24),
                      Row(
                        children: [
                          const Icon(Icons.tag_rounded, color: AppTheme.accentAmber, size: 18),
                          const SizedBox(width: 8),
                          const Text('Room ID:', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                          const SizedBox(width: 6),
                          Text(session.socketRoomId, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                        ],
                      ),
                    ],
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // PIN Deactivate Button
              SizedBox(
                width: double.infinity,
                height: 56,
                child: ElevatedButton(
                  onPressed: _showPinDialog,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.cardDark,
                    foregroundColor: Colors.white,
                    side: const BorderSide(color: AppTheme.primaryCrimson, width: 1.5),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.lock_open_rounded, color: AppTheme.primaryCrimson, size: 22),
                      SizedBox(width: 8),
                      Text(
                        'ENTER PIN TO DEACTIVATE SOS',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 1,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );
  }
}
