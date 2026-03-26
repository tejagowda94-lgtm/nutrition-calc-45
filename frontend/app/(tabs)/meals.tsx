import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function MealsScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [meals, setMeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todaySummary, setTodaySummary] = useState({
    total_calories: 0,
    total_protein: 0,
    total_carbs: 0,
    total_fats: 0,
    meal_count: 0,
  });

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async () => {
    try {
      const id = await AsyncStorage.getItem('userId');
      if (id) {
        setUserId(id);
        await fetchMeals(id);
      }
    } catch (error) {
      console.error('Error initializing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeals = async (uid: string) => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Fetch today's summary
      const summaryResponse = await axios.get(
        `${BACKEND_URL}/api/meals/${uid}/summary/${today}`
      );
      setTodaySummary(summaryResponse.data);

      // Fetch recent meals
      const mealsResponse = await axios.get(`${BACKEND_URL}/api/meals/${uid}`);
      setMeals(mealsResponse.data);
    } catch (error) {
      console.error('Error fetching meals:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMeals(userId);
    setRefreshing(false);
  };

  const getMealIcon = (mealType: string) => {
    switch (mealType.toLowerCase()) {
      case 'breakfast':
        return 'sunny';
      case 'lunch':
        return 'restaurant';
      case 'dinner':
        return 'moon';
      case 'snack':
        return 'fast-food';
      default:
        return 'restaurant';
    }
  };

  const getMealColor = (mealType: string) => {
    switch (mealType.toLowerCase()) {
      case 'breakfast':
        return '#FF9800';
      case 'lunch':
        return '#4CAF50';
      case 'dinner':
        return '#9C27B0';
      case 'snack':
        return '#2196F3';
      default:
        return '#4CAF50';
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
        {/* Today's Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Today's Nutrition</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {Math.round(todaySummary.total_calories)}
              </Text>
              <Text style={styles.summaryLabel}>Calories</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {Math.round(todaySummary.total_protein)}
              </Text>
              <Text style={styles.summaryLabel}>Protein (g)</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {Math.round(todaySummary.total_carbs)}
              </Text>
              <Text style={styles.summaryLabel}>Carbs (g)</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {Math.round(todaySummary.total_fats)}
              </Text>
              <Text style={styles.summaryLabel}>Fats (g)</Text>
            </View>
          </View>
        </View>

        {/* Meal History */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Meals</Text>
            <Text style={styles.sectionCount}>{meals.length} meals</Text>
          </View>

          {meals.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={64} color="#37474F" />
              <Text style={styles.emptyText}>No meals logged yet</Text>
              <Text style={styles.emptySubtext}>
                Start tracking your nutrition by logging your first meal
              </Text>
            </View>
          ) : (
            meals.map((meal, index) => (
              <View key={index} style={styles.mealCard}>
                <View style={styles.mealHeader}>
                  <View style={styles.mealTypeContainer}>
                    <Ionicons
                      name={getMealIcon(meal.meal_type)}
                      size={24}
                      color={getMealColor(meal.meal_type)}
                    />
                    <Text style={styles.mealType}>
                      {meal.meal_type.charAt(0).toUpperCase() +
                        meal.meal_type.slice(1)}
                    </Text>
                  </View>
                  <Text style={styles.mealDate}>
                    {format(new Date(meal.created_at), 'MMM d, h:mm a')}
                  </Text>
                </View>

                <View style={styles.mealFoods}>
                  {meal.foods.map((food: any, foodIndex: number) => (
                    <View key={foodIndex} style={styles.foodItem}>
                      <View style={styles.foodDot} />
                      <Text style={styles.foodName}>{food.name}</Text>
                      <Text style={styles.foodCalories}>
                        {Math.round(food.calories)} cal
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.mealTotals}>
                  <View style={styles.totalItem}>
                    <Text style={styles.totalValue}>
                      {Math.round(meal.total_calories)}
                    </Text>
                    <Text style={styles.totalLabel}>cal</Text>
                  </View>
                  <View style={styles.totalItem}>
                    <Text style={styles.totalValue}>
                      {Math.round(meal.total_protein)}
                    </Text>
                    <Text style={styles.totalLabel}>P</Text>
                  </View>
                  <View style={styles.totalItem}>
                    <Text style={styles.totalValue}>
                      {Math.round(meal.total_carbs)}
                    </Text>
                    <Text style={styles.totalLabel}>C</Text>
                  </View>
                  <View style={styles.totalItem}>
                    <Text style={styles.totalValue}>
                      {Math.round(meal.total_fats)}
                    </Text>
                    <Text style={styles.totalLabel}>F</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Meal FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/add-meal')}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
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
  summaryCard: {
    backgroundColor: '#1E2A3A',
    margin: 16,
    borderRadius: 16,
    padding: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  summaryItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#B0BEC5',
    marginTop: 4,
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  sectionCount: {
    fontSize: 14,
    color: '#B0BEC5',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#B0BEC5',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#78909C',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  mealCard: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mealTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mealType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  mealDate: {
    fontSize: 12,
    color: '#78909C',
  },
  mealFoods: {
    marginBottom: 12,
  },
  foodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 8,
  },
  foodDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4CAF50',
  },
  foodName: {
    flex: 1,
    fontSize: 14,
    color: '#B0BEC5',
  },
  foodCalories: {
    fontSize: 14,
    color: '#78909C',
  },
  mealTotals: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#37474F',
  },
  totalItem: {
    alignItems: 'center',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  totalLabel: {
    fontSize: 12,
    color: '#78909C',
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});