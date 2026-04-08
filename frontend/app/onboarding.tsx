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
import { useRouter } from 'expo-router';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'male',
    weight: '',
    height: '',
    activity_level: 'moderately_active',
    goal: 'maintain',
  });
  const [loading, setLoading] = useState(false);

  const updateField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async () => {
    // Validate
    if (!formData.name || !formData.age || !formData.weight || !formData.height) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/users`, {
        name: formData.name,
        age: parseInt(formData.age),
        gender: formData.gender,
        weight: parseFloat(formData.weight),
        height: parseFloat(formData.height),
        activity_level: formData.activity_level,
        goal: formData.goal,
      });

      await AsyncStorage.setItem('userId', response.data.user_id);
      await AsyncStorage.setItem('userName', formData.name);

      router.replace('/family-setup');
    } catch (error) {
      console.error('Error creating profile:', error);
      Alert.alert('Error', 'Failed to create profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Let's get to know you</Text>
      <Text style={styles.stepSubtitle}>Basic Information</Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          placeholderTextColor="#666"
          value={formData.name}
          onChangeText={(value) => updateField('name', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Age</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your age"
          placeholderTextColor="#666"
          keyboardType="numeric"
          value={formData.age}
          onChangeText={(value) => updateField('age', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Gender</Text>
        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={[
              styles.optionButton,
              formData.gender === 'male' && styles.optionButtonActive,
            ]}
            onPress={() => updateField('gender', 'male')}
          >
            <Ionicons
              name="male"
              size={24}
              color={formData.gender === 'male' ? '#fff' : '#666'}
            />
            <Text
              style={[
                styles.optionText,
                formData.gender === 'male' && styles.optionTextActive,
              ]}
            >
              Male
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.optionButton,
              formData.gender === 'female' && styles.optionButtonActive,
            ]}
            onPress={() => updateField('gender', 'female')}
          >
            <Ionicons
              name="female"
              size={24}
              color={formData.gender === 'female' ? '#fff' : '#666'}
            />
            <Text
              style={[
                styles.optionText,
                formData.gender === 'female' && styles.optionTextActive,
              ]}
            >
              Female
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={() => setStep(2)}>
        <Text style={styles.nextButtonText}>Continue</Text>
        <Ionicons name="arrow-forward" size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Physical Details</Text>
      <Text style={styles.stepSubtitle}>Help us personalize your goals</Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Weight (kg)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your weight"
          placeholderTextColor="#666"
          keyboardType="decimal-pad"
          value={formData.weight}
          onChangeText={(value) => updateField('weight', value)}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Height (cm)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your height"
          placeholderTextColor="#666"
          keyboardType="decimal-pad"
          value={formData.height}
          onChangeText={(value) => updateField('height', value)}
        />
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setStep(1)}
        >
          <Ionicons name="arrow-back" size={20} color="#4CAF50" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.nextButton} onPress={() => setStep(3)}>
          <Text style={styles.nextButtonText}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Activity & Goals</Text>
      <Text style={styles.stepSubtitle}>Almost there!</Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Activity Level</Text>
        <View style={styles.optionsColumn}>
          {[
            { value: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
            { value: 'lightly_active', label: 'Lightly Active', desc: 'Exercise 1-3 days/week' },
            { value: 'moderately_active', label: 'Moderately Active', desc: 'Exercise 3-5 days/week' },
            { value: 'very_active', label: 'Very Active', desc: 'Exercise 6-7 days/week' },
            { value: 'extra_active', label: 'Extra Active', desc: 'Very intense exercise daily' },
          ].map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.fullWidthOption,
                formData.activity_level === option.value && styles.optionButtonActive,
              ]}
              onPress={() => updateField('activity_level', option.value)}
            >
              <Text
                style={[
                  styles.optionText,
                  formData.activity_level === option.value && styles.optionTextActive,
                ]}
              >
                {option.label}
              </Text>
              <Text style={styles.optionDesc}>{option.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Goal</Text>
        <View style={styles.optionsColumn}>
          {[
            { value: 'lose_weight', label: 'Lose Weight', icon: 'trending-down' },
            { value: 'maintain', label: 'Maintain Weight', icon: 'remove' },
            { value: 'gain_weight', label: 'Gain Weight', icon: 'trending-up' },
          ].map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.fullWidthOption,
                formData.goal === option.value && styles.optionButtonActive,
              ]}
              onPress={() => updateField('goal', option.value)}
            >
              <Ionicons
                name={option.icon as any}
                size={20}
                color={formData.goal === option.value ? '#fff' : '#666'}
              />
              <Text
                style={[
                  styles.optionText,
                  formData.goal === option.value && styles.optionTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setStep(2)}
        >
          <Ionicons name="arrow-back" size={20} color="#4CAF50" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.nextButton, loading && styles.nextButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.nextButtonText}>
            {loading ? 'Creating...' : 'Complete'}
          </Text>
          <Ionicons name="checkmark" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );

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
          <View style={styles.progressContainer}>
            {[1, 2, 3].map((s) => (
              <View
                key={s}
                style={[
                  styles.progressDot,
                  s <= step && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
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
  },
  header: {
    marginBottom: 32,
    marginTop: 48,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#37474F',
  },
  progressDotActive: {
    backgroundColor: '#4CAF50',
    width: 24,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#B0BEC5',
    marginBottom: 32,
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
  optionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionsColumn: {
    gap: 12,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#37474F',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  fullWidthOption: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#37474F',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionButtonActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  optionText: {
    fontSize: 16,
    color: '#B0BEC5',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  optionDesc: {
    fontSize: 12,
    color: '#78909C',
    marginLeft: 'auto',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  nextButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButtonDisabled: {
    opacity: 0.6,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  backButton: {
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
});