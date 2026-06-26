/**
 * Contacts Screen
 * 
 * Fetches and displays the user's emergency contacts from Firestore in real-time.
 * Supports Priority ordering, CRUD operations, and notification channels custom preferences.
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  ActivityIndicator, 
  Text 
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { collection, onSnapshot, query, orderBy, writeBatch, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Colors } from '../../constants/theme';
import { ContactsStep, EmergencyContact } from '../../components/onboarding/ContactsStep';

export default function ContactsScreen() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync contacts from Firestore in real-time
  useEffect(() => {
    if (!user) return;

    const contactsRef = collection(db, 'users', user.uid, 'contacts');
    const q = query(contactsRef, orderBy('priority', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: EmergencyContact[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as EmergencyContact);
      });
      setContacts(list);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching contacts:', error);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  // Handle updates (re-ordering, adding, editing, deleting)
  const handleContactsChange = async (updatedContacts: EmergencyContact[]) => {
    if (!user) return;

    try {
      const batch = writeBatch(db);
      
      // Determine what was deleted
      const currentIds = updatedContacts.map(c => c.id);
      const deleted = contacts.filter(c => !currentIds.includes(c.id));

      // 1. Delete removed contacts
      deleted.forEach(contact => {
        const contactRef = doc(db, 'users', user.uid, 'contacts', contact.id);
        batch.delete(contactRef);
      });

      // 2. Set/Update remaining contacts
      updatedContacts.forEach((contact) => {
        const contactRef = doc(db, 'users', user.uid, 'contacts', contact.id);
        batch.set(contactRef, {
          name: contact.name,
          phone: contact.phone,
          email: contact.email,
          relationship: contact.relationship,
          priority: contact.priority,
          notifyViaSMS: contact.notifyViaSMS,
          notifyViaCall: contact.notifyViaCall,
          notifyViaPush: contact.notifyViaPush,
        });
      });

      await batch.commit();
      console.log('✅ Contacts synced to Firestore');
    } catch (error) {
      console.error('❌ Failed to update contacts in Firestore:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Emergency Contacts</Text>
      </View>
      
      <ContactsStep 
        contacts={contacts}
        onChange={handleContactsChange}
        showNavigationButtons={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.dark.text,
  },
});
