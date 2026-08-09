import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/contact_model.dart';
import '../../providers/contacts_provider.dart';

class AddContactSheet extends StatefulWidget {
  const AddContactSheet({super.key});

  @override
  State<AddContactSheet> createState() => _AddContactSheetState();
}

class _AddContactSheetState extends State<AddContactSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  String _relationship = 'Family';
  bool _isPrimary = false;

  final List<String> _relations = ['Family', 'Friend', 'Neighbor', 'Doctor', 'Colleague', 'Police'];

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _submit() {
    if (_formKey.currentState!.validate()) {
      final contacts = Provider.of<ContactsProvider>(context, listen: false);
      final newContact = EmergencyContact(
        id: 'contact_${DateTime.now().millisecondsSinceEpoch}',
        name: _nameController.text.trim(),
        phoneNumber: _phoneController.text.trim(),
        relationship: _relationship,
        isPrimary: _isPrimary,
      );

      contacts.addContact(newContact);
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.only(
        top: 24,
        left: 24,
        right: 24,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      decoration: const BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Add Emergency Contact',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded, color: AppTheme.textMuted),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
            const SizedBox(height: 18),
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(
                labelText: 'Full Name',
                prefixIcon: Icon(Icons.person_outline_rounded, color: AppTheme.textMuted),
              ),
              validator: (v) => v == null || v.trim().isEmpty ? 'Please enter a contact name' : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Phone Number',
                prefixIcon: Icon(Icons.phone_outlined, color: AppTheme.textMuted),
              ),
              validator: (v) => v == null || v.trim().isEmpty ? 'Please enter a valid phone number' : null,
            ),
            const SizedBox(height: 14),
            DropdownButtonFormField<String>(
              value: _relationship,
              decoration: const InputDecoration(
                labelText: 'Relationship',
                prefixIcon: Icon(Icons.favorite_outline_rounded, color: AppTheme.textMuted),
              ),
              dropdownColor: AppTheme.cardDark,
              items: _relations.map((r) => DropdownMenuItem(value: r, child: Text(r, style: const TextStyle(color: Colors.white)))).toList(),
              onChanged: (val) {
                if (val != null) setState(() => _relationship = val);
              },
            ),
            const SizedBox(height: 12),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Set as Primary Contact', style: TextStyle(color: Colors.white, fontSize: 14)),
              subtitle: const Text('Will be prioritized for urgent call dispatch', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
              value: _isPrimary,
              activeColor: AppTheme.primaryCrimson,
              onChanged: (val) => setState(() => _isPrimary = val),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _submit,
                child: const Text('Save Contact'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
