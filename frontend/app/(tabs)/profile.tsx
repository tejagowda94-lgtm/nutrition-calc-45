import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ProfileScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    weight: '',
    height: '',
    age: '',
    activity_level: '',
    goal: '',
  });

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async () => {
    try {
      const id = await AsyncStorage.getItem('userId');
      if (id) {
        setUserId(id);
        await fetchProfile(id);
      }
    } catch (error) {
      console.error('Error initializing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async (uid: string) => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/users/${uid}`);
      setProfile(response.data);
      setFormData({
        weight: response.data.weight.toString(),
        height: response.data.height.toString(),
        age: response.data.age.toString(),
        activity_level: response.data.activity_level,
        goal: response.data.goal,
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const updateProfile = async () => {
    try {
      await axios.put(`${BACKEND_URL}/api/users/${userId}`, {
        name: profile.name,
        age: parseInt(formData.age),
        gender: profile.gender,
        weight: parseFloat(formData.weight),
        height: parseFloat(formData.height),
        activity_level: formData.activity_level,
        goal: formData.goal,
      });
      await fetchProfile(userId);
      setEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const logWeight = async () => {
    try {
      await axios.post(`${BACKEND_URL}/api/weight`, {
        user_id: userId,
        weight: parseFloat(formData.weight),
      });
      Alert.alert('Success', 'Weight logged successfully');
    } catch (error) {
      console.error('Error logging weight:', error);
      Alert.alert('Error', 'Failed to log weight');
    }
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { text: 'Underweight', color: '#2196F3' };
    if (bmi < 25) return { text: 'Normal', color: '#4CAF50' };
    if (bmi < 30) return { text: 'Overweight', color: '#FF9800' };
    return { text: 'Obese', color: '#F44336' };
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Profile not found</Text>
      </View>
    );
  }

  const bmiInfo = getBMICategory(profile.bmi || 0);

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={48} color="#fff" />
        </View>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.email}>
          {profile.age} years • {profile.gender}
        </Text>
      </View>

      {/* BMI Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="fitness" size={24} color="#4CAF50" />
          <Text style={styles.cardTitle}>Body Mass Index</Text>
        </View>
        <View style={styles.bmiContainer}>
          <Text style={styles.bmiValue}>{profile.bmi?.toFixed(1) || 0}</Text>
          <View style={[styles.bmiCategoryBadge, { backgroundColor: `${bmiInfo.color}20` }]}>
            <Text style={[styles.bmiCategory, { color: bmiInfo.color }]}>
              {bmiInfo.text}
            </Text>
          </View>
        </View>
      </View>

      {/* Daily Goals */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="trophy" size={24} color="#FF9800" />
          <Text style={styles.cardTitle}>Daily Goals</Text>
        </View>
        <View style={styles.goalItem}>
          <Ionicons name="nutrition" size={20} color="#4CAF50" />
          <Text style={styles.goalLabel}>Calorie Goal</Text>
          <Text style={styles.goalValue}>
            {Math.round(profile.daily_calorie_goal || 0)} kcal
          </Text>
        </View>
        <View style={styles.goalItem}>
          <Ionicons name="water" size={20} color="#2196F3" />
          <Text style={styles.goalLabel}>Water Goal</Text>
          <Text style={styles.goalValue}>
            {profile.daily_water_goal || 8} glasses
          </Text>
        </View>
      </View>

      {/* Stats & Details */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="stats-chart" size={24} color="#9C27B0" />
          <Text style={styles.cardTitle}>Physical Details</Text>
          {!editing && (
            <TouchableOpacity onPress={() => setEditing(true)}>
              <Ionicons name="create" size={20} color="#4CAF50" />
            </TouchableOpacity>
          )}
        </View>

        {editing ? (
          <View>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                value={formData.weight}
                onChangeText={(value) =>
                  setFormData({ ...formData, weight: value })
                }
                keyboardType="decimal-pad"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput
                style={styles.input}
                value={formData.height}
                onChangeText={(value) =>
                  setFormData({ ...formData, height: value })
                }
                keyboardType="decimal-pad"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Age</Text>
              <TextInput
                style={styles.input}
                value={formData.age}
                onChangeText={(value) => setFormData({ ...formData, age: value })}
                keyboardType="numeric"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditing(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={updateProfile}
              >
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Weight</Text>
              <Text style={styles.statValue}>{profile.weight} kg</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Height</Text>
              <Text style={styles.statValue}>{profile.height} cm</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Activity Level</Text>
              <Text style={styles.statValue}>
                {profile.activity_level?.replace('_', ' ')}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Goal</Text>
              <Text style={styles.statValue}>
                {profile.goal?.replace('_', ' ')}
              </Text>
            </View>

            <TouchableOpacity style={styles.logWeightButton} onPress={logWeight}>
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.logWeightText}>Log Current Weight</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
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
  header: {
    alignItems: 'center',
    padding: 24,
    paddingTop: 16,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#1E2A3A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  email: {
    fontSize: 14,
    color: '#B0BEC5',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  card: {
    backgroundColor: '#1E2A3A',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  bmiContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  bmiValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  bmiCategoryBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  bmiCategory: {
    fontSize: 16,
    fontWeight: '600',
  },
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  goalLabel: {
    flex: 1,
    fontSize: 16,
    color: '#B0BEC5',
  },
  goalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#37474F',
  },
  statLabel: {
    fontSize: 16,
    color: '#B0BEC5',
    textTransform: 'capitalize',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'capitalize',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#B0BEC5',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0A1628',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#37474F',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#37474F',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  logWeightButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  logWeightText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});