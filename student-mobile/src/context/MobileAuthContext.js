import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  loginStudentAccount,
  registerStudentAccount,
  logoutStudentAccount,
} from '../services/authService';
import { getAuthToken } from '../services/mobileApiClient';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const MobileAuthContext = createContext(null);

export function MobileAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const [token, savedUser] = await Promise.all([
          getAuthToken(),
          AsyncStorage.getItem(USER_STORAGE_KEY),
        ]);
        if (token && savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

const signIn = async ({ mobileNumber, mobileCountry = 'IN', password }) => {
  const result = await loginStudentAccount({
    mobileNumber,
    mobileCountry,
    password,
  });
  const profile = result?.user || result?.data?.user || {
    fullName: 'Student',
    mobileNumber,
    mobileCountry,
  };
  await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
  setUser(profile);
  return result;
};

  const completeRegistration = async (formData) => {
    const result = await registerStudentAccount(formData);
   const profile = {
  ...formData,
  ...(result?.user || result?.data?.user || {}),
  fullName:
    (result?.user || result?.data?.user)?.fullName || formData.fullName,
  email: (result?.user || result?.data?.user)?.email || formData.email,
  dateOfBirth:
    (result?.user || result?.data?.user)?.dateOfBirth ||
    (result?.user || result?.data?.user)?.dob ||
    formData.dateOfBirth,
  parentRelationship:
    (result?.user || result?.data?.user)?.parentRelationship ||
    formData.parentRelationship,
  gender: (result?.user || result?.data?.user)?.gender || formData.gender,
  community:
    (result?.user || result?.data?.user)?.community ||
    (result?.user || result?.data?.user)?.casteCommunity ||
    formData.community,
  bloodGroup:
    (result?.user || result?.data?.user)?.bloodGroup || formData.bloodGroup,
  motherTongue:
    (result?.user || result?.data?.user)?.motherTongue || formData.motherTongue,
  religion:
    (result?.user || result?.data?.user)?.religion || formData.religion,
  caste: (result?.user || result?.data?.user)?.caste || formData.caste,
  currentAddress:
    (result?.user || result?.data?.user)?.currentAddress ||
    formData.currentAddress,
  permanentAddress:
    (result?.user || result?.data?.user)?.permanentAddress ||
    formData.permanentAddress,
};
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return result;
  };

  const signOut = async () => {
    await logoutStudentAccount();
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  return (
    <MobileAuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        signIn,
        signInWithMobile: signIn,
        completeRegistration,
        signOut,
      }}
    >
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth() {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error('useMobileAuth must be used inside MobileAuthProvider');
  }
  return ctx;
}