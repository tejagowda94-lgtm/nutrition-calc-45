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
import * as Notifications from 'expo-notifications';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function HomeScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyData, setDailyData] = useState({
    calories: 0,
    calorieGoal: 2000,
    protein: 0,
    carbs: 0,
    fats: 0,
    water: 0,
    waterGoal: 8,
  });
  const [upcomingReminders, setUpcomingReminders] = useState<any[]>([]);

  useEffect(() => {
    initializeUser();
    requestNotificationPermission();
  }, []);

  const requestNotificationPermission = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Notifications Disabled',
        'Please enable notifications to receive reminders for water, medicine, exercise, and more.'
      );
    }
  };

  const initializeUser = async () => {
    try {
      const id = await AsyncStorage.getItem('userId');
      const name = await AsyncStorage.getItem('userName');
      if (id) {
        setUserId(id);
        setUserName(name || 'User');
        await fetchDashboardData(id);
      }
    } catch (error) {
      console.error('Error initializing user:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardData = async (uid: string) => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Fetch user profile
      const userResponse = await axios.get(`${BACKEND_URL}/api/users/${uid}`);
      const calorieGoal = userResponse.data.daily_calorie_goal || 2000;
      const waterGoal = userResponse.data.daily_water_goal || 8;

      // Fetch today's meal summary
      const mealsResponse = await axios.get(
        `${BACKEND_URL}/api/meals/${uid}/summary/${today}`
      );

      // Fetch today's water log
      const waterResponse = await axios.get(
        `${BACKEND_URL}/api/water/${uid}/${today}`
      );

      // Fetch reminders
      const remindersResponse = await axios.get(
        `${BACKEND_URL}/api/reminders/${uid}`
      );

      // Fetch medicines
      const medicinesResponse = await axios.get(
        `${BACKEND_URL}/api/medicine/${uid}`
      );

      // Combine reminders and medicines for upcoming section
      const allReminders = [
        ...remindersResponse.data.map((r: any) => ({
          ...r,
          displayTime: r.time,
          displayType: r.type,
        })),
        ...medicinesResponse.data.map((m: any) => ({
          ...m,
          displayTime: m.times[0] || '00:00',
          displayType: 'medicine',
          name: m.name,
        })),
      ];

      setDailyData({
        calories: mealsResponse.data.total_calories || 0,
        calorieGoal,
        protein: mealsResponse.data.total_protein || 0,
        carbs: mealsResponse.data.total_carbs || 0,
        fats: mealsResponse.data.total_fats || 0,
        water: waterResponse.data.glasses || 0,
        waterGoal,
      });

      setUpcomingReminders(allReminders.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData(userId);
    setRefreshing(false);
  };

  const logWater = async () => {
    try {
      await axios.post(`${BACKEND_URL}/api/water`, {
        user_id: userId,
        glasses: 1,
      });
      await fetchDashboardData(userId);
      Alert.alert('Success', 'Water intake logged!');
    } catch (error) {
      console.error('Error logging water:', error);
      Alert.alert('Error', 'Failed to log water intake');
    }
  };

  const getCaloriePercentage = () => {
    return Math.min((dailyData.calories / dailyData.calorieGoal) * 100, 100);
  };

  const getWaterPercentage = () => {
    return Math.min((dailyData.water / dailyData.waterGoal) * 100, 100);
  };

  const getReminderIcon = (type: string) => {
    switch (type) {
      case 'water':
        return 'water';
      case 'medicine':
        return 'medical';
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

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#4CAF50"
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {userName}!</Text>
          <Text style={styles.date}>{format(new Date(), 'EEEE, MMMM d')}</Text>
        </View>
        <View style={styles.iconContainer}>
          <Ionicons name="fitness" size={32} color="#4CAF50" />
        </View>
      </View>

      {/* Calories Section */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="nutrition" size={24} color="#4CAF50" />
          <Text style={styles.cardTitle}>Daily Calories</Text>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${getCaloriePercentage()}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(dailyData.calories)} / {Math.round(dailyData.calorieGoal)} kcal
          </Text>
        </View>
        <View style={styles.macrosContainer}>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(dailyData.protein)}g</Text>
            <Text style={styles.macroLabel}>Protein</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(dailyData.carbs)}g</Text>
            <Text style={styles.macroLabel}>Carbs</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(dailyData.fats)}g</Text>
            <Text style={styles.macroLabel}>Fats</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.cardButton}
          onPress={() => router.push('/add-meal')}
        >
          <Ionicons name="add-circle" size={20} color="#4CAF50" />
          <Text style={styles.cardButtonText}>Log Meal</Text>
        </TouchableOpacity>
      </View>

      {/* Water Section */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="water" size={24} color="#2196F3" />
          <Text style={styles.cardTitle}>Water Intake</Text>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${getWaterPercentage()}%`, backgroundColor: '#2196F3' },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {dailyData.water} / {dailyData.waterGoal} glasses
          </Text>
        </View>
        <TouchableOpacity style={styles.waterButton} onPress={logWater}>
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.waterButtonText}>Add Glass</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/(tabs)/meals')}
        >
          <Ionicons name="restaurant" size={28} color="#4CAF50" />
          <Text style={styles.quickActionText}>Meals</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/add-reminder')}
        >
          <Ionicons name="time" size={28} color="#FF9800" />
          <Text style={styles.quickActionText}>Reminder</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/add-medicine')}
        >
          <Ionicons name="medical" size={28} color="#F44336" />
          <Text style={styles.quickActionText}>Medicine</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Ionicons name="person" size={28} color="#9C27B0" />
          <Text style={styles.quickActionText}>Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Upcoming Reminders */}
      {upcomingReminders.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="notifications" size={24} color="#FF9800" />
            <Text style={styles.cardTitle}>Upcoming Reminders</Text>
          </View>
          {upcomingReminders.map((reminder, index) => (
            <View key={index} style={styles.reminderItem}>
              <Ionicons
                name={getReminderIcon(reminder.displayType)}
                size={20}
                color="#B0BEC5"
              />
              <Text style={styles.reminderText}>
                {reminder.name || reminder.type} - {reminder.displayTime}
              </Text>
            </View>
          ))}
        </View>
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  date: {
    fontSize: 14,
    color: '#B0BEC5',
    marginTop: 4,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1E2A3A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#1E2A3A',
    marginHorizontal: 24,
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
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#37474F',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 16,
    color: '#B0BEC5',
    textAlign: 'center',
  },
  macrosContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#37474F',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  macroLabel: {
    fontSize: 12,
    color: '#B0BEC5',
    marginTop: 4,
  },
  cardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0A1628',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  cardButtonText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
  },
  waterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
  },
  waterButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  quickActionButton: {
    alignItems: 'center',
    backgroundColor: '#1E2A3A',
    padding: 16,
    borderRadius: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  quickActionText: {
    color: '#B0BEC5',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  reminderText: {
    color: '#B0BEC5',
    fontSize: 14,
  },
});