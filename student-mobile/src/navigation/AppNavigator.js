import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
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

const RootStack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="MainTabs" component={StudentTabNavigator} />
        <RootStack.Screen name="CollegeDetail" component={CollegeDetailScreen} />
        <RootStack.Screen name="Wishlist" component={WishlistScreen} />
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