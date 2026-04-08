import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function LoginScreen() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendOTP = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/send-otp`, {
        phone_number: phoneNumber,
      });

      Alert.alert('OTP Sent!', response.data.message);
      setOtpSent(true);
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/verify-otp`, {
        phone_number: phoneNumber,
        otp: otp,
      });

      // Save auth data
      await AsyncStorage.setItem('userId', response.data.user_id);
      await AsyncStorage.setItem('authToken', response.data.token);

      // Navigate based on new user or existing user
      if (response.data.is_new_user) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      console.error('Error verifying OTP:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    // For demo purposes, we'll simulate Google login
    // In production, use expo-auth-session or similar
    Alert.alert(
      'Google Login',
      'Google OAuth integration will be set up in production. For now, use phone login.',
      [{ text: 'OK' }]
    );
    
    // Demo: Auto-login with Google (remove in production)
    // Uncomment below to test Google login flow
    /*
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/google`, {
        google_token: 'demo-token',
        email: 'demo@example.com',
        name: 'Demo User',
      });

      await AsyncStorage.setItem('userId', response.data.user_id);
      await AsyncStorage.setItem('authToken', response.data.token);

      if (response.data.is_new_user) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.error('Error with Google login:', error);
    }
    */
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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name=\"fitness\" size={64} color=\"#4CAF50\" />
          </View>
          <Text style={styles.title}>Welcome Back!</Text>
          <Text style={styles.subtitle}>
            Login to track your health and stay connected with your family
          </Text>
        </View>

        {/* Phone Login Section */}
        <View style={styles.loginSection}>
          <Text style={styles.sectionTitle}>Login with Phone Number</Text>

          <View style={styles.inputContainer}>
            <Ionicons name=\"call\" size={20} color=\"#4CAF50\" />
            <TextInput
              style={styles.input}
              placeholder=\"Enter phone number\"
              placeholderTextColor=\"#666\"
              keyboardType=\"phone-pad\"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              editable={!otpSent}
            />
          </View>

          {otpSent && (
            <View style={styles.inputContainer}>
              <Ionicons name=\"lock-closed\" size={20} color=\"#4CAF50\" />
              <TextInput
                style={styles.input}
                placeholder=\"Enter 6-digit OTP\"
                placeholderTextColor=\"#666\"
                keyboardType=\"numeric\"
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
              />
            </View>
          )}

          {!otpSent ? (
            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.buttonDisabled]}
              onPress={sendOTP}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Sending...' : 'Send OTP'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View>
              <TouchableOpacity
                style={[styles.primaryButton, loading && styles.buttonDisabled]}
                onPress={verifyOTP}
                disabled={loading}
              >
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Verifying...' : 'Verify & Login'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resendButton}
                onPress={() => {
                  setOtpSent(false);
                  setOtp('');
                }}
              >
                <Text style={styles.resendButtonText}>Change Number</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google Login */}
        <TouchableOpacity style={styles.googleButton} onPress={loginWithGoogle}>
          <Ionicons name=\"logo-google\" size={24} color=\"#fff\" />
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Info */}
        <View style={styles.infoCard}>
          <Ionicons name=\"information-circle\" size={20} color=\"#2196F3\" />
          <Text style={styles.infoText}>
            New here? No worries! Just enter your phone number and we'll create an
            account for you.
          </Text>
        </View>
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
    marginBottom: 40,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#B0BEC5',
    textAlign: 'center',
    lineHeight: 24,
  },
  loginSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2A3A',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#37474F',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  resendButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  resendButtonText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#37474F',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#78909C',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DB4437',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginBottom: 24,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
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
});
