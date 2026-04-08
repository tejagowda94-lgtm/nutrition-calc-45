import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function FamilySetupScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<'select' | 'create'>('select');
  const [familyName, setFamilyName] = useState('');
  const [loading, setLoading] = useState(false);

  const createFamily = async () => {
    if (!familyName.trim()) {
      Alert.alert('Error', 'Please enter a family name');
      return;
    }

    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      
      const response = await axios.post(`${BACKEND_URL}/api/families`, {
        family_name: familyName,
        admin_id: userId,
      });

      await AsyncStorage.setItem('familyId', response.data.family_id);
      
      Alert.alert(
        'Success!',
        'Your family group has been created. You can now invite family members.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)'),
          },
        ]
      );
    } catch (error) {
      console.error('Error creating family:', error);
      Alert.alert('Error', 'Failed to create family group');
    } finally {
      setLoading(false);
    }
  };

  const skipForNow = async () => {
    Alert.alert(
      'Skip Family Setup?',
      'You can set up your family group later from the profile screen.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Skip',
          onPress: () => router.replace('/(tabs)'),
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="people" size={64} color="#4CAF50" />
          </View>
          <Text style={styles.title}>Family Health Tracking</Text>
          <Text style={styles.subtitle}>
            Keep your whole family healthy together. Track meals, medicines, and get
            alerts when someone needs help.
          </Text>
        </View>

        {mode === 'select' && (
          <View style={styles.optionsContainer}>
            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => setMode('create')}
            >
              <Ionicons name="add-circle" size={48} color="#4CAF50" />
              <Text style={styles.optionTitle}>Create Family Group</Text>
              <Text style={styles.optionDescription}>
                Start a new family group and invite your family members
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionCard} onPress={skipForNow}>
              <Ionicons name="person" size={48} color="#2196F3" />
              <Text style={styles.optionTitle}>Use Solo</Text>
              <Text style={styles.optionDescription}>
                Track your own health individually (you can add family later)
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {mode === 'create' && (
          <View style={styles.createContainer}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setMode('select')}
            >
              <Ionicons name="arrow-back" size={24} color="#4CAF50" />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>

            <Text style={styles.formTitle}>Create Your Family Group</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Family Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Smith Family, Johnson's"
                placeholderTextColor="#666"
                value={familyName}
                onChangeText={setFamilyName}
              />
            </View>

            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={24} color="#2196F3" />
              <Text style={styles.infoText}>
                After creating your family group, you'll be able to invite family
                members (mother, father, son, daughter, etc.) to join.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.createButton, loading && styles.createButtonDisabled]}
              onPress={createFamily}
              disabled={loading}
            >
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.createButtonText}>
                {loading ? 'Creating...' : 'Create Family Group'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1628',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#B0BEC5',
    textAlign: 'center',
    lineHeight: 24,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    backgroundColor: '#1E2A3A',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#37474F',
  },
  optionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: '#B0BEC5',
    textAlign: 'center',
    lineHeight: 20,
  },
  createContainer: {
    flex: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  backButtonText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#37474F',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#2196F3',
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#B0BEC5',
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
});