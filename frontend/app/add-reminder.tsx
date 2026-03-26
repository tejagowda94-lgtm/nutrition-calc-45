import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function AddReminderScreen() {
  const router = useRouter();
  const [reminderType, setReminderType] = useState('water');
  const [time, setTime] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const reminderTypes = [
    { value: 'water', label: 'Water', icon: 'water', color: '#2196F3' },
    { value: 'exercise', label: 'Exercise', icon: 'fitness', color: '#4CAF50' },
    { value: 'walking', label: 'Walking', icon: 'walk', color: '#FF9800' },
    { value: 'sleep', label: 'Sleep', icon: 'moon', color: '#9C27B0' },
    { value: 'wakeup', label: 'Wake Up', icon: 'sunny', color: '#FF5722' },
  ];

  const scheduleNotification = async (type: string, notificationTime: string, msg: string) => {
    try {
      const [hours, minutes] = notificationTime.split(':').map(Number);
      const trigger = {
        hour: hours,
        minute: minutes,
        repeats: true,
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${type.charAt(0).toUpperCase() + type.slice(1)} Reminder`,
          body: msg || `Time for ${type}!`,
          sound: true,
        },
        trigger,
      });
    } catch (error) {
      console.error('Error scheduling notification:', error);
    }
  };

  const addReminder = async () => {
    if (!time) {
      Alert.alert('Error', 'Please enter a time (HH:MM format)');
      return;
    }

    // Validate time format
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      Alert.alert('Error', 'Please enter time in HH:MM format (e.g., 09:00)');
      return;
    }

    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      
      // Create reminder in backend
      await axios.post(`${BACKEND_URL}/api/reminders`, {
        user_id: userId,
        type: reminderType,
        time,
        frequency,
        message: message || `Time for ${reminderType}!`,
      });

      // Schedule notification
      await scheduleNotification(reminderType, time, message || `Time for ${reminderType}!`);

      Alert.alert('Success', 'Reminder added successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('Error adding reminder:', error);
      Alert.alert('Error', 'Failed to add reminder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Reminder</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Reminder Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminder Type</Text>
          <View style={styles.typeGrid}>
            {reminderTypes.map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  styles.typeButton,
                  reminderType === type.value && styles.typeButtonActive,
                  { borderColor: type.color },
                ]}
                onPress={() => setReminderType(type.value)}
              >
                <Ionicons
                  name={type.icon as any}
                  size={32}
                  color={reminderType === type.value ? '#fff' : type.color}
                />
                <Text
                  style={[
                    styles.typeText,
                    reminderType === type.value && styles.typeTextActive,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Time Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Time</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="time" size={20} color="#4CAF50" />
            <TextInput
              style={styles.input}
              placeholder="HH:MM (e.g., 09:00)"
              placeholderTextColor="#666"
              value={time}
              onChangeText={setTime}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <Text style={styles.hint}>Enter time in 24-hour format</Text>
        </View>

        {/* Frequency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequency</Text>
          <View style={styles.frequencyContainer}>
            {[
              { value: 'daily', label: 'Daily' },
              { value: 'weekdays', label: 'Weekdays' },
              { value: 'weekends', label: 'Weekends' },
            ].map((freq) => (
              <TouchableOpacity
                key={freq.value}
                style={[
                  styles.frequencyButton,
                  frequency === freq.value && styles.frequencyButtonActive,
                ]}
                onPress={() => setFrequency(freq.value)}
              >
                <Text
                  style={[
                    styles.frequencyText,
                    frequency === freq.value && styles.frequencyTextActive,
                  ]}
                >
                  {freq.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Custom Message */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Custom Message (Optional)</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textArea}
              placeholder="Enter a custom reminder message..."
              placeholderTextColor="#666"
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>
      </ScrollView>

      {/* Add Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.addButton, loading && styles.addButtonDisabled]}
          onPress={addReminder}
          disabled={loading}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addButtonText}>
            {loading ? 'Adding...' : 'Add Reminder'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1628',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2A3A',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  typeButton: {
    width: '30%',
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
  },
  typeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  typeText: {
    fontSize: 12,
    color: '#B0BEC5',
  },
  typeTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  hint: {
    fontSize: 12,
    color: '#78909C',
    marginTop: 8,
  },
  frequencyContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  frequencyButton: {
    flex: 1,
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#37474F',
  },
  frequencyButtonActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  frequencyText: {
    fontSize: 14,
    color: '#B0BEC5',
  },
  frequencyTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  textAreaContainer: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 12,
  },
  textArea: {
    fontSize: 16,
    color: '#fff',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E2A3A',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonDisabled: {
    opacity: 0.6,
  },
  addButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
});