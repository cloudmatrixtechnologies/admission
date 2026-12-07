import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import {
  useFonts,
  Prompt_400Regular,
  Prompt_500Medium,
  Prompt_600SemiBold,
  Prompt_700Bold,
  Prompt_700Bold_Italic,
  Prompt_800ExtraBold,
} from '@expo-google-fonts/prompt';
import { MobileAuthProvider } from './src/context/MobileAuthContext';
import { MobileWishlistProvider } from './src/context/MobileWishlistContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  const [fontsLoaded] = useFonts({
    Prompt_400Regular,
    Prompt_500Medium,
    Prompt_600SemiBold,
    Prompt_700Bold,
    Prompt_700Bold_Italic,
    Prompt_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFFFFF',
        }}
      >
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <SafeAreaProvider
      initialWindowMetrics={initialWindowMetrics}
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
    >
      <MobileAuthProvider>
        <MobileWishlistProvider>
          <AppNavigator />
        </MobileWishlistProvider>
      </MobileAuthProvider>
    </SafeAreaProvider>
  );
}