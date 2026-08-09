import 'dart:async';
import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../services/fake_call_service.dart';

class FakeCallScreen extends StatefulWidget {
  const FakeCallScreen({super.key});

  @override
  State<FakeCallScreen> createState() => _FakeCallScreenState();
}

class _FakeCallScreenState extends State<FakeCallScreen> {
  String _callerName = 'Mom';
  String _callerNumber = '+1 (555) 019-2831';
  int _selectedDelay = 5;
  bool _isCallActive = false;
  bool _isCallAnswered = false;
  int _callDuration = 0;
  Timer? _durationTimer;

  void _triggerCallUI() {
    setState(() {
      _isCallActive = true;
      _isCallAnswered = false;
      _callDuration = 0;
    });
  }

  void _answerCall() {
    FakeCallService.stopRinging();
    setState(() {
      _isCallAnswered = true;
    });
    _durationTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      setState(() => _callDuration++);
    });
  }

  void _endCall() {
    FakeCallService.stopRinging();
    _durationTimer?.cancel();
    _durationTimer = null;
    setState(() {
      _isCallActive = false;
      _isCallAnswered = false;
    });
  }

  @override
  void dispose() {
    FakeCallService.cancelScheduledCall();
    _durationTimer?.cancel();
    super.dispose();
  }

  String _formatDuration(int seconds) {
    final mins = (seconds ~/ 60).toString().padLeft(2, '0');
    final secs = (seconds % 60).toString().padLeft(2, '0');
    return '$mins:$secs';
  }

  @override
  Widget build(BuildContext context) {
    // If incoming/active call is triggered, render full screen call simulator
    if (_isCallActive) {
      return Scaffold(
        backgroundColor: Colors.black,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 32.0, vertical: 48.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                // Caller Info
                Column(
                  children: [
                    const CircleAvatar(
                      radius: 48,
                      backgroundColor: Color(0xFF2C2C2E),
                      child: Icon(Icons.person_rounded, size: 56, color: Colors.white70),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      _callerName,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _isCallAnswered ? _formatDuration(_callDuration) : 'Mobile • $_callerNumber',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 16,
                      ),
                    ),
                  ],
                ),

                // Call Action Buttons
                if (!_isCallAnswered) ...[
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      // Decline
                      Column(
                        children: [
                          GestureDetector(
                            onTap: _endCall,
                            child: Container(
                              width: 72,
                              height: 72,
                              decoration: const BoxDecoration(
                                shape: BoxShape.circle,
                                color: Color(0xFFFF3B30),
                              ),
                              child: const Icon(Icons.call_end_rounded, color: Colors.white, size: 36),
                            ),
                          ),
                          const SizedBox(height: 8),
                          const Text('Decline', style: TextStyle(color: Colors.white, fontSize: 13)),
                        ],
                      ),
                      // Accept
                      Column(
                        children: [
                          GestureDetector(
                            onTap: _answerCall,
                            child: Container(
                              width: 72,
                              height: 72,
                              decoration: const BoxDecoration(
                                shape: BoxShape.circle,
                                color: Color(0xFF34C759),
                              ),
                              child: const Icon(Icons.call_rounded, color: Colors.white, size: 36),
                            ),
                          ),
                          const SizedBox(height: 8),
                          const Text('Accept', style: TextStyle(color: Colors.white, fontSize: 13)),
                        ],
                      ),
                    ],
                  ),
                ] else ...[
                  GestureDetector(
                    onTap: _endCall,
                    child: Container(
                      width: 72,
                      height: 72,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: Color(0xFFFF3B30),
                      ),
                      child: const Icon(Icons.call_end_rounded, color: Colors.white, size: 36),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    // Configurator View
    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: const Text('FAKE ESCAPE CALL'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Schedule Discreet Escape Call',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white),
            ),
            const SizedBox(height: 8),
            const Text(
              'Trigger a realistic incoming phone call to gracefully exit uncomfortable or suspicious situations.',
              style: TextStyle(fontSize: 13, color: AppTheme.textSecondary, height: 1.4),
            ),
            const SizedBox(height: 28),

            // Delay Selector
            const Text('TRIGGER DELAY', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.textMuted, letterSpacing: 1)),
            const SizedBox(height: 12),
            Row(
              children: [5, 10, 30, 60].map((sec) {
                final isSelected = _selectedDelay == sec;
                return Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _selectedDelay = sec),
                    child: Container(
                      margin: const EdgeInsets.symmetric(horizontal: 4),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(
                        color: isSelected ? AppTheme.primaryCrimson : AppTheme.cardDark,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: isSelected ? AppTheme.primaryCrimson : AppTheme.borderDark),
                      ),
                      child: Center(
                        child: Text(
                          '$sec s',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 28),

            // Caller Presets
            const Text('CALLER PRESET', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.textMuted, letterSpacing: 1)),
            const SizedBox(height: 12),
            Wrap(
              spacing: 10,
              children: ['Mom', 'Boss', 'Emergency Dispatch', 'Doctor', 'Security'].map((preset) {
                final isSelected = _callerName == preset;
                return ChoiceChip(
                  label: Text(preset),
                  selected: isSelected,
                  selectedColor: AppTheme.primaryCrimson,
                  backgroundColor: AppTheme.cardDark,
                  labelStyle: TextStyle(color: isSelected ? Colors.white : AppTheme.textSecondary),
                  onSelected: (val) {
                    if (val) setState(() => _callerName = preset);
                  },
                );
              }).toList(),
            ),
            const SizedBox(height: 48),

            SizedBox(
              width: double.infinity,
              height: 56,
              child: ElevatedButton.icon(
                onPressed: () {
                  FakeCallService.scheduleFakeCall(
                    delaySeconds: _selectedDelay,
                    callerName: _callerName,
                    callerNumber: _callerNumber,
                    onTriggerCall: _triggerCallUI,
                  );
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('⏳ Fake call scheduled from "$_callerName" in $_selectedDelay seconds.'),
                      backgroundColor: AppTheme.infoBlue,
                    ),
                  );
                },
                icon: const Icon(Icons.alarm_on_rounded),
                label: Text('Schedule Call in $_selectedDelay Seconds'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
