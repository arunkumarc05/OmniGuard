import 'package:flutter/material.dart';
import '../config/theme.dart';

class CustomPinDialog extends StatefulWidget {
  final Function(String pin) onPinSubmit;

  const CustomPinDialog({super.key, required this.onPinSubmit});

  @override
  State<CustomPinDialog> createState() => _CustomPinDialogState();
}

class _CustomPinDialogState extends State<CustomPinDialog> {
  String _pin = '';
  String? _errorMessage;

  void _onDigitPress(String digit) {
    if (_pin.length < 4) {
      setState(() {
        _pin += digit;
        _errorMessage = null;
      });
      if (_pin.length == 4) {
        widget.onPinSubmit(_pin);
      }
    }
  }

  void _onDelete() {
    if (_pin.isNotEmpty) {
      setState(() {
        _pin = _pin.substring(0, _pin.length - 1);
        _errorMessage = null;
      });
    }
  }

  Widget _buildKeypadButton(String text, {VoidCallback? onPressed, Widget? child}) {
    return Container(
      margin: const EdgeInsets.all(6),
      child: Material(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(36),
        child: InkWell(
          borderRadius: BorderRadius.circular(36),
          onTap: onPressed ?? () => _onDigitPress(text),
          child: SizedBox(
            width: 64,
            height: 64,
            child: Center(
              child: child ??
                  Text(
                    text,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppTheme.surfaceDark,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      child: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.lock_outline_rounded,
              color: AppTheme.primaryCrimson,
              size: 40,
            ),
            const SizedBox(height: 12),
            const Text(
              'Enter Cancellation PIN',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Enter your 4-digit PIN to deactivate emergency mode',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
            ),
            const SizedBox(height: 20),
            // PIN Dots
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(4, (index) {
                final isFilled = index < _pin.length;
                return Container(
                  margin: const EdgeInsets.symmetric(horizontal: 8),
                  width: 16,
                  height: 16,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: isFilled ? AppTheme.primaryCrimson : Colors.transparent,
                    border: Border.all(
                      color: isFilled ? AppTheme.primaryCrimson : AppTheme.textMuted,
                      width: 2,
                    ),
                  ),
                );
              }),
            ),
            if (_errorMessage != null) ...[
              const SizedBox(height: 10),
              Text(
                _errorMessage!,
                style: const TextStyle(color: AppTheme.primaryCrimson, fontSize: 12),
              ),
            ],
            const SizedBox(height: 20),
            // Keypad
            Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildKeypadButton('1'),
                    _buildKeypadButton('2'),
                    _buildKeypadButton('3'),
                  ],
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildKeypadButton('4'),
                    _buildKeypadButton('5'),
                    _buildKeypadButton('6'),
                  ],
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildKeypadButton('7'),
                    _buildKeypadButton('8'),
                    _buildKeypadButton('9'),
                  ],
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildKeypadButton('', onPressed: () => Navigator.pop(context), child: const Text('Cancel', style: TextStyle(fontSize: 12, color: AppTheme.textSecondary))),
                    _buildKeypadButton('0'),
                    _buildKeypadButton('', onPressed: _onDelete, child: const Icon(Icons.backspace_outlined, color: Colors.white, size: 20)),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
