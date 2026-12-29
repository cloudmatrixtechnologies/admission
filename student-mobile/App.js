import React from 'react';
import {
  View,
  ActivityIndicator,
  Modal,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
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
import {
  MobileAuthProvider,
  useMobileAuth,
} from './src/context/MobileAuthContext';
import { MobileWishlistProvider } from './src/context/MobileWishlistContext';
import AppNavigator from './src/navigation/AppNavigator';



function ActivityTracker({ children }) {
  const { recordMeaningfulActivity, showSessionWarning } = useMobileAuth();

  const touch = () => {
    if (!showSessionWarning) {
      recordMeaningfulActivity();
    }
    return false; // never block child buttons, scrolls, or inputs
  };

  return (
    <View
      style={{ flex: 1 }}
      onStartShouldSetResponderCapture={touch}
      onMoveShouldSetResponderCapture={touch}
    >
      {children}
    </View>
  );
}

function SessionWarningOverlay() {
  const {
    showSessionWarning,
    isContinuingSession,
    handleContinueSession,
    signOut,
  } = useMobileAuth();

  if (!showSessionWarning) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={sessionStyles.overlay}>
        <View style={sessionStyles.card}>
          <Text style={sessionStyles.title}>Session expiring soon</Text>
          <Text style={sessionStyles.body}>
            Your session is about to expire due to inactivity. Would you like to
            continue?
          </Text>
          <View style={sessionStyles.actions}>
            <TouchableOpacity
              style={sessionStyles.logoutBtn}
              onPress={signOut}
              disabled={isContinuingSession}
            >
              <Text style={sessionStyles.logoutText}>Log out</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={sessionStyles.continueBtn}
              onPress={handleContinueSession}
              disabled={isContinuingSession}
            >
              <Text style={sessionStyles.continueText}>
                {isContinuingSession ? 'Continuing...' : 'Continue session'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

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
        <ActivityTracker>
          <MobileWishlistProvider>
            <AppNavigator />
            <SessionWarningOverlay />
          </MobileWishlistProvider>
        </ActivityTracker>
      </MobileAuthProvider>
    </SafeAreaProvider>
  );
}

const sessionStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 19, 56, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 22,
  },
  title: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 18,
    color: '#0F172A',
    marginBottom: 8,
  },
  body: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  logoutBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  logoutText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#334155',
  },
  continueBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#1D4ED8',
  },
  continueText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});