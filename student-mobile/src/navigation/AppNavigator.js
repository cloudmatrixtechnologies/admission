import React, { useEffect, useRef } from 'react';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMobileAuth } from '../context/MobileAuthContext';
import StudentTabNavigator from './StudentTabNavigator';
import CollegeDetailScreen from '../screens/discovery/CollegeDetailScreen';
import WishlistScreen from '../screens/dashboard/WishlistScreen';
import DashboardOverviewScreen from '../screens/dashboard/DashboardOverviewScreen';
import EducationHistoryScreen from '../screens/dashboard/EducationHistoryScreen';
import AcademicMarksScreen from '../screens/dashboard/AcademicMarksScreen';
import DocumentsScreen from '../screens/dashboard/DocumentsScreen';
import MyApplicationsScreen from '../screens/dashboard/MyApplicationsScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ParentDashboardScreen from '../screens/dashboard/ParentDashboardScreen';

const RootStack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

function SessionRedirectBridge() {
  const { isAuthenticated, sessionExpiredMessage } = useMobileAuth();
  const wasAuthenticatedRef = useRef(isAuthenticated);

  useEffect(() => {
    const expiredOrLoggedOut =
      Boolean(sessionExpiredMessage) ||
      (wasAuthenticatedRef.current && !isAuthenticated);

    if (expiredOrLoggedOut && navigationRef.isReady()) {
      navigationRef.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    }

    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated, sessionExpiredMessage]);

  return null;
}

export default function AppNavigator() {
  const { recordMeaningfulActivity, showSessionWarning } = useMobileAuth();

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={() => {
        if (!showSessionWarning) {
          recordMeaningfulActivity();
        }
      }}
    >
      <SessionRedirectBridge />
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="MainTabs" component={StudentTabNavigator} />
        <RootStack.Screen name="CollegeDetail" component={CollegeDetailScreen} />
        <RootStack.Screen name="Wishlist" component={WishlistScreen} />
        <RootStack.Screen
          name="ParentDashboardScreen"
          component={ParentDashboardScreen}
        />
        <RootStack.Screen
          name="DashboardOverviewScreen"
          component={DashboardOverviewScreen}
        />
        <RootStack.Screen
          name="EducationHistoryScreen"
          component={EducationHistoryScreen}
        />
        <RootStack.Screen
          name="AcademicMarksScreen"
          component={AcademicMarksScreen}
        />
        <RootStack.Screen name="DocumentsScreen" component={DocumentsScreen} />
        <RootStack.Screen name="MyApplications" component={MyApplicationsScreen} />
        <RootStack.Screen name="Login" component={LoginScreen} />
        <RootStack.Screen name="Register" component={RegisterScreen} />
        <RootStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}