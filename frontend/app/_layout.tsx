import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="family-setup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-meal" />
        <Stack.Screen name="add-reminder" />
        <Stack.Screen name="add-medicine" />
        <Stack.Screen name="family-dashboard" />
        <Stack.Screen name="add-family-member" />
      </Stack>
    </>
  );
}
