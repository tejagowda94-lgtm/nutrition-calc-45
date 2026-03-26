import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function RemindersScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [reminders, setReminders] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async () => {
    try {
      const id = await AsyncStorage.getItem('userId');
      if (id) {
        setUserId(id);
        await fetchReminders(id);
      }
    } catch (error) {
      console.error('Error initializing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReminders = async (uid: string) => {
    try {
      const [remindersResponse, medicinesResponse] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/reminders/${uid}`),
        axios.get(`${BACKEND_URL}/api/medicine/${uid}`),
      ]);

      setReminders(remindersResponse.data);
      setMedicines(medicinesResponse.data);
    } catch (error) {
      console.error('Error fetching reminders:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchReminders(userId);
    setRefreshing(false);
  };

  const deleteReminder = async (reminderId: string) => {
    try {
      await axios.delete(`${BACKEND_URL}/api/reminders/${reminderId}`);
      await fetchReminders(userId);
      Alert.alert('Success', 'Reminder deleted');
    } catch (error) {
      console.error('Error deleting reminder:', error);
      Alert.alert('Error', 'Failed to delete reminder');
    }
  };

  const deleteMedicine = async (medicineId: string) => {
    try {
      await axios.delete(`${BACKEND_URL}/api/medicine/${medicineId}`);
      await fetchReminders(userId);
      Alert.alert('Success', 'Medicine deleted');
    } catch (error) {
      console.error('Error deleting medicine:', error);
      Alert.alert('Error', 'Failed to delete medicine');
    }
  };

  const confirmDelete = (id: string, name: string, isMedicine: boolean) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => (isMedicine ? deleteMedicine(id) : deleteReminder(id)),
        },
      ]
    );
  };

  const getReminderIcon = (type: string) => {
    switch (type) {
      case 'water':
        return 'water';
      case 'exercise':
        return 'fitness';
      case 'walking':
        return 'walk';
      case 'sleep':
        return 'moon';
      case 'wakeup':
        return 'sunny';
      default:
        return 'notifications';
    }
  };

  const getReminderColor = (type: string) => {
    switch (type) {
      case 'water':
        return '#2196F3';
      case 'exercise':
        return '#4CAF50';
      case 'walking':
        return '#FF9800';
      case 'sleep':
        return '#9C27B0';
      case 'wakeup':
        return '#FF5722';
      default:
        return '#607D8B';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#4CAF50"
          />
        }
      >
        {/* Medicines Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <Ionicons name="medical" size={24} color="#F44336" />
              <Text style={styles.sectionTitle}>Medicines</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/add-medicine')}>
              <Ionicons name="add-circle" size={28} color="#4CAF50" />
            </TouchableOpacity>
          </View>

          {medicines.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="medical-outline" size={48} color="#37474F" />
              <Text style={styles.emptyText}>No medicines added</Text>
            </View>
          ) : (
            medicines.map((medicine) => (
              <View key={medicine._id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleContainer}>
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: 'rgba(244, 67, 54, 0.1)' },
                      ]}
                    >
                      <Ionicons name="medical" size={20} color="#F44336" />
                    </View>
                    <View>
                      <Text style={styles.cardTitle}>{medicine.name}</Text>
                      <Text style={styles.cardSubtitle}>{medicine.dosage}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      confirmDelete(medicine._id, medicine.name, true)
                    }
                  >
                    <Ionicons name="trash" size={20} color="#F44336" />
                  </TouchableOpacity>
                </View>
                <View style={styles.timesContainer}>
                  <Text style={styles.frequencyText}>{medicine.frequency}</Text>
                  <View style={styles.timesList}>
                    {medicine.times.map((time: string, index: number) => (
                      <View key={index} style={styles.timeChip}>
                        <Ionicons name="time" size={14} color="#4CAF50" />
                        <Text style={styles.timeText}>{time}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Reminders Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <Ionicons name="notifications" size={24} color="#FF9800" />
              <Text style={styles.sectionTitle}>Reminders</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/add-reminder')}>
              <Ionicons name="add-circle" size={28} color="#4CAF50" />
            </TouchableOpacity>
          </View>

          {reminders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="notifications-outline"
                size={48}
                color="#37474F"
              />
              <Text style={styles.emptyText}>No reminders set</Text>
            </View>
          ) : (
            reminders.map((reminder) => (
              <View key={reminder._id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleContainer}>
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: `${getReminderColor(reminder.type)}20`,
                        },
                      ]}
                    >
                      <Ionicons
                        name={getReminderIcon(reminder.type)}
                        size={20}
                        color={getReminderColor(reminder.type)}
                      />
                    </View>
                    <View>
                      <Text style={styles.cardTitle}>
                        {reminder.type.charAt(0).toUpperCase() +
                          reminder.type.slice(1)} Reminder
                      </Text>
                      {reminder.message && (
                        <Text style={styles.cardSubtitle}>
                          {reminder.message}
                        </Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      confirmDelete(
                        reminder._id,
                        `${reminder.type} reminder`,
                        false
                      )
                    }
                  >
                    <Ionicons name="trash" size={20} color="#F44336" />
                  </TouchableOpacity>
                </View>
                <View style={styles.reminderDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="time" size={16} color="#4CAF50" />
                    <Text style={styles.detailText}>{reminder.time}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="repeat" size={16} color="#2196F3" />
                    <Text style={styles.detailText}>{reminder.frequency}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1628',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  emptyCard: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#78909C',
    marginTop: 12,
  },
  card: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#B0BEC5',
    marginTop: 2,
  },
  timesContainer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#37474F',
  },
  frequencyText: {
    fontSize: 12,
    color: '#78909C',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  timesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A1628',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  timeText: {
    fontSize: 14,
    color: '#B0BEC5',
  },
  reminderDetails: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#37474F',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#B0BEC5',
  },
});