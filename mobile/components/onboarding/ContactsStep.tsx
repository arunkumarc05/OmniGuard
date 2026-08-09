/**
 * Onboarding Step 3 — Emergency Contacts Setup
 * 
 * Captures up to 5 emergency contacts with priority ordering and notification preferences:
 * Name, phone, email, relationship, and SMS/Call/Push options.
 */

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  Modal,
  Alert
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  priority: number;
  notifyViaSMS: boolean;
  notifyViaCall: boolean;
  notifyViaPush: boolean;
}

interface ContactsStepProps {
  contacts: EmergencyContact[];
  onChange: (contacts: EmergencyContact[]) => void;
  onNext?: () => void;
  onBack?: () => void;
  showNavigationButtons?: boolean;
}

export const ContactsStep: React.FC<ContactsStepProps> = ({ 
  contacts, 
  onChange, 
  onNext = () => {}, 
  onBack = () => {},
  showNavigationButtons = true
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  
  // Modal Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState('Friend');
  const [sms, setSms] = useState(true);
  const [call, setCall] = useState(true);
  const [push, setPush] = useState(false);

  const openAddModal = () => {
    setEditingContact(null);
    setName('');
    setPhone('');
    setEmail('');
    setRelationship('Friend');
    setSms(true);
    setCall(true);
    setPush(false);
    setModalVisible(true);
  };

  const openEditModal = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setName(contact.name);
    setPhone(contact.phone);
    setEmail(contact.email);
    setRelationship(contact.relationship);
    setSms(contact.notifyViaSMS);
    setCall(contact.notifyViaCall);
    setPush(contact.notifyViaPush);
    setModalVisible(true);
  };

  const handleSaveContact = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Required Fields', 'Please enter both name and phone number.');
      return;
    }

    if (editingContact) {
      // Edit mode
      const updated = contacts.map(c => 
        c.id === editingContact.id 
          ? { ...c, name, phone, email, relationship, notifyViaSMS: sms, notifyViaCall: call, notifyViaPush: push } 
          : c
      );
      onChange(updated);
    } else {
      // Add mode
      if (contacts.length >= 5) {
        Alert.alert('Contact Limit', 'You can add up to 5 emergency contacts.');
        return;
      }
      const newContact: EmergencyContact = {
        id: Math.random().toString(),
        name,
        phone,
        email,
        relationship,
        priority: contacts.length + 1,
        notifyViaSMS: sms,
        notifyViaCall: call,
        notifyViaPush: push
      };
      onChange([...contacts, newContact]);
    }

    setModalVisible(false);
  };

  const handleDeleteContact = (id: string) => {
    const filtered = contacts.filter(c => c.id !== id);
    // Reassign priorities
    const reordered = filtered.map((c, index) => ({
      ...c,
      priority: index + 1
    }));
    onChange(reordered);
  };

  const movePriority = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === contacts.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...contacts];
    
    // Swap items
    const temp = reordered[index]!;
    reordered[index] = reordered[targetIndex]!;
    reordered[targetIndex] = temp;

    // Recalculate priorities
    const finalized = reordered.map((c, idx) => ({
      ...c,
      priority: idx + 1
    }));

    onChange(finalized);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Emergency Contacts</Text>
      <Text style={styles.subtitle}>
        Configure up to 5 trusted contacts. They will receive your live GPS tracking map and notification alerts. Priority 1 is called automatically.
      </Text>

      <ScrollView style={styles.listContainer}>
        {contacts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="shield-account-outline" size={64} color={Colors.dark.textTertiary} />
            <Text style={styles.emptyTitle}>No Contacts Added Yet</Text>
            <Text style={styles.emptyDesc}>You must configure at least one trusted contact to receive help notifications.</Text>
          </View>
        ) : (
          contacts.map((contact, index) => (
            <View key={contact.id} style={styles.contactCard}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{contact.name.substring(0, 2).toUpperCase()}</Text>
                  <View style={styles.priorityBadge}>
                    <Text style={styles.priorityText}>{contact.priority}</Text>
                  </View>
                </View>
                <View style={styles.headerInfo}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactSub}>{contact.relationship} • {contact.phone}</Text>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(contact)}>
                    <MaterialCommunityIcons name="pencil" size={18} color={Colors.dark.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleDeleteContact(contact.id)}>
                    <MaterialCommunityIcons name="delete" size={18} color={Colors.dark.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.cardFooter}>
                {/* Notification preferences indicators */}
                <View style={styles.channels}>
                  <View style={[styles.channelItem, contact.notifyViaSMS && styles.channelItemActive]}>
                    <MaterialCommunityIcons name="message-text" size={14} color={contact.notifyViaSMS ? Colors.dark.safe : Colors.dark.textTertiary} />
                    <Text style={[styles.channelText, contact.notifyViaSMS && styles.channelTextActive]}>SMS</Text>
                  </View>
                  <View style={[styles.channelItem, contact.notifyViaCall && styles.channelItemActive]}>
                    <MaterialCommunityIcons name="phone" size={14} color={contact.notifyViaCall ? Colors.dark.safe : Colors.dark.textTertiary} />
                    <Text style={[styles.channelText, contact.notifyViaCall && styles.channelTextActive]}>Call</Text>
                  </View>
                  <View style={[styles.channelItem, contact.notifyViaPush && styles.channelItemActive]}>
                    <MaterialCommunityIcons name="bell" size={14} color={contact.notifyViaPush ? Colors.dark.safe : Colors.dark.textTertiary} />
                    <Text style={[styles.channelText, contact.notifyViaPush && styles.channelTextActive]}>Push</Text>
                  </View>
                </View>

                {/* Priority sorting controls */}
                <View style={styles.sortingBtns}>
                  <TouchableOpacity 
                    style={[styles.sortBtn, index === 0 && styles.sortBtnDisabled]} 
                    onPress={() => movePriority(index, 'up')}
                    disabled={index === 0}
                  >
                    <MaterialCommunityIcons name="chevron-up" size={16} color={index === 0 ? Colors.dark.textTertiary : Colors.dark.text} />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.sortBtn, index === contacts.length - 1 && styles.sortBtnDisabled]} 
                    onPress={() => movePriority(index, 'down')}
                    disabled={index === contacts.length - 1}
                  >
                    <MaterialCommunityIcons name="chevron-down" size={16} color={index === contacts.length - 1 ? Colors.dark.textTertiary : Colors.dark.text} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}

        {contacts.length < 5 && (
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <MaterialCommunityIcons name="plus" size={20} color={Colors.dark.primary} />
            <Text style={styles.addBtnText}>Add Emergency Contact</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Action Buttons */}
      {showNavigationButtons && (
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.nextBtn, contacts.length === 0 && styles.nextBtnDisabled]} 
            onPress={onNext}
            disabled={contacts.length === 0}
          >
            <Text style={styles.nextBtnText}>Continue</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={contacts.length > 0 ? Colors.dark.textInverse : Colors.dark.textTertiary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Add / Edit Contact Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingContact ? 'Edit Contact' : 'Add Emergency Contact'}</Text>
            
            <ScrollView style={styles.modalForm}>
              {/* Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Contact Name"
                  placeholderTextColor={Colors.dark.textTertiary}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Phone */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="+1234567890"
                  placeholderTextColor={Colors.dark.textTertiary}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="contact@email.com"
                  placeholderTextColor={Colors.dark.textTertiary}
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              {/* Relationship */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Relationship</Text>
                <View style={styles.relationsRow}>
                  {['Family', 'Friend', 'Partner', 'Other'].map((rel) => (
                    <TouchableOpacity
                      key={rel}
                      style={[styles.relationChip, relationship === rel && styles.relationChipActive]}
                      onPress={() => setRelationship(rel)}
                    >
                      <Text style={[styles.relationText, relationship === rel && styles.relationTextActive]}>
                        {rel}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Notification Toggles */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Notification Methods</Text>
                <View style={styles.toggleRow}>
                  <TouchableOpacity 
                    style={[styles.toggleBtn, sms && styles.toggleBtnActive]}
                    onPress={() => setSms(!sms)}
                  >
                    <MaterialCommunityIcons name={sms ? 'checkbox-marked-outline' : 'checkbox-blank-outline'} size={20} color={sms ? Colors.dark.safe : Colors.dark.textSecondary} />
                    <Text style={styles.toggleBtnText}>SMS Alert</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.toggleBtn, call && styles.toggleBtnActive]}
                    onPress={() => setCall(!call)}
                  >
                    <MaterialCommunityIcons name={call ? 'checkbox-marked-outline' : 'checkbox-blank-outline'} size={20} color={call ? Colors.dark.safe : Colors.dark.textSecondary} />
                    <Text style={styles.toggleBtnText}>Voice Call (Priority 1)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.toggleBtn, push && styles.toggleBtnActive]}
                    onPress={() => setPush(!push)}
                  >
                    <MaterialCommunityIcons name={push ? 'checkbox-marked-outline' : 'checkbox-blank-outline'} size={20} color={push ? Colors.dark.safe : Colors.dark.textSecondary} />
                    <Text style={styles.toggleBtnText}>FCM Push</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveContact}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.sizes.sm * Typography.lineHeights.normal,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.xl,
  },
  listContainer: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing['4xl'],
  },
  emptyTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  emptyDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  contactCard: {
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: '#222830',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.primary,
  },
  priorityBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.dark.primary,
    width: 18,
    height: 18,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.textInverse,
  },
  headerInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  contactName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.text,
  },
  contactSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#222830',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.divider,
  },
  channels: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  channelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222830',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    gap: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  channelItemActive: {
    borderColor: 'rgba(34, 197, 94, 0.2)',
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  channelText: {
    fontSize: 10,
    color: Colors.dark.textTertiary,
  },
  channelTextActive: {
    color: Colors.dark.safe,
    fontWeight: Typography.weights.semibold,
  },
  sortingBtns: {
    flexDirection: 'row',
    gap: 4,
  },
  sortBtn: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#222830',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortBtnDisabled: {
    opacity: 0.3,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.dark.primary,
    backgroundColor: 'rgba(229, 62, 62, 0.03)',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
    marginBottom: Spacing['2xl'],
    gap: Spacing.sm,
  },
  addBtnText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },
  btnRow: {
    flexDirection: 'row',
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  backBtn: {
    flex: 1,
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },
  nextBtn: {
    flex: 2,
    height: 52,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.dark.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  nextBtnDisabled: {
    backgroundColor: Colors.dark.surface,
    borderColor: Colors.dark.border,
    borderWidth: 1,
  },
  nextBtnText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginBottom: Spacing.lg,
  },
  modalForm: {
    marginBottom: Spacing.xl,
  },
  modalInput: {
    backgroundColor: Colors.dark.inputBackground,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
  },
  relationsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  relationChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: '#222830',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  relationChipActive: {
    borderColor: Colors.dark.primary,
    backgroundColor: 'rgba(229, 62, 62, 0.1)',
  },
  relationText: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
  },
  relationTextActive: {
    color: Colors.dark.primary,
    fontWeight: Typography.weights.semibold,
  },
  toggleRow: {
    gap: Spacing.sm,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222830',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  toggleBtnActive: {
    borderColor: 'rgba(34, 197, 94, 0.2)',
  },
  toggleBtnText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  modalCancelText: {
    color: Colors.dark.text,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },
  modalSaveBtn: {
    flex: 2,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    color: Colors.dark.textInverse,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.xs,
  },
});
