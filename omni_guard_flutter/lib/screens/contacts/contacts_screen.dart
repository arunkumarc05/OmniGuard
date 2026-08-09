import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/theme.dart';
import '../../models/contact_model.dart';
import '../../providers/contacts_provider.dart';
import 'add_contact_sheet.dart';

class ContactsScreen extends StatelessWidget {
  const ContactsScreen({super.key});

  void _callNumber(String phoneNumber) async {
    final uri = Uri.parse('tel:$phoneNumber');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  void _showAddContactSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const AddContactSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final contactsProvider = Provider.of<ContactsProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.backgroundDark,
      appBar: AppBar(
        title: const Text('EMERGENCY CONTACTS'),
        actions: [
          IconButton(
            icon: const Icon(Icons.person_add_rounded, color: AppTheme.primaryCrimson),
            onPressed: () => _showAddContactSheet(context),
          ),
        ],
      ),
      body: contactsProvider.isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryCrimson))
          : contactsProvider.contacts.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.people_outline_rounded, size: 64, color: AppTheme.textMuted),
                      const SizedBox(height: 16),
                      const Text(
                        'No Emergency Contacts Yet',
                        style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Add trusted family or friends to notify during an SOS.',
                        style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                      ),
                      const SizedBox(height: 24),
                      ElevatedButton.icon(
                        onPressed: () => _showAddContactSheet(context),
                        icon: const Icon(Icons.add),
                        label: const Text('Add First Contact'),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(20),
                  itemCount: contactsProvider.contacts.length,
                  itemBuilder: (context, index) {
                    final contact = contactsProvider.contacts[index];
                    return Container(
                      margin: const EdgeInsets.only(bottom: 14),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppTheme.cardDark,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: contact.isPrimary ? AppTheme.primaryCrimson : AppTheme.borderDark,
                          width: contact.isPrimary ? 1.5 : 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 24,
                            backgroundColor: contact.isPrimary
                                ? AppTheme.primaryCrimson.withOpacity(0.2)
                                : AppTheme.surfaceDark,
                            child: Text(
                              contact.name.isNotEmpty ? contact.name[0].toUpperCase() : '?',
                              style: TextStyle(
                                color: contact.isPrimary ? AppTheme.primaryCrimson : Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 18,
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text(
                                      contact.name,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    if (contact.isPrimary) ...[
                                      const SizedBox(width: 8),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                        decoration: BoxDecoration(
                                          color: AppTheme.primaryCrimson,
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: const Text('PRIMARY', style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w900)),
                                      ),
                                    ],
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  contact.phoneNumber,
                                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                                ),
                                Text(
                                  contact.relationship,
                                  style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.call_rounded, color: AppTheme.successGreen),
                            onPressed: () => _callNumber(contact.phoneNumber),
                          ),
                          PopupMenuButton<String>(
                            icon: const Icon(Icons.more_vert_rounded, color: AppTheme.textMuted),
                            color: AppTheme.surfaceDark,
                            onSelected: (value) {
                              if (value == 'primary') {
                                contactsProvider.togglePrimary(contact.id);
                              } else if (value == 'delete') {
                                contactsProvider.removeContact(contact.id);
                              }
                            },
                            itemBuilder: (ctx) => [
                              const PopupMenuItem(
                                value: 'primary',
                                child: Text('Set as Primary Contact', style: TextStyle(color: Colors.white)),
                              ),
                              const PopupMenuItem(
                                value: 'delete',
                                child: Text('Delete Contact', style: TextStyle(color: AppTheme.primaryCrimson)),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
    );
  }
}
