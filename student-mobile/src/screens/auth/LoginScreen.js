import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { useMobileWishlist } from '../../context/MobileWishlistContext';
import AdmizanBrandHeader from '../../components/common/AdmizanBrandHeader';
import {
  COUNTRIES,
  getCountryByIso,
  isValidPhoneForCountry,
} from '../../services/countries';

const MIN_PASSWORD_LENGTH = 8;
const DELETED_ACCOUNTS_KEY = 'admizan_recently_deleted_accounts';
const DELETION_LOGIN_BLOCK_MS = 60 * 1000; // 60 seconds

function normalizePhoneKey(mobileNumber = '', mobileCountry = 'IN') {
  const digits = String(mobileNumber || '').replace(/\D/g, '');
  const iso = String(mobileCountry || 'IN').trim().toUpperCase();
  return digits ? `${iso}:${digits}` : '';
}

async function getRemainingDeletionBlockSeconds(mobileNumber, mobileCountry = 'IN') {
  const key = normalizePhoneKey(mobileNumber, mobileCountry);
  if (!key) return 0;

  try {
    const raw = await AsyncStorage.getItem(DELETED_ACCOUNTS_KEY);
    if (!raw) return 0;

    const parsed = JSON.parse(raw);
    const now = Date.now();
    const cleaned = {};
    let changed = false;

    Object.entries(parsed && typeof parsed === 'object' ? parsed : {}).forEach(
      ([entryKey, deletedAt]) => {
        const elapsed = now - Number(deletedAt || 0);
        if (elapsed >= 0 && elapsed < DELETION_LOGIN_BLOCK_MS) {
          cleaned[entryKey] = Number(deletedAt);
        } else {
          changed = true;
        }
      }
    );

    if (changed) {
      await AsyncStorage.setItem(DELETED_ACCOUNTS_KEY, JSON.stringify(cleaned));
    }

    const deletedAt = cleaned[key];
    if (!deletedAt) return 0;

    const remainingMs = DELETION_LOGIN_BLOCK_MS - (now - deletedAt);
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  } catch {
    return 0;
  }
}

export default function LoginScreen({ navigation, route }) {
  const { signInWithMobile } = useMobileAuth();
  const scrollRef = useRef(null);
  const { commitPendingWishlistItem } = useMobileWishlist();

  const [mobileCountry, setMobileCountry] = useState(
    route?.params?.mobileCountry || 'IN'
  );
  const [mobileNumber, setMobileNumber] = useState(
    route?.params?.mobileNumber || ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    route?.params?.resetSuccess
      ? 'Password reset successfully. Please sign in with your new password.'
      : ''
  );

  useEffect(() => {
    if (route?.params?.mobileCountry) {
      setMobileCountry(route.params.mobileCountry);
    }
    if (route?.params?.mobileNumber) {
      setMobileNumber(route.params.mobileNumber);
    }
    if (route?.params?.resetSuccess) {
      setSuccessMsg(
        'Password reset successfully. Please sign in with your new password.'
      );
      setErrorMsg('');
    }
  }, [
    route?.params?.mobileCountry,
    route?.params?.mobileNumber,
    route?.params?.resetSuccess,
  ]);

  const selectedCountry = getCountryByIso(mobileCountry);

  const handlePasswordFocus = (yOffset = 140) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: yOffset, animated: true });
    }, 120);
  };

  const filteredCountries = COUNTRIES.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.dialCode.toLowerCase().includes(q)
    );
  });

  const handleSelectCountry = (item) => {
    setMobileCountry(item.iso);
    setErrorMsg('');
    setPickerVisible(false);
    setSearchQuery('');
    if (mobileNumber.length > item.maxLen) {
      setMobileNumber(mobileNumber.slice(0, item.maxLen));
    }
  };

  const handleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    const cleanMobile = mobileNumber.replace(/\D/g, '');

    if (!isValidPhoneForCountry(cleanMobile, mobileCountry)) {
      setErrorMsg(
        `Please enter a valid ${selectedCountry.name} (${selectedCountry.dialCode}) mobile number.`
      );
      return;
    }

    const blockedSeconds = await getRemainingDeletionBlockSeconds(
      cleanMobile,
      mobileCountry
    );
    if (blockedSeconds > 0) {
      setErrorMsg(
        `This account was just deleted. Please wait about ${blockedSeconds} seconds before signing in again.`
      );
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMsg(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
      return;
    }

    setLoading(true);
    try {
      const result = await signInWithMobile({
        mobileNumber: cleanMobile,
        mobileCountry,
        password,
      });
      await commitPendingWishlistItem?.();

      const loggedInUser =
        result?.user || result?.data?.user || result?.data?.student || {};
      const nextRoute =
        loggedInUser?.role === 'parent'
          ? 'ParentDashboardScreen'
          : 'DashboardOverviewScreen';

      navigation.navigate(nextRoute);
    } catch (err) {
      setErrorMsg(err?.message || 'Sign in failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Logo + ADMIZAN + Sign in */}
          <View style={styles.brandHeader}>
            <AdmizanBrandHeader
              layout="vertical"
              compact={false}
              titleSize={24}
              subtitleSize={10.5}
            />
            <Text style={styles.pageTitle}>Sign in</Text>
          </View>

          {/* Success Banner (after password reset) */}
          {successMsg ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={16} color="#15803D" />
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          ) : null}

          {/* Error Banner */}
          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Mobile Number Field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Mobile Number</Text>
            <View style={styles.mobileRow}>
              <TouchableOpacity
                style={styles.countryCodeBox}
                activeOpacity={0.75}
                onPress={() => setPickerVisible(true)}
              >
                <Text style={styles.countryCodeText}>{selectedCountry.dialCode}</Text>
                <Ionicons name="chevron-down" size={14} color="#334155" />
              </TouchableOpacity>
              <TextInput
                style={styles.mobileInput}
                placeholder={selectedCountry.placeholder}
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                maxLength={selectedCountry.maxLen}
                value={mobileNumber}
                onChangeText={(txt) =>
                  setMobileNumber(
                    txt.replace(/\D/g, '').slice(0, selectedCountry.maxLen)
                  )
                }
              />
            </View>
          </View>

          {/* Password Field + Forgot Password */}
          <View style={styles.fieldGroup}>
            <View style={styles.passwordLabelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() =>
                  navigation.navigate('ForgotPassword', {
                    mobileNumber: mobileNumber.replace(/\D/g, ''),
                    mobileCountry,
                  })
                }
              >
                <Text style={styles.forgotLink}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.passwordBox}>
              <Ionicons name="lock-closed-outline" size={18} color="#090909" />
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                maxLength={128}
                value={password}
                onChangeText={(txt) => {
                  setPassword(txt);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => handlePasswordFocus(140)}
                onSubmitEditing={handleSignIn}
                returnKeyType="go"
              />
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.toggleText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>
            {password.length > 0 && password.length < MIN_PASSWORD_LENGTH ? (
              <Text style={styles.helperErrorText}>
                Minimum {MIN_PASSWORD_LENGTH} characters required ({password.length}/{MIN_PASSWORD_LENGTH})
              </Text>
            ) : null}
          </View>

          {/* Primary Sign In CTA */}
          <TouchableOpacity
            style={[styles.signInBtn, loading && styles.signInBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.signInBtnText}>Sign In</Text>
            )}
          </TouchableOpacity>

          {/* Footer Register Link */}
          <View style={styles.footerRow}>
            <Text style={styles.footerMuted}>New student? </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.footerLink}>Register here</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Country Name + Dial Code Picker Modal */}
      <Modal
        visible={pickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country</Text>
              <TouchableOpacity
                onPress={() => {
                  setPickerVisible(false);
                  setSearchQuery('');
                }}
              >
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Search country name or +code..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => `${item.iso}-${item.name}`}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isSelected = item.iso === mobileCountry;
                return (
                  <TouchableOpacity
                    style={[
                      styles.countryRow,
                      isSelected && styles.countryRowSelected,
                    ]}
                    onPress={() => handleSelectCountry(item)}
                  >
                    <Text style={styles.countryName}>{item.name}</Text>
                    <Text style={styles.countryDial}>{item.dialCode}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 140,
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  pageTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  successText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#15803D',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#DC2626',
  },
  helperErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 6,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  mobileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    minHeight: 50,
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    height: 50,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  countryCodeText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  mobileInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: '#0F172A',
    borderWidth: 0,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    minHeight: 50,
  },
  passwordInput: {
    flex: 1,
    height: 50,
    fontSize: 14.5,
    color: '#0F172A',
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  signInBtn: {
    backgroundColor: '#1D4ED8',
    borderRadius: 14,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  signInBtnDisabled: {
    opacity: 0.7,
  },
  signInBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  footerMuted: {
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '500',
  },
  footerLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '72%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 10,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  countryRowSelected: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  countryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  countryDial: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D4ED8',
  },
});