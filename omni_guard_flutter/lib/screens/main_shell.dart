import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/theme.dart';
import '../models/emergency_session.dart';
import '../providers/emergency_provider.dart';
import '../providers/settings_provider.dart';
import 'home/sos_home_screen.dart';
import 'contacts/contacts_screen.dart';
import 'history/incident_history_screen.dart';
import 'settings/settings_screen.dart';
import 'emergency/countdown_screen.dart';
import 'emergency/active_sos_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _currentIndex = 0;

  final List<Widget> _screens = const [
    SosHomeScreen(),
    ContactsScreen(),
    IncidentHistoryScreen(),
    SettingsScreen(),
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final settings = Provider.of<SettingsProvider>(context, listen: false);
      final emergency = Provider.of<EmergencyProvider>(context, listen: false);

      // Start sensor listeners
      if (settings.shakeTriggerEnabled) {
        settings.setShakeEnabled(true, onTrigger: () {
          _triggerEmergencyFlow('shake');
        });
      }
      if (settings.voiceTriggerEnabled) {
        settings.setVoiceEnabled(true, onTrigger: (phrase) {
          _triggerEmergencyFlow('voice');
        });
      }
    });
  }

  void _triggerEmergencyFlow(String method) {
    final emergency = Provider.of<EmergencyProvider>(context, listen: false);
    if (emergency.state == SOSState.idle) {
      emergency.triggerSOS(
        triggerMethod: method,
        durationSeconds: 3,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<EmergencyProvider>(
      builder: (context, emergency, child) {
        // If countdown is active, show full-screen countdown
        if (emergency.state == SOSState.countdown) {
          return const CountdownScreen();
        }

        // If emergency is active or triggering, show full-screen live SOS view
        if (emergency.state == SOSState.active || emergency.state == SOSState.triggering) {
          return const ActiveSosScreen();
        }

        return Scaffold(
          body: IndexedStack(
            index: _currentIndex,
            children: _screens,
          ),
          bottomNavigationBar: Container(
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: AppTheme.borderDark, width: 1)),
            ),
            child: BottomNavigationBar(
              currentIndex: _currentIndex,
              onTap: (index) => setState(() => _currentIndex = index),
              items: const [
                BottomNavigationBarItem(
                  icon: Icon(Icons.shield_outlined),
                  activeIcon: Icon(Icons.shield_rounded),
                  label: 'SOS Guard',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.people_outline_rounded),
                  activeIcon: Icon(Icons.people_rounded),
                  label: 'Contacts',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.history_rounded),
                  activeIcon: Icon(Icons.history_toggle_off_rounded),
                  label: 'History',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.settings_outlined),
                  activeIcon: Icon(Icons.settings_rounded),
                  label: 'Settings',
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
