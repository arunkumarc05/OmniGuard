/**
 * History Screen
 * 
 * Lists past emergency alerts registered by the user.
 * Displays triggers, locations, timestamps, and provides an audio player for recorded evidence.
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  Share,
  Alert
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

interface EmergencyEvent {
  id: string;
  triggerMethod: string;
  triggerPhrase?: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  startTime: string;
  endTime?: string;
  status: 'active' | 'resolved' | 'falseAlarm';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  contactsNotified: string[];
  audioUrl?: string;
  evidenceHash?: string;
}

export default function HistoryScreen() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EmergencyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Audio player state
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    fetchHistory();
    return () => {
      // Unload sound when screen unmounts
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [user]);

  const fetchHistory = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, 'emergencies'),
        where('userId', '==', user.uid),
        orderBy('startTime', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const list: EmergencyEvent[] = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as EmergencyEvent);
      });
      setEvents(list);
    } catch (error) {
      console.error('Error fetching emergency history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHistory();
  };

  const handleToggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
    stopAudio();
  };

  const playAudio = async (audioUrl: string, id: string) => {
    try {
      if (playingId === id && sound) {
        if (isPlaying) {
          await sound.pauseAsync();
          setIsPlaying(false);
        } else {
          await sound.playAsync();
          setIsPlaying(true);
        }
        return;
      }

      // If playing another audio, stop it first
      await stopAudio();

      setAudioLoading(true);
      setPlayingId(id);

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true }
      );

      setSound(newSound);
      setIsPlaying(true);
      setAudioLoading(false);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
          setPlayingId(null);
        }
      });

    } catch (error) {
      console.error('Failed to play evidence audio:', error);
      setAudioLoading(false);
      setPlayingId(null);
      Alert.alert('Playback Failed', 'Could not stream evidence recording.');
    }
  };

  const stopAudio = async () => {
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
    setPlayingId(null);
  };

  const handleShareEvidence = async (event: EmergencyEvent) => {
    try {
      const content = `🛡️ OmniGuard Evidence Package
Event ID: ${event.id}
Time: ${new Date(event.startTime).toLocaleString()}
Status: ${event.status.toUpperCase()}
Location Address: ${event.location.address}
Location Pin: https://maps.google.com/?q=${event.location.lat},${event.location.lng}
Evidence Audio: ${event.audioUrl || 'No recording file available'}
Evidence Integrity SHA-256 Hash: ${event.evidenceHash || 'Pending verification'}`;

      await Share.share({
        message: content,
        title: `OmniGuard Emergency Evidence #${event.id.substring(0, 8)}`,
      });
    } catch (e) {
      console.error('Share failed:', e);
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'voice': return 'microphone';
      case 'shake': return 'vibrate';
      case 'volume': return 'volume-high';
      case 'watch': return 'watch-variant';
      default: return 'gesture-tap';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return Colors.dark.primary;
      case 'resolved': return Colors.dark.safe;
      default: return Colors.dark.textSecondary;
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return Colors.dark.riskCritical;
      case 'high': return Colors.dark.riskHigh;
      case 'medium': return Colors.dark.riskMedium;
      default: return Colors.dark.riskLow;
    }
  };

  const renderItem = ({ item }: { item: EmergencyEvent }) => {
    const isExpanded = expandedId === item.id;
    const date = new Date(item.startTime);
    const dateFormatted = date.toLocaleDateString();
    const timeFormatted = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <View style={[styles.card, isExpanded && styles.cardExpanded]}>
        <TouchableOpacity 
          style={styles.cardHeader} 
          onPress={() => handleToggleExpand(item.id)}
          activeOpacity={0.7}
        >
          {/* Left Method Icon */}
          <View style={styles.methodBadge}>
            <MaterialCommunityIcons name={getMethodIcon(item.triggerMethod)} size={22} color={Colors.dark.primary} />
          </View>

          {/* Core Info */}
          <View style={styles.headerInfo}>
            <Text style={styles.eventTitle}>
              {item.triggerMethod.toUpperCase()} SOS Trigger
            </Text>
            <Text style={styles.eventTime}>{dateFormatted} • {timeFormatted}</Text>
          </View>

          {/* Right Status */}
          <View style={styles.badgesColumn}>
            <View style={[styles.badge, { backgroundColor: 'rgba(33,38,45,0.7)', borderColor: getStatusColor(item.status), borderWidth: 1 }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
                {item.status === 'falseAlarm' ? 'FALSE ALARM' : item.status.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getRiskColor(item.riskLevel), marginTop: 4 }]}>
              <Text style={[styles.badgeText, { color: Colors.dark.textInverse }]}>
                {item.riskLevel.toUpperCase()}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.expandedContent}>
            <View style={styles.divider} />
            
            {/* Details */}
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="map-marker" size={16} color={Colors.dark.textSecondary} />
              <Text style={styles.detailText}>{item.location.address}</Text>
            </View>

            {item.triggerPhrase ? (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="bullhorn-outline" size={16} color={Colors.dark.textSecondary} />
                <Text style={styles.detailText}>Phrase: "{item.triggerPhrase}"</Text>
              </View>
            ) : null}

            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="bell-ring-outline" size={16} color={Colors.dark.textSecondary} />
              <Text style={styles.detailText}>Notified: {item.contactsNotified.join(', ') || 'No contacts notified'}</Text>
            </View>

            {/* Audio Evidence Vault */}
            {item.audioUrl ? (
              <View style={styles.audioVault}>
                <Text style={styles.vaultTitle}>Evidence Audio Clip</Text>
                <TouchableOpacity 
                  style={[styles.audioBtn, playingId === item.id && isPlaying && styles.audioBtnPlaying]}
                  onPress={() => playAudio(item.audioUrl!, item.id)}
                  disabled={audioLoading && playingId === item.id}
                >
                  {audioLoading && playingId === item.id ? (
                    <ActivityIndicator size="small" color={Colors.dark.text} />
                  ) : (
                    <MaterialCommunityIcons 
                      name={playingId === item.id && isPlaying ? 'pause' : 'play'} 
                      size={20} 
                      color={Colors.dark.text} 
                    />
                  )}
                  <Text style={styles.audioBtnText}>
                    {playingId === item.id && isPlaying ? 'Pause Evidence Audio' : 'Play Evidence Recording'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.noAudio}>
                <Text style={styles.noAudioText}>No voice evidence recorded for this event.</Text>
              </View>
            )}

            {/* Share Package */}
            <TouchableOpacity style={styles.shareBtn} onPress={() => handleShareEvidence(item)}>
              <MaterialCommunityIcons name="share-variant" size={18} color={Colors.dark.textInverse} />
              <Text style={styles.shareBtnText}>Export Evidence Package</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Emergency History</Text>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
        </View>
      ) : events.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="history" size={72} color={Colors.dark.textTertiary} />
          <Text style={styles.emptyText}>No emergency logs recorded</Text>
          <Text style={styles.emptySub}>All triggers, GPS history, and ambient audio are archived here.</Text>
        </View>
      ) : (
        <FlatList
          data={events}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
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
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    overflow: 'hidden',
  },
  cardExpanded: {
    borderColor: 'rgba(229, 62, 62, 0.3)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  methodBadge: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: '#222830',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  headerInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
  },
  eventTime: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  badgesColumn: {
    alignItems: 'flex-end',
    marginLeft: Spacing.sm,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: Typography.weights.extrabold,
  },
  expandedContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.dark.divider,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  detailText: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  audioVault: {
    backgroundColor: '#222830',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  vaultTitle: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surfaceElevated,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  audioBtnPlaying: {
    borderColor: 'rgba(34, 197, 94, 0.4)',
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  audioBtnText: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.text,
    fontWeight: Typography.weights.semibold,
  },
  noAudio: {
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  noAudioText: {
    fontSize: Typography.sizes.xs,
    color: Colors.dark.textTertiary,
    fontStyle: 'italic',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.primary,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  shareBtnText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.textInverse,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing['3xl'],
  },
  emptyText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.dark.text,
    marginTop: Spacing.lg,
  },
  emptySub: {
    fontSize: Typography.sizes.sm,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    lineHeight: 18,
  },
});
