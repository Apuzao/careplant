import { Stack } from 'expo-router';

// Minimal root layout with a single stack. Add themes or providers later.
export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
