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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AdmizanBrandHeader from '../../components/common/AdmizanBrandHeader';
import {
  COUNTRIES,
  getCountryByIso,
  isValidPhoneForCountry,
} from '../../services/countries';
import {
  requestOtpCode,
  verifyOtpCode,
  resetStudentPassword,
} from '../../services/authService';

const RESEND_COOLDOWN_SEC = 60;

function getPasswordPolicyError(password) {
  if (!password || password.length < 8) {
    return 'New password must contain at least 8 characters.';
  }
  if (password.length > 128) {
    return 'New password is too long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'New password must contain an uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'New password must contain a lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'New password must contain a number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'New password must contain a special character.';
  }
  return '';
}

export default function ForgotPasswordScreen({ navigation, route }) {
  const initialMobile = route?.params?.mobileNumber || '';
  const initialCountry = route?.params?.mobileCountry || 'IN';

  const scrollRef = useRef(null);

  const [mobileCountry, setMobileCountry] = useState(initialCountry);
  const [mobileNumber, setMobileNumber] = useState(initialMobile);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [pickerVisible, setPickerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const selectedCountry = getCountryByIso(mobileCountry);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handlePasswordFocus = (yOffset = 180) => {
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

  const handleSendOtp = async () => {
    setErrorMsg('');
    setInfoMsg('');

    const cleanMobile = mobileNumber.replace(/\D/g, '');
    if (!isValidPhoneForCountry(cleanMobile, mobileCountry)) {
      setErrorMsg(
        `Please enter a valid ${selectedCountry.name} (${selectedCountry.dialCode}) mobile number.`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await requestOtpCode(cleanMobile, mobileCountry, 'passwordReset');
      setOtpSent(true);
      setVerificationToken('');
      setResendCooldown(RESEND_COOLDOWN_SEC);
      setInfoMsg(
        res?.message ||
          `If eligible, a verification code was sent to ${selectedCountry.dialCode} ${cleanMobile}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg('');
    setInfoMsg('');

    const cleanMobile = mobileNumber.replace(/\D/g, '');
    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg('Please type the 6-digit OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtpCode(
        cleanMobile,
        otp,
        mobileCountry,
        'passwordReset'
      );
      setVerificationToken(res.verificationToken);
      setInfoMsg('Identity verified. Enter your new password below.');
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNewPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');

    const cleanMobile = mobileNumber.replace(/\D/g, '');
    if (!isValidPhoneForCountry(cleanMobile, mobileCountry)) {
      setErrorMsg(
        `Please enter a valid ${selectedCountry.name} (${selectedCountry.dialCode}) mobile number.`
      );
      return;
    }
    if (!verificationToken) {
      setErrorMsg('Please verify the 6-digit OTP first.');
      return;
    }
    const passwordError = getPasswordPolicyError(newPassword);
    if (passwordError) {
      setErrorMsg(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      await resetStudentPassword({
        mobileNumber: cleanMobile,
        mobileCountry,
        verificationToken,
        newPassword,
        confirmPassword,
      });
      navigation.navigate('Login', {
        mobileNumber: cleanMobile,
        mobileCountry,
        resetSuccess: true,
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid OTP or password reset failed.');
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
          <View style={styles.brandHeader}>
            <AdmizanBrandHeader
              layout="vertical"
              compact={false}
              titleSize={24}
              subtitleSize={10.5}
            />
            <Text style={styles.pageTitle}>Reset Password</Text>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {infoMsg ? (
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={16} color="#1D4ED8" />
              <Text style={styles.infoText}>{infoMsg}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Mobile Number</Text>
            <View style={styles.mobileRow}>
              <TouchableOpacity
                style={styles.countryCodeBox}
                activeOpacity={0.75}
                disabled={otpSent}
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
                editable={!otpSent}
                value={mobileNumber}
                onChangeText={(txt) =>
                  setMobileNumber(
                    txt.replace(/\D/g, '').slice(0, selectedCountry.maxLen)
                  )
                }
              />
            </View>
          </View>

          {!otpSent ? (
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              activeOpacity={0.85}
              onPress={handleSendOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Send OTP</Text>
              )}
            </TouchableOpacity>
          ) : !verificationToken ? (
            <>
              <View style={styles.fieldGroup}>
                <View style={styles.rowBetween}>
                  <Text style={styles.label}>Enter 6-Digit OTP</Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleSendOtp}
                    disabled={loading || resendCooldown > 0}
                  >
                    <Text
                      style={[
                        styles.linkText,
                        resendCooldown > 0 && styles.disabledLinkText,
                      ]}
                    >
                      {resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Type the 6-digit OTP"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otp}
                    onChangeText={(txt) => setOtp(txt.replace(/\D/g, ''))}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled]}
                activeOpacity={0.85}
                onPress={handleVerifyOtp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Verify OTP</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>New Password</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="lock-closed-outline" size={18} color="#090909" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="8–128 chars, A-Z, a-z, 0-9, symbol"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showNewPassword}
                    autoCapitalize="none"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    onFocus={() => handlePasswordFocus(180)}
                  />
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setShowNewPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.toggleText}>
                      {showNewPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Confirm New Password</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="lock-closed-outline" size={18} color="#090909" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Re-enter new password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    onFocus={() => handlePasswordFocus(240)}
                    onSubmitEditing={handleSaveNewPassword}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.toggleText}>
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled]}
                activeOpacity={0.85}
                onPress={handleSaveNewPassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Save New Password</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.backBtnText}>Back to Sign In</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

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
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 140,
    justifyContent: 'center',
  },
  brandHeader: { alignItems: 'center', marginBottom: 24 },
  pageTitle: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 30,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 10,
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
  errorText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#DC2626' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  infoText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#1E40AF' },
  fieldGroup: { marginBottom: 18 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: { fontSize: 13.5, fontWeight: '700', color: '#1E293B', marginBottom: 8 },
  linkText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
  disabledLinkText: { color: '#94A3B8' },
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
  countryCodeText: { fontSize: 14.5, fontWeight: '700', color: '#0F172A' },
  mobileInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: '#0F172A',
    borderWidth: 0,
  },
  inputBox: {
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
  textInput: { flex: 1, height: 50, fontSize: 14.5, color: '#0F172A' },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
  primaryBtn: {
    backgroundColor: '#1D4ED8',
    borderRadius: 14,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  btnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' },
  backBtn: { alignItems: 'center', marginTop: 18 },
  backBtnText: { fontSize: 13.5, fontWeight: '700', color: '#475569' },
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
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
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
  countryRowSelected: { backgroundColor: '#EFF6FF', borderRadius: 8 },
  countryName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  countryDial: { fontSize: 14, fontWeight: '700', color: '#1D4ED8' },
});