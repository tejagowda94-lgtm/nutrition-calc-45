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

export default function AddMedicineScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [times, setTimes] = useState(['']);
  const [loading, setLoading] = useState(false);

  const addTimeSlot = () => {
    setTimes([...times, '']);
  };

  const removeTimeSlot = (index: number) => {
    setTimes(times.filter((_, i) => i !== index));
  };

  const updateTime = (index: number, value: string) => {
    const newTimes = [...times];
    newTimes[index] = value;
    setTimes(newTimes);
  };

  const scheduleMedicineNotification = async (
    medicineName: string,
    medicationTimes: string[]
  ) => {
    try {
      for (const time of medicationTimes) {
        const [hours, minutes] = time.split(':').map(Number);
        const trigger = {
          hour: hours,
          minute: minutes,
          repeats: true,
        };

        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Medicine Reminder',
            body: `Time to take ${medicineName}`,
            sound: true,
          },
          trigger,
        });
      }
    } catch (error) {
      console.error('Error scheduling medicine notification:', error);
    }
  };

  const addMedicine = async () => {
    if (!name || !dosage) {
      Alert.alert('Error', 'Please enter medicine name and dosage');
      return;
    }

    const validTimes = times.filter((t) => t.trim() !== '');
    if (validTimes.length === 0) {
      Alert.alert('Error', 'Please add at least one time');
      return;
    }

    // Validate time format
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    for (const time of validTimes) {
      if (!timeRegex.test(time)) {
        Alert.alert('Error', 'Please enter all times in HH:MM format (e.g., 09:00)');
        return;
      }
    }

    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');

      // Add medicine to backend
      await axios.post(`${BACKEND_URL}/api/medicine`, {
        user_id: userId,
        name,
        dosage,
        frequency,
        times: validTimes,
      });

      // Schedule notifications
      await scheduleMedicineNotification(name, validTimes);

      Alert.alert('Success', 'Medicine added successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('Error adding medicine:', error);
      Alert.alert('Error', 'Failed to add medicine');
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
        <Text style={styles.headerTitle}>Add Medicine</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Medicine Name */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Medicine Name</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="medical" size={20} color="#F44336" />
            <TextInput
              style={styles.input}
              placeholder="Enter medicine name"
              placeholderTextColor="#666"
              value={name}
              onChangeText={setName}
            />
          </View>
        </View>

        {/* Dosage */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dosage</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="pulse" size={20} color="#4CAF50" />
            <TextInput
              style={styles.input}
              placeholder="e.g., 500mg, 1 tablet, 5ml"
              placeholderTextColor="#666"
              value={dosage}
              onChangeText={setDosage}
            />
          </View>
        </View>

        {/* Frequency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequency</Text>
          <View style={styles.frequencyContainer}>
            {[
              { value: 'daily', label: 'Daily' },
              { value: 'twice_daily', label: 'Twice Daily' },
              { value: 'thrice_daily', label: 'Thrice Daily' },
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

        {/* Times */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Times</Text>
            <TouchableOpacity onPress={addTimeSlot}>
              <Ionicons name="add-circle" size={28} color="#4CAF50" />
            </TouchableOpacity>
          </View>

          {times.map((time, index) => (
            <View key={index} style={styles.timeInputRow}>
              <View style={styles.timeInputContainer}>
                <Ionicons name="time" size={20} color="#2196F3" />
                <TextInput
                  style={styles.input}
                  placeholder="HH:MM (e.g., 09:00)"
                  placeholderTextColor="#666"
                  value={time}
                  onChangeText={(value) => updateTime(index, value)}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              {times.length > 1 && (
                <TouchableOpacity onPress={() => removeTimeSlot(index)}>
                  <Ionicons name="trash" size={20} color="#F44336" />
                </TouchableOpacity>
              )}
            </View>
          ))}
          <Text style={styles.hint}>Enter times in 24-hour format</Text>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#2196F3" />
          <Text style={styles.infoText}>
            You'll receive notifications at the specified times to remind you to take
            your medicine.
          </Text>
        </View>
      </ScrollView>

      {/* Add Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.addButton, loading && styles.addButtonDisabled]}
          onPress={addMedicine}
          disabled={loading}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addButtonText}>
            {loading ? 'Adding...' : 'Add Medicine'}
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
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
  frequencyContainer: {
    gap: 8,
  },
  frequencyButton: {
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
  timeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  timeInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  hint: {
    fontSize: 12,
    color: '#78909C',
    marginTop: 4,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#B0BEC5',
    lineHeight: 20,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E2A3A',
  },
  addButton: {
    backgroundColor: '#F44336',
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