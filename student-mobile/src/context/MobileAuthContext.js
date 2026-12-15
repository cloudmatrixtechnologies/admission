import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuthToken, removeAuthToken } from '../services/mobileApiClient';
import {
  loginStudentAccount,
  registerStudentAccount,
  logoutStudentAccount,
} from '../services/authService';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const STUDENT_DATA_STORAGE_KEYS = [
  'admizan_mobile_education_history',
  'admizan_mobile_academic_results',
  'admizan_mobile_documents',
];
const ALL_STORAGE_KEYS = [USER_STORAGE_KEY, ...STUDENT_DATA_STORAGE_KEYS];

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

    // Clear any previous student's cached section data before saving the new session
    await AsyncStorage.multiRemove(STUDENT_DATA_STORAGE_KEYS);

    const serverUser =
      result?.user || result?.data?.user || result?.data?.student || {};
    const cleanPassword = String(password || '').trim();

    const profile = {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: mobileCountry || 'IN',
      ...serverUser,
      ...(cleanPassword
        ? {
            password: cleanPassword,
            studentIdPassword: cleanPassword,
          }
        : {}),
    };

    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return result;
  };

  const completeRegistration = async (formData) => {
    const result = await registerStudentAccount(formData);

    // Ensure a newly registered student starts with clean local storage
    await AsyncStorage.multiRemove(STUDENT_DATA_STORAGE_KEYS);

    const serverUser =
      result?.user || result?.data?.user || result?.data?.student || {};
    const cleanPassword = String(
      formData?.password ||
        serverUser?.password ||
        serverUser?.studentIdPassword ||
        ''
    ).trim();

    const profile = {
      ...formData,
      ...serverUser,
      fullName: serverUser?.fullName || formData.fullName,
      email: serverUser?.email || formData.email,
      dateOfBirth:
        serverUser?.dateOfBirth || serverUser?.dob || formData.dateOfBirth,
      parentRelationship:
        serverUser?.parentRelationship || formData.parentRelationship,
      gender: serverUser?.gender || formData.gender,
      community:
        serverUser?.community ||
        serverUser?.casteCommunity ||
        formData.community,
      bloodGroup: serverUser?.bloodGroup || formData.bloodGroup,
      motherTongue: serverUser?.motherTongue || formData.motherTongue,
      religion: serverUser?.religion || formData.religion,
      caste: serverUser?.caste || formData.caste,
      currentAddress: serverUser?.currentAddress || formData.currentAddress,
      permanentAddress:
        serverUser?.permanentAddress || formData.permanentAddress,
      ...(cleanPassword
        ? {
            password: cleanPassword,
            studentIdPassword: cleanPassword,
          }
        : {}),
    };

    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return result;
  };

  const signOut = async () => {
    try {
      await logoutStudentAccount();
    } catch {
      // Proceed with local cleanup even if network logout fails
    }
    await removeAuthToken();
    await AsyncStorage.multiRemove(ALL_STORAGE_KEYS);
    setUser(null);
  };

  return (
    <MobileAuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: Boolean(user),
        isLoading,
        signIn,
        signInWithMobile: signIn,
        completeRegistration,
        signOut,
        logout: signOut,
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