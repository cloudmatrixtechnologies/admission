import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';
import { useMobileAuth } from '../../context/MobileAuthContext';

// Update if your Express app mounts accountDeletionRoutes under a different path
const ACCOUNT_DELETION_BASE = '/accountDeletion';
const RESEND_COOLDOWN_SEC = 60;
const DELETED_ACCOUNTS_KEY = 'admizan_recently_deleted_accounts';
const DELETION_LOGIN_BLOCK_MS = 60 * 1000; // 60 seconds

function normalizePhoneKey(mobileNumber = '', mobileCountry = 'IN') {
  const digits = String(mobileNumber || '').replace(/\D/g, '');
  const iso = String(mobileCountry || 'IN').trim().toUpperCase();
  return digits ? `${iso}:${digits}` : '';
}

async function recordRecentlyDeletedMobile(mobileNumber, mobileCountry = 'IN') {
  const key = normalizePhoneKey(mobileNumber, mobileCountry);
  if (!key) return;

  try {
    const raw = await AsyncStorage.getItem(DELETED_ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const cleaned = {};

    Object.entries(parsed && typeof parsed === 'object' ? parsed : {}).forEach(
      ([entryKey, deletedAt]) => {
        if (now - Number(deletedAt || 0) < DELETION_LOGIN_BLOCK_MS) {
          cleaned[entryKey] = Number(deletedAt);
        }
      }
    );

    cleaned[key] = now;
    await AsyncStorage.setItem(DELETED_ACCOUNTS_KEY, JSON.stringify(cleaned));
  } catch {
    // Do not block deletion flow if local storage write fails
  }
}

export default function AccountDeletionModal({
  visible,
  role = 'student',
  onClose,
  onConfirmed,
}) {
  const insets = useSafeAreaInsets();
  const { user } = useMobileAuth();
  const isParent = role === 'parent';

  const [step, setStep] = useState(1); // 1 = Create Request, 2 = OTP + Password Confirm
  const [requestId, setRequestId] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (!visible) {
      setStep(1);
      setRequestId('');
      setOtpSent(false);
      setOtp('');
      setCurrentPassword('');
      setShowPassword(false);
      setResendCooldown(0);
      setErrorMsg('');
      setInfoMsg('');
    }
  }, [visible]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleStartRequest = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (USE_MOCK_AUTH) {
        setRequestId(`mock_${Date.now()}`);
      } else {
        const res = await apiRequest(`${ACCOUNT_DELETION_BASE}/request`, {
          method: 'POST',
          body: {},
        });
        setRequestId(String(res?.request?.requestId || ''));
      }
      setStep(2);
      setInfoMsg(
        'Deletion request created. Request an OTP and enter your password to confirm.'
      );
    } catch (err) {
      setErrorMsg(
        err?.message || 'Unable to start account deletion. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(`${ACCOUNT_DELETION_BASE}/otp/request`, {
          method: 'POST',
          body: {},
        });
      }
      setOtpSent(true);
      setResendCooldown(RESEND_COOLDOWN_SEC);
      setInfoMsg('If eligible, a 6-digit OTP has been sent to your registered mobile.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    setErrorMsg('');
    setInfoMsg('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    if (!currentPassword) {
      setErrorMsg('Current password is required.');
      return;
    }

    setLoading(true);
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(`${ACCOUNT_DELETION_BASE}/confirm`, {
          method: 'POST',
          body: {
            currentPassword,
            otp: otp.trim(),
          },
        });
      }

      // Block sign-in for the deleted mobile number during the 60s cleanup window
      await recordRecentlyDeletedMobile(
        user?.mobileNumber || user?.phone || '',
        user?.mobileCountry || 'IN'
      );

      if (isParent && Array.isArray(user?.students)) {
        for (const student of user.students) {
          if (student?.mobileNumber) {
            await recordRecentlyDeletedMobile(
              student.mobileNumber,
              student.mobileCountry || user?.mobileCountry || 'IN'
            );
          }
        }
      }

      onClose?.();
      Alert.alert(
        'Account Deletion Confirmed',
        isParent
          ? 'Your parent account and linked student accounts have been disabled and scheduled for deletion.'
          : 'Your student account has been disabled and scheduled for deletion.',
        [{ text: 'OK', onPress: () => onConfirmed?.() }]
      );
    } catch (err) {
      setErrorMsg(
        err?.message || 'Account deletion confirmation failed. Check your password and OTP.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!requestId) {
      onClose?.();
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(`${ACCOUNT_DELETION_BASE}/cancel`, {
          method: 'POST',
          body: { requestId },
        });
      }
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to cancel deletion request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={Boolean(visible)}
      animationType="slide"
      transparent
      onRequestClose={step === 2 ? handleCancelRequest : onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={[
            styles.card,
            { paddingBottom: Math.max(insets.bottom, 20) + 12 },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>
              {isParent ? 'Delete Parent Account' : 'Delete Student Account'}
            </Text>
            <TouchableOpacity
              onPress={step === 2 ? handleCancelRequest : onClose}
              disabled={loading}
            >
              <Ionicons name="close" size={22} color="#0F172A" />
            </TouchableOpacity>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.warningBox}>
              <Ionicons name="warning-outline" size={18} color="#991B1B" />
              <Text style={styles.warningText}>
                {isParent
                  ? 'Confirming deletion will disable this parent account and all linked student accounts, revoke active sessions, and schedule permanent data cleanup.'
                  : 'Confirming deletion will disable your student account, revoke active sessions, and schedule permanent removal of your profile, photos, and documents.'}
              </Text>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>{infoMsg}</Text>
              </View>
            ) : null}

            {step === 1 ? (
              <>
                <Text style={styles.bodyText}>
                  Your account stays active until you complete OTP and password confirmation in the next step.
                </Text>
                <TouchableOpacity
                  style={[styles.dangerBtn, loading && styles.disabled]}
                  onPress={handleStartRequest}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.dangerBtnText}>Start Deletion Request</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  disabled={loading}
                >
                  <Text style={styles.cancelBtnText}>Keep My Account</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.otpBtn,
                    (loading || resendCooldown > 0) && styles.disabled,
                  ]}
                  onPress={handleSendOtp}
                  disabled={loading || resendCooldown > 0}
                >
                  <Text style={styles.otpBtnText}>
                    {resendCooldown > 0
                      ? `Resend OTP in ${resendCooldown}s`
                      : otpSent
                        ? 'Resend OTP'
                        : 'Send 6-Digit OTP'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.label}>6-Digit OTP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(txt) => setOtp(txt.replace(/\D/g, '').slice(0, 6))}
                />

                <Text style={styles.label}>Current Password</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter current password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    maxLength={128}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                    <Text style={styles.toggleText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.dangerBtn, loading && styles.disabled]}
                  onPress={handleConfirmDelete}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.dangerBtnText}>
                      Confirm Permanent Deletion
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={handleCancelRequest}
                  disabled={loading}
                >
                  <Text style={styles.cancelBtnText}>Cancel Deletion Request</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '85%',
  },
  scrollContent: {
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { fontFamily: 'Prompt_700Bold', fontSize: 16.5, color: '#991B1B' },
  warningBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  warningText: { flex: 1, fontSize: 12.5, color: '#991B1B', lineHeight: 18 },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorText: { fontSize: 12.5, fontWeight: '600', color: '#B91C1C' },
  infoBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  infoText: { fontSize: 12.5, fontWeight: '600', color: '#1D4ED8' },
  bodyText: { fontSize: 13, color: '#475569', marginBottom: 14, lineHeight: 19 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 14.5,
    color: '#0F172A',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  passwordInput: { flex: 1, height: 48, fontSize: 14.5, color: '#0F172A' },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  otpBtn: {
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    marginBottom: 6,
  },
  otpBtnText: { fontSize: 13.5, fontWeight: '700', color: '#1D4ED8' },
  dangerBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  cancelBtnText: { fontSize: 13.5, fontWeight: '700', color: '#475569' },
  disabled: { opacity: 0.65 },
});