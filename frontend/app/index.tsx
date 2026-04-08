import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const authToken = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId');
      
      if (authToken && userId) {
        // User is logged in, check if profile is complete
        const userName = await AsyncStorage.getItem('userName');
        if (userName) {
          // Profile complete, go to main app
          router.replace('/(tabs)');
        } else {
          // Need to complete onboarding
          router.replace('/onboarding');
        }
      } else {
        // Not logged in, show welcome screen briefly then go to login
        setTimeout(() => {
          router.replace('/login');
        }, 2000);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      router.replace('/login');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="fitness" size={80} color="#4CAF50" />
          </View>
          
          <Text style={styles.title}>Health Tracker</Text>
          <Text style={styles.subtitle}>Your Personal Wellness Companion</Text>
          
          <View style={styles.featuresContainer}>
            <View style={styles.feature}>
              <Ionicons name="nutrition" size={32} color="#4CAF50" />
              <Text style={styles.featureText}>Track Calories</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="water" size={32} color="#2196F3" />
              <Text style={styles.featureText}>Water Reminders</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="medical" size={32} color="#F44336" />
              <Text style={styles.featureText}>Medicine Alerts</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="people" size={32} color="#FF9800" />
              <Text style={styles.featureText}>Family Tracking</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1628',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#B0BEC5',
    marginBottom: 48,
    textAlign: 'center',
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 48,
    gap: 24,
  },
  feature: {
    alignItems: 'center',
    width: 100,
  },
  featureText: {
    color: '#B0BEC5',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
});