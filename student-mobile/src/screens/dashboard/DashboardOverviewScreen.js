import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import ProfileCompletionCard from '../../components/dashboard/ProfileCompletionCard';
import { useMobileAuth } from '../../context/MobileAuthContext';
import {
  API_BASE_URL,
  apiRequest,
  getAuthToken,
  USE_MOCK_AUTH,
} from '../../services/mobileApiClient';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const BRAND_LOGO = require('../../../assets/brand_icon.png');

// Auth endpoints (wired to authRoutes.mjs)
const MOBILE_CHANGE_REQUEST_ENDPOINT = '/auth/mobile-change/request';
const MOBILE_CHANGE_VERIFY_ENDPOINT = '/auth/mobile-change/verify';
const MOBILE_CHANGE_CONFIRM_ENDPOINT = '/auth/mobile-change/confirm';
const CHANGE_PASSWORD_ENDPOINT = '/auth/change-password';

const GENDER_OPTIONS = ['male', 'female', 'other'];
const COMMUNITY_OPTIONS = ['OC', 'BC', 'MBC', 'SC', 'ST'];
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PARENT_RELATIONSHIP_OPTIONS = ['father', 'mother', 'guardian'];
const ALLOWED_PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MIN_PASSWORD_LENGTH = 8;

function formatDateOnly(val) {
  const raw = String(val || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return raw;
}

function formatPhoneWithCountry(code, number) {
  const cleanNum = String(number || '').trim();
  if (!cleanNum) return 'Not provided';
  const cleanCode = String(code || '').trim();
  return cleanCode ? `${cleanCode} ${cleanNum}` : cleanNum;
}

function formatAddress(addr) {
  if (!addr || typeof addr !== 'object') return 'Not provided';
  const parts = [
    addr.addressLine1,
    addr.addressLine2,
    addr.city,
    addr.district,
    addr.state,
    addr.pincode,
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Not provided';
}

function pickNonEmpty(obj = {}) {
  if (!obj || typeof obj !== 'object') return {};
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
    )
  );
}

function isMongoObjectId(val) {
  return /^[a-f\d]{24}$/i.test(String(val || '').trim());
}

function resolvePhotoMime(fileName = '', mimeType = '') {
  const lowerMime = String(mimeType).toLowerCase();
  if (lowerMime === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_PHOTO_MIMES.includes(lowerMime)) return lowerMime;
  const lower = String(fileName).toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

function getUtf8ByteLength(str = '') {
  try {
    return new TextEncoder().encode(String(str)).length;
  } catch {
    return String(str).length;
  }
}

function validateStrongPassword(pwd = '') {
  if (pwd.length < 8) {
    return 'Password must contain at least 8 characters.';
  }
  if (pwd.length > 128) {
    return 'Password is too long.';
  }
  if (getUtf8ByteLength(pwd) > 72) {
    return 'Password must not exceed 72 bytes.';
  }
  if (!/[A-Z]/.test(pwd)) {
    return 'Password must contain an uppercase letter.';
  }
  if (!/[a-z]/.test(pwd)) {
    return 'Password must contain a lowercase letter.';
  }
  if (!/[0-9]/.test(pwd)) {
    return 'Password must contain a number.';
  }
  if (!/[^A-Za-z0-9]/.test(pwd)) {
    return 'Password must contain a special character.';
  }
  return '';
}

export default function DashboardOverviewScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { user, logout, signOut, setUser } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [localOverride, setLocalOverride] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [authToken, setAuthToken] = useState('');
  const [photoCacheBuster, setPhotoCacheBuster] = useState(0);
  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [showProfilePassword, setShowProfilePassword] = useState(false);

  // Mobile number change modal state (wired to mobileChangeController.mjs)
  const [mobileModalVisible, setMobileModalVisible] = useState(false);
  const [mobileChangeTarget, setMobileChangeTarget] = useState('student');
  const [mobileChangeStep, setMobileChangeStep] = useState(1);
  const [newMobileCountry, setNewMobileCountry] = useState('IN');
  const [newMobileNumber, setNewMobileNumber] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [currentAccountPassword, setCurrentAccountPassword] = useState('');
  const [showConfirmCurrentPass, setShowConfirmCurrentPass] = useState(false);
  const [mobileChangeLoading, setMobileChangeLoading] = useState(false);
  const [mobileChangeError, setMobileChangeError] = useState('');

  // Change Password modal state (wired to changePasswordController.mjs)
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [pwdCurrent, setPwdCurrent] = useState('');
  const [pwdNew, setPwdNew] = useState('');
  const [pwdConfirm, setPwdConfirm] = useState('');
  const [showPwdCurrent, setShowPwdCurrent] = useState(false);
  const [showPwdNew, setShowPwdNew] = useState(false);
  const [showPwdConfirm, setShowPwdConfirm] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const isParentRole = user?.role === 'parent';

  useEffect(() => {
    getAuthToken().then((t) => {
      if (t) setAuthToken(t);
    });
  }, [user]);

  const student = useMemo(() => {
    const reg = route?.params?.registeredProfile || route?.params?.payload || {};
    const authUser = user?.student || user || {};

    const merged = {
      ...pickNonEmpty(authUser),
      ...pickNonEmpty(reg),
      ...pickNonEmpty(localOverride),
    };

    const resolvedDisplayId =
      merged.studentIdDisplay ||
      merged.studentId ||
      merged.id ||
      merged._id ||
      'STU-PENDING';

    const resolvedPassword =
      merged.studentIdPassword ||
      merged.password ||
      merged.studentPassword ||
      '';

    return {
      ...merged,
      studentIdDisplay: resolvedDisplayId,
      password: resolvedPassword,
      studentIdPassword: resolvedPassword,
      dateOfBirth: formatDateOnly(merged.dateOfBirth || merged.dob || ''),
      community:
        merged.community || merged.casteCommunity || merged.caste_community || '',
      bloodGroup: merged.bloodGroup || merged.blood_group || '',
      motherTongue: merged.motherTongue || merged.mother_tongue || '',
      parentRelationship:
        merged.parentRelationship || merged.parent_relationship || '',
      currentAddress:
        localOverride?.currentAddress ||
        reg?.currentAddress ||
        authUser?.currentAddress ||
        undefined,
    };
  }, [user, route?.params, localOverride]);

  const resolvedMongoId = useMemo(() => {
    const candidate =
      student?.id || student?._id || user?.id || user?._id || '';
    return isMongoObjectId(candidate) ? String(candidate) : '';
  }, [student, user]);

  // Fetch latest student profile from backend (`GET /students/:studentId` or `GET /students`)
  useEffect(() => {
    let isMounted = true;

    async function syncProfileFromBackend() {
      if (USE_MOCK_AUTH || !user) return;

      try {
        const candidateId =
          user?.student?.id || user?.student?._id || user?.id || user?._id;
        let serverStudent = null;

        if (isMongoObjectId(candidateId)) {
          const res = await apiRequest(`/students/${candidateId}`);
          serverStudent = res?.student || null;
        } else {
          const listRes = await apiRequest('/students');
          if (Array.isArray(listRes?.students) && listRes.students.length > 0) {
            serverStudent = listRes.students[0];
          }
        }

        if (!isMounted || !serverStudent) return;

        const normalizedServer = {
          ...serverStudent,
          id: serverStudent.id || serverStudent._id,
          studentIdDisplay:
            serverStudent.studentId ||
            student?.studentIdDisplay ||
            serverStudent.id,
          dateOfBirth: formatDateOnly(serverStudent.dateOfBirth),
        };

        setLocalOverride((prev) => ({
          ...prev,
          ...pickNonEmpty(normalizedServer),
        }));

        const mergedAuthUser = {
          ...(user || {}),
          ...pickNonEmpty(normalizedServer),
          ...(user?.role ? { role: user.role } : {}),
        };

        setUser?.(mergedAuthUser);
        await AsyncStorage.setItem(
          USER_STORAGE_KEY,
          JSON.stringify(mergedAuthUser)
        ).catch(() => {});
      } catch {
        // Keep cached user data if offline or unauthenticated
      }
    }

    syncProfileFromBackend();
    return () => {
      isMounted = false;
    };
  }, [user?.id, user?._id]);

  // Upload or replace student photo via `PUT /students/:studentId/photo`
  const handlePickAndUploadPhoto = async () => {
    if (uploadingPhoto) return;
    try {
      const pickerResult = await DocumentPicker.getDocumentAsync({
        type: ['image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (pickerResult.canceled) return;

      const asset = pickerResult.assets?.[0];
      if (!asset?.uri) return;

      const fileName = asset.name || `student_photo_${Date.now()}.jpg`;
      const mimeType = resolvePhotoMime(fileName, asset.mimeType);

      if (!mimeType) {
        Alert.alert(
          'Invalid Image Format',
          'Only JPEG, PNG, and WebP images are allowed.'
        );
        return;
      }

      if (asset.size && asset.size > MAX_PHOTO_BYTES) {
        Alert.alert('File Too Large', 'Photo must not exceed 5 MB.');
        return;
      }

      setUploadingPhoto(true);
      const nextPhotoUri = asset.uri;

      if (!USE_MOCK_AUTH) {
        let targetStudentId = resolvedMongoId;
        if (!targetStudentId) {
          const listRes = await apiRequest('/students');
          if (Array.isArray(listRes?.students) && listRes.students.length > 0) {
            targetStudentId = listRes.students[0].id;
          }
        }

        if (!isMongoObjectId(targetStudentId)) {
          Alert.alert(
            'Profile Not Ready',
            'Student profile ID is not available yet.'
          );
          return;
        }

        const formData = new FormData();
        formData.append('photo', {
          uri: asset.uri,
          name: fileName,
          type: mimeType,
        });

        await apiRequest(`/students/${targetStudentId}/photo`, {
          method: 'PUT',
          body: formData,
        });

        setPhotoCacheBuster(Date.now());
      }

      setPhotoLoadError(false);

      const updatedProfile = {
        ...student,
        localPhotoUri: nextPhotoUri,
        hasPhoto: true,
      };

      const nextAuthUser = {
        ...(user || {}),
        ...updatedProfile,
        ...(user?.role ? { role: user.role } : {}),
      };

      setLocalOverride((prev) => ({
        ...prev,
        localPhotoUri: nextPhotoUri,
        hasPhoto: true,
      }));
      setUser?.(nextAuthUser);
      await AsyncStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify(nextAuthUser)
      ).catch(() => {});
    } catch (err) {
      Alert.alert(
        'Photo Upload Failed',
        err?.message || 'Unable to upload student photo. Please try again.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Open Mobile Number Change Modal
  const openMobileChangeModal = (target) => {
    setMobileChangeTarget(target);
    setMobileChangeStep(1);
    setNewMobileCountry(
      target === 'guardian'
        ? student?.guardianCountry || student?.mobileCountry || 'IN'
        : student?.mobileCountry || 'IN'
    );
    setNewMobileNumber('');
    setMobileOtp('');
    setVerificationToken('');
    setCurrentAccountPassword('');
    setShowConfirmCurrentPass(false);
    setMobileChangeError('');
    setMobileModalVisible(true);
  };

  // Step 1: Request OTP for the new mobile number
  const handleRequestMobileChangeOtp = async () => {
    const cleanNum = String(newMobileNumber || '').trim();
    const cleanCountry = String(newMobileCountry || 'IN').trim().toUpperCase();

    if (!cleanNum) {
      setMobileChangeError('Enter the new mobile number.');
      return;
    }
    if (cleanCountry.length !== 2) {
      setMobileChangeError('Country code must be a 2-letter ISO code (e.g. IN).');
      return;
    }

    const currentRegistered =
      mobileChangeTarget === 'guardian'
        ? String(student?.guardianMobile || '').trim()
        : String(student?.mobileNumber || '').trim();

    if (cleanNum === currentRegistered) {
      setMobileChangeError(
        'The new mobile number must be different from your current number.'
      );
      return;
    }

    setMobileChangeLoading(true);
    setMobileChangeError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(MOBILE_CHANGE_REQUEST_ENDPOINT, {
          method: 'POST',
          body: {
            mobileNumber: cleanNum,
            mobileCountry: cleanCountry,
          },
        });
      }
      setMobileChangeStep(2);
    } catch (err) {
      setMobileChangeError(
        err?.message || 'Unable to request mobile verification. Please try again.'
      );
    } finally {
      setMobileChangeLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP sent to new mobile number
  const handleVerifyMobileChangeOtp = async () => {
    const cleanNum = String(newMobileNumber || '').trim();
    const cleanCountry = String(newMobileCountry || 'IN').trim().toUpperCase();
    const cleanOtp = String(mobileOtp || '').trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setMobileChangeError('OTP must contain exactly 6 digits.');
      return;
    }

    setMobileChangeLoading(true);
    setMobileChangeError('');
    try {
      if (USE_MOCK_AUTH) {
        setVerificationToken('mock_verification_token_43_chars_long_12345');
      } else {
        const res = await apiRequest(MOBILE_CHANGE_VERIFY_ENDPOINT, {
          method: 'POST',
          body: {
            mobileNumber: cleanNum,
            mobileCountry: cleanCountry,
            otp: cleanOtp,
          },
        });
        if (!res?.verificationToken) {
          throw new Error('Verification token missing from server response.');
        }
        setVerificationToken(res.verificationToken);
      }
      setMobileChangeStep(3);
    } catch (err) {
      setMobileChangeError(
        err?.message || 'Invalid or expired OTP. Please try again.'
      );
    } finally {
      setMobileChangeLoading(false);
    }
  };

  // Step 3: Confirm mobile change with currentPassword
  const handleConfirmMobileChange = async () => {
    const cleanNum = String(newMobileNumber || '').trim();
    const cleanCountry = String(newMobileCountry || 'IN').trim().toUpperCase();
    const cleanPass = String(currentAccountPassword || '');

    if (!cleanPass) {
      setMobileChangeError('Current password is required.');
      return;
    }

    setMobileChangeLoading(true);
    setMobileChangeError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(MOBILE_CHANGE_CONFIRM_ENDPOINT, {
          method: 'POST',
          body: {
            mobileNumber: cleanNum,
            mobileCountry: cleanCountry,
            verificationToken,
            currentPassword: cleanPass,
          },
        });

        setMobileModalVisible(false);
        Alert.alert(
          'Mobile Number Updated',
          'Mobile number changed successfully. Please log in again with your new mobile number.',
          [
            {
              text: 'OK',
              onPress: async () => {
                await (logout || signOut)?.();
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                });
              },
            },
          ]
        );
        return;
      }

      const updatedFields =
        mobileChangeTarget === 'guardian'
          ? {
              guardianCountry: cleanCountry,
              guardianMobile: cleanNum,
            }
          : {
              mobileCountry: cleanCountry,
              mobileNumber: cleanNum,
            };

      const nextProfile = {
        ...(student || {}),
        ...updatedFields,
      };

      const nextAuthUser = {
        ...(user || {}),
        ...nextProfile,
        ...(user?.role ? { role: user.role } : {}),
      };

      setLocalOverride((prev) => ({ ...prev, ...updatedFields }));
      setUser?.(nextAuthUser);
      await AsyncStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify(nextAuthUser)
      ).catch(() => {});

      setMobileModalVisible(false);
      Alert.alert(
        'Mobile Number Updated',
        'Your registered mobile number has been updated.'
      );
    } catch (err) {
      setMobileChangeError(
        err?.message || 'Unable to change mobile number. Please try again.'
      );
    } finally {
      setMobileChangeLoading(false);
    }
  };

  // Open Change Password Modal (`POST /auth/change-password`)
  const openChangePasswordModal = () => {
    setPwdCurrent('');
    setPwdNew('');
    setPwdConfirm('');
    setShowPwdCurrent(false);
    setShowPwdNew(false);
    setShowPwdConfirm(false);
    setPwdError('');
    setPasswordModalVisible(true);
  };

  const handleSubmitChangePassword = async () => {
    if (!pwdCurrent) {
      setPwdError('Current password is required.');
      return;
    }
    if (pwdCurrent.length > 128) {
      setPwdError('Password is too long.');
      return;
    }

    const strengthError = validateStrongPassword(pwdNew);
    if (strengthError) {
      setPwdError(strengthError);
      return;
    }

    if (pwdCurrent === pwdNew) {
      setPwdError('New password must be different from your current password.');
      return;
    }

    if (!pwdConfirm) {
      setPwdError('Please confirm your new password.');
      return;
    }

    if (pwdNew !== pwdConfirm) {
      setPwdError('Passwords do not match.');
      return;
    }

    setPwdLoading(true);
    setPwdError('');
    try {
      if (!USE_MOCK_AUTH) {
        // Strictly matches changePasswordSchema.mjs (.strict())
        await apiRequest(CHANGE_PASSWORD_ENDPOINT, {
          method: 'POST',
          body: {
            currentPassword: pwdCurrent,
            newPassword: pwdNew,
            confirmPassword: pwdConfirm,
          },
        });

        setPasswordModalVisible(false);
        Alert.alert(
          'Password Changed',
          'Password changed successfully. Please log in again.',
          [
            {
              text: 'OK',
              onPress: async () => {
                await (logout || signOut)?.();
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                });
              },
            },
          ]
        );
        return;
      }

      // Mock mode local update
      const existingMockPass = String(
        student?.studentIdPassword || student?.password || ''
      );
      if (existingMockPass && pwdCurrent !== existingMockPass) {
        setPwdError('Current password is incorrect.');
        return;
      }

      const updatedFields = {
        password: pwdNew,
        studentIdPassword: pwdNew,
      };

      const nextProfile = {
        ...(student || {}),
        ...updatedFields,
      };

      const nextAuthUser = {
        ...(user || {}),
        ...nextProfile,
        ...(user?.role ? { role: user.role } : {}),
      };

      setLocalOverride((prev) => ({ ...prev, ...updatedFields }));
      setUser?.(nextAuthUser);
      await AsyncStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify(nextAuthUser)
      ).catch(() => {});

      setPasswordModalVisible(false);
      Alert.alert('Password Changed', 'Your password has been updated.');
    } catch (err) {
      setPwdError(
        err?.message || 'Unable to change password. Please try again later.'
      );
    } finally {
      setPwdLoading(false);
    }
  };

  // Edit Personal Details form state (non-password fields)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [guardianMobile, setGuardianMobile] = useState('');
  const [parentRelationship, setParentRelationship] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [community, setCommunity] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [motherTongue, setMotherTongue] = useState('');
  const [religion, setReligion] = useState('');
  const [caste, setCaste] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  useEffect(() => {
    setFullName(student?.fullName || '');
    setEmail(student?.email || '');
    setGuardianMobile(student?.guardianMobile || '');
    setParentRelationship(student?.parentRelationship || '');
    setDateOfBirth(formatDateOnly(student?.dateOfBirth || ''));
    setGender(student?.gender || '');
    setCommunity(student?.community || '');
    setBloodGroup(student?.bloodGroup || '');
    setMotherTongue(student?.motherTongue || '');
    setReligion(student?.religion || '');
    setCaste(student?.caste || '');
    setAddressLine1(student?.currentAddress?.addressLine1 || '');
    setDistrict(student?.currentAddress?.district || '');
    setStateName(student?.currentAddress?.state || '');
    setPincode(student?.currentAddress?.pincode || '');
  }, [student]);

  const personalFields = useMemo(() => {
    const rawPassword = String(
      student?.studentIdPassword || student?.password || ''
    );

    return [
      { label: 'Student ID', value: student?.studentIdDisplay || 'STU-PENDING' },
      { label: 'Full Name', value: student?.fullName || 'Not provided' },
      { label: 'Email Address', value: student?.email || 'Not provided' },
      {
        label: 'Student Mobile',
        value: formatPhoneWithCountry(student?.mobileCountry, student?.mobileNumber),
        canChangeMobile: USE_MOCK_AUTH || !isParentRole,
        mobileTarget: 'student',
      },
      {
        label: 'Parent / Guardian Mobile',
        value: formatPhoneWithCountry(
          student?.guardianCountry || student?.mobileCountry || 'IN',
          student?.guardianMobile
        ),
        canChangeMobile: USE_MOCK_AUTH || isParentRole,
        mobileTarget: 'guardian',
      },
      {
        label: 'Parent / Guardian Relationship',
        value: student?.parentRelationship
          ? String(student.parentRelationship).charAt(0).toUpperCase() +
            String(student.parentRelationship).slice(1)
          : 'Not provided',
      },
      { label: 'Date of Birth', value: student?.dateOfBirth || 'Not provided' },
      {
        label: 'Gender',
        value: student?.gender
          ? String(student.gender).charAt(0).toUpperCase() +
            String(student.gender).slice(1)
          : 'Not provided',
      },
      { label: 'Community', value: student?.community || 'Not provided' },
      { label: 'Blood Group', value: student?.bloodGroup || 'Not provided' },
      { label: 'Mother Tongue', value: student?.motherTongue || 'Not provided' },
      { label: 'Religion', value: student?.religion || 'Not provided' },
      { label: 'Caste', value: student?.caste || 'Not provided' },
      {
        label: 'Current Address',
        value: formatAddress(student?.currentAddress),
      },
      {
  label: 'Password',
  isPassword: true,
  rawValue: rawPassword,
  isValidLength: rawPassword.length >= MIN_PASSWORD_LENGTH,
  value:
    rawPassword.length >= MIN_PASSWORD_LENGTH
      ? '*'.repeat(rawPassword.length)
      : 'Not provided',
},
    ];
  }, [student, isParentRole]);

  const buildStrictStudentPatchPayload = () => {
    const payload = {};

    const cleanFullName = fullName.trim();
    if (cleanFullName) payload.fullName = cleanFullName;

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail) payload.email = cleanEmail;

    const cleanDob = formatDateOnly(dateOfBirth);
    if (cleanDob) payload.dateOfBirth = cleanDob;

    const cleanGender = gender.trim().toLowerCase();
    if (GENDER_OPTIONS.includes(cleanGender)) {
      payload.gender = cleanGender;
    }

    const cleanReligion = religion.trim();
    if (cleanReligion) payload.religion = cleanReligion;

    const cleanCaste = caste.trim();
    if (cleanCaste) payload.caste = cleanCaste;

    const cleanCommunity = community.trim().toUpperCase();
    if (COMMUNITY_OPTIONS.includes(cleanCommunity)) {
      payload.community = cleanCommunity;
    }

    const cleanMotherTongue = motherTongue.trim();
    if (cleanMotherTongue) payload.motherTongue = cleanMotherTongue;

    const cleanBloodGroup = bloodGroup.trim().toUpperCase();
    if (BLOOD_GROUP_OPTIONS.includes(cleanBloodGroup)) {
      payload.bloodGroup = cleanBloodGroup;
    }

    const cleanRelationship = parentRelationship.trim().toLowerCase();
    if (
      isParentRole &&
      PARENT_RELATIONSHIP_OPTIONS.includes(cleanRelationship)
    ) {
      payload.parentRelationship = cleanRelationship;
    }

    return payload;
  };

  const handleSavePersonalDetails = async () => {
    const updatedAddress =
      addressLine1.trim() ||
      district.trim() ||
      stateName.trim() ||
      pincode.trim() ||
      student?.currentAddress?.state
        ? {
            ...(student?.currentAddress || {}),
            ...(addressLine1.trim() ? { addressLine1: addressLine1.trim() } : {}),
            ...(district.trim() ? { district: district.trim() } : {}),
            ...(stateName.trim() ? { state: stateName.trim() } : {}),
            ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
          }
        : student?.currentAddress;

    const localUpdatedProfile = {
      ...(student || {}),
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      guardianCountry:
        student?.guardianCountry || student?.mobileCountry || 'IN',
      guardianMobile: guardianMobile.trim(),
      parentRelationship: parentRelationship.trim().toLowerCase(),
      dateOfBirth: formatDateOnly(dateOfBirth),
      gender: gender.trim().toLowerCase(),
      community: community.trim().toUpperCase(),
      bloodGroup: bloodGroup.trim().toUpperCase(),
      motherTongue: motherTongue.trim(),
      religion: religion.trim(),
      caste: caste.trim(),
      ...(updatedAddress ? { currentAddress: updatedAddress } : {}),
    };

    setSaving(true);
    try {
      let finalProfile = localUpdatedProfile;

      if (!USE_MOCK_AUTH) {
        let targetStudentId = resolvedMongoId;

        if (!isMongoObjectId(targetStudentId)) {
          const listRes = await apiRequest('/students');
          if (Array.isArray(listRes?.students) && listRes.students.length > 0) {
            targetStudentId = listRes.students[0].id;
          }
        }

        const patchPayload = buildStrictStudentPatchPayload();

        if (isMongoObjectId(targetStudentId) && Object.keys(patchPayload).length > 0) {
          const apiRes = await apiRequest(`/students/${targetStudentId}`, {
            method: 'PATCH',
            body: patchPayload,
          });

          const serverStudent = apiRes?.student || {};
          const resolvedDisplayId =
            serverStudent?.studentId ||
            localUpdatedProfile.studentIdDisplay ||
            targetStudentId;

          finalProfile = {
            ...localUpdatedProfile,
            ...pickNonEmpty(serverStudent),
            id: serverStudent?.id || targetStudentId,
            dateOfBirth: formatDateOnly(
              serverStudent?.dateOfBirth || localUpdatedProfile.dateOfBirth
            ),
            studentIdDisplay: resolvedDisplayId,
          };
        }
      }

      const nextAuthUser = {
        ...(user || {}),
        ...finalProfile,
        ...(user?.role ? { role: user.role } : {}),
      };

      setLocalOverride(finalProfile);
      setUser?.(nextAuthUser);
      try {
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextAuthUser));
      } catch {
        // Ignore storage write failure
      }
      setEditModalVisible(false);
    } catch (err) {
      const firstValidationMsg =
        Array.isArray(err?.errors) && err.errors[0]?.message
          ? `\n${err.errors[0].field}: ${err.errors[0].message}`
          : '';
      Alert.alert(
        'Update Failed',
        `${err?.message || 'Could not save profile changes.'}${firstValidationMsg}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      const signOutFn = logout || signOut;
      await signOutFn?.();
    } finally {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your student account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const signOutFn = logout || signOut;
              await signOutFn?.();
            } finally {
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainTabs' }],
              });
            }
          },
        },
      ]
    );
  };

  const avatarSource = useMemo(() => {
    if (student?.localPhotoUri) {
      return { uri: student.localPhotoUri };
    }
    if (!USE_MOCK_AUTH && resolvedMongoId && authToken && !photoLoadError) {
      const query = photoCacheBuster ? `?t=${photoCacheBuster}` : '';
      return {
        uri: `${API_BASE_URL}/students/${resolvedMongoId}/photo${query}`,
        headers: { Authorization: `Bearer ${authToken}` },
      };
    }
    return null;
  }, [
    student?.localPhotoUri,
    resolvedMongoId,
    authToken,
    photoLoadError,
    photoCacheBuster,
  ]);

  const currentRegisteredNumberText =
    mobileChangeTarget === 'guardian'
      ? formatPhoneWithCountry(
          student?.guardianCountry || student?.mobileCountry || 'IN',
          student?.guardianMobile
        )
      : formatPhoneWithCountry(student?.mobileCountry, student?.mobileNumber);

  const pwdChecks = useMemo(
    () => [
      { label: 'At least 8 characters (max 72 bytes)', ok: pwdNew.length >= 8 && getUtf8ByteLength(pwdNew) <= 72 },
      { label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(pwdNew) },
      { label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(pwdNew) },
      { label: 'One number (0-9)', ok: /[0-9]/.test(pwdNew) },
      { label: 'One special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(pwdNew) },
    ],
    [pwdNew]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setDrawerOpen(true)}
          accessibilityLabel="Open sidebar menu"
        >
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.brandHeaderWrap}>
          <Image
            source={BRAND_LOGO}
            style={styles.brandLogoImg}
            resizeMode="contain"
          />
        </View>

        <View style={styles.rightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Summary Card (Student Photo Display) */}
<View style={styles.summaryCard}>
  <View style={styles.avatarCircle}>
    {avatarSource ? (
      <Image
        source={avatarSource}
        style={styles.avatarImage}
        onError={() => setPhotoLoadError(true)}
      />
    ) : (
      <Ionicons name="person" size={28} color="#2563EB" />
    )}
  </View>

  <View style={styles.summaryTextWrap}>
    <Text style={styles.studentName} numberOfLines={1}>
      {student?.fullName || 'Student Profile'}
    </Text>
    <Text style={styles.studentIdBadge} numberOfLines={1}>
      Student ID: {student?.studentIdDisplay}
    </Text>
    <Text style={styles.studentMeta} numberOfLines={1}>
      {student?.email ||
        formatPhoneWithCountry(student?.mobileCountry, student?.mobileNumber)}
    </Text>
  </View>
</View>

        {/* 2. Shared Profile Completion Status Card */}
        <ProfileCompletionCard navigation={navigation} overrideStudent={student} />

        {/* 3. Personal Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderText}>
              <Text style={styles.sectionTitle}>Personal Details</Text>
              <Text style={styles.sectionSub}>
                Registration details & profile fields (editable anytime)
              </Text>
            </View>
            <TouchableOpacity
              style={styles.cardEditBtn}
              onPress={() => setEditModalVisible(true)}
            >
              <Ionicons name="create-outline" size={16} color="#2563EB" />
              <Text style={styles.cardEditText}>Edit</Text>
            </TouchableOpacity>
          </View>

          {personalFields.map((item) => {
  if (item.isPassword) {
    const hasRaw = item.rawValue.length > 0;
    const canReveal = hasRaw && item.isValidLength;
    return (
      <View key={item.label} style={styles.fieldRowInline}>
        <View style={styles.fieldRowTextWrap}>
          <View style={styles.passwordLabelGroup}>
            <Text style={styles.fieldLabel}>{item.label}</Text>
            {canReveal ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowProfilePassword((prev) => !prev)}
              >
                <Text style={styles.passwordToggleText}>
                  {showProfilePassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={[styles.fieldValue, !canReveal && styles.fieldMuted]}>
            {showProfilePassword && canReveal ? item.rawValue : item.value}
          </Text>
          {hasRaw && !item.isValidLength ? (
            <Text style={styles.minCharHintText}>
              Minimum {MIN_PASSWORD_LENGTH} characters required ({item.rawValue.length}/{MIN_PASSWORD_LENGTH})
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.changeMobileBtn}
          onPress={openChangePasswordModal}
        >
          <Ionicons name="key-outline" size={14} color="#2563EB" />
          <Text style={styles.changeMobileBtnText}>Change</Text>
        </TouchableOpacity>
      </View>
    );
  }

            if (item.canChangeMobile) {
              const isMissing = item.value === 'Not provided';
              return (
                <View key={item.label} style={styles.fieldRowInline}>
                  <View style={styles.fieldRowTextWrap}>
                    <Text style={styles.fieldLabel}>{item.label}</Text>
                    <Text
                      style={[styles.fieldValue, isMissing && styles.fieldMuted]}
                    >
                      {item.value}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.changeMobileBtn}
                    onPress={() => openMobileChangeModal(item.mobileTarget)}
                  >
                    <Ionicons
                      name="swap-horizontal-outline"
                      size={14}
                      color="#2563EB"
                    />
                    <Text style={styles.changeMobileBtnText}>Change</Text>
                  </TouchableOpacity>
                </View>
              );
            }

            const isMissing = item.value === 'Not provided';
            return (
              <View key={item.label} style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>{item.label}</Text>
                <Text style={[styles.fieldValue, isMissing && styles.fieldMuted]}>
                  {item.value}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Edit Personal Details Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Personal Details</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalForm}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
            >
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                maxLength={100}
              />

              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                maxLength={254}
              />

              <Text style={styles.inputLabel}>Parent / Guardian Mobile</Text>
              <TextInput
                style={styles.input}
                value={guardianMobile}
                onChangeText={setGuardianMobile}
                keyboardType="phone-pad"
              />

              {isParentRole ? (
                <>
                  <Text style={styles.inputLabel}>Parent / Guardian Relationship</Text>
                  <View style={styles.chipRow}>
                    {PARENT_RELATIONSHIP_OPTIONS.map((rel) => {
                      const active = parentRelationship.toLowerCase() === rel;
                      return (
                        <TouchableOpacity
                          key={rel}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setParentRelationship(rel)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {rel.charAt(0).toUpperCase() + rel.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={styles.inputLabel}>Date of Birth (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="YYYY-MM-DD"
              />

              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.chipRow}>
                {GENDER_OPTIONS.map((opt) => {
                  const active = gender.toLowerCase() === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setGender(opt)}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Community</Text>
              <View style={styles.chipRow}>
                {COMMUNITY_OPTIONS.map((opt) => {
                  const active = community.toUpperCase() === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setCommunity(opt)}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Blood Group</Text>
              <View style={styles.chipRow}>
                {BLOOD_GROUP_OPTIONS.map((opt) => {
                  const active = bloodGroup.toUpperCase() === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setBloodGroup(opt)}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Mother Tongue</Text>
              <TextInput
                style={styles.input}
                value={motherTongue}
                onChangeText={setMotherTongue}
                maxLength={100}
              />

              <Text style={styles.inputLabel}>Religion</Text>
              <TextInput
                style={styles.input}
                value={religion}
                onChangeText={setReligion}
                maxLength={100}
              />

              <Text style={styles.inputLabel}>Caste</Text>
              <TextInput
                style={styles.input}
                value={caste}
                onChangeText={setCaste}
                maxLength={100}
              />

              <Text style={styles.inputLabel}>Current Address</Text>
              <TextInput
                style={styles.input}
                value={addressLine1}
                onChangeText={setAddressLine1}
              />

              <Text style={styles.inputLabel}>District</Text>
              <TextInput
                style={styles.input}
                value={district}
                onChangeText={setDistrict}
              />

              <Text style={styles.inputLabel}>State</Text>
              <TextInput
                style={styles.input}
                value={stateName}
                onChangeText={setStateName}
              />

              <Text style={styles.inputLabel}>Pincode</Text>
              <TextInput
                style={styles.input}
                value={pincode}
                onChangeText={setPincode}
                keyboardType="number-pad"
              />
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 14) + 10 },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { marginTop: 0 },
                  saving && styles.saveBtnDisabled,
                ]}
                onPress={handleSavePersonalDetails}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving ? 'Saving...' : 'Save Personal Details'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change Password Modal (`POST /auth/change-password`) */}
      <Modal
        visible={passwordModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalForm}
              keyboardShouldPersistTaps="handled"
            >
              {pwdError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={styles.errorBannerText}>{pwdError}</Text>
                </View>
              ) : null}

              <Text style={styles.inputLabel}>Current Password</Text>
              <View style={styles.passwordInputRow}>
                <TextInput
                  style={styles.passwordFlexInput}
                  value={pwdCurrent}
                  onChangeText={setPwdCurrent}
                  secureTextEntry={!showPwdCurrent}
                  autoCapitalize="none"
                  maxLength={128}
                  placeholder="Enter current password"
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowPwdCurrent((prev) => !prev)}
                >
                  <Text style={styles.passwordToggleText}>
                    {showPwdCurrent ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>New Password</Text>
              <View style={styles.passwordInputRow}>
                <TextInput
                  style={styles.passwordFlexInput}
                  value={pwdNew}
                  onChangeText={setPwdNew}
                  secureTextEntry={!showPwdNew}
                  autoCapitalize="none"
                  maxLength={128}
                  placeholder="Enter new strong password"
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowPwdNew((prev) => !prev)}
                >
                  <Text style={styles.passwordToggleText}>
                    {showPwdNew ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.pwdChecklistCard}>
                {pwdChecks.map((rule) => (
                  <View key={rule.label} style={styles.pwdCheckRow}>
                    <Ionicons
                      name={rule.ok ? 'checkmark-circle' : 'ellipse-outline'}
                      size={14}
                      color={rule.ok ? '#16A34A' : '#94A3B8'}
                    />
                    <Text
                      style={[
                        styles.pwdCheckText,
                        rule.ok && styles.pwdCheckTextOk,
                      ]}
                    >
                      {rule.label}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.inputLabel}>Confirm New Password</Text>
              <View style={styles.passwordInputRow}>
                <TextInput
                  style={styles.passwordFlexInput}
                  value={pwdConfirm}
                  onChangeText={setPwdConfirm}
                  secureTextEntry={!showPwdConfirm}
                  autoCapitalize="none"
                  maxLength={128}
                  placeholder="Re-enter new password"
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowPwdConfirm((prev) => !prev)}
                >
                  <Text style={styles.passwordToggleText}>
                    {showPwdConfirm ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>

              {!USE_MOCK_AUTH ? (
                <Text style={styles.helperNote}>
                  For your security, changing your password will sign out active sessions and ask you to log in again.
                </Text>
              ) : null}
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 14) + 10 },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { marginTop: 0 },
                  pwdLoading && styles.saveBtnDisabled,
                ]}
                onPress={handleSubmitChangePassword}
                disabled={pwdLoading}
              >
                <Text style={styles.saveBtnText}>
                  {pwdLoading ? 'Updating...' : 'Update Password'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change Mobile Number Modal */}
      <Modal
        visible={mobileModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setMobileModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {mobileChangeTarget === 'guardian'
                  ? 'Change Parent / Guardian Mobile'
                  : 'Change Student Mobile'}
              </Text>
              <TouchableOpacity onPress={() => setMobileModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalForm}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.currentMobileBanner}>
                <Text style={styles.currentMobileBannerLabel}>
                  Current Registered Mobile
                </Text>
                <Text style={styles.currentMobileBannerValue}>
                  {currentRegisteredNumberText}
                </Text>
              </View>

              <View style={styles.stepPillRow}>
                {[
                  { step: 1, label: '1. New Number' },
                  { step: 2, label: '2. Verify OTP' },
                  { step: 3, label: '3. Password' },
                ].map((s) => (
                  <View
                    key={s.step}
                    style={[
                      styles.stepPill,
                      mobileChangeStep === s.step && styles.stepPillActive,
                      mobileChangeStep > s.step && styles.stepPillDone,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepPillText,
                        mobileChangeStep === s.step && styles.stepPillTextActive,
                        mobileChangeStep > s.step && styles.stepPillTextDone,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </View>
                ))}
              </View>

              {mobileChangeError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={styles.errorBannerText}>{mobileChangeError}</Text>
                </View>
              ) : null}

              {mobileChangeStep === 1 ? (
                <>
                  <Text style={styles.inputLabel}>Country Code (ISO 2-letter)</Text>
                  <TextInput
                    style={styles.input}
                    value={newMobileCountry}
                    onChangeText={setNewMobileCountry}
                    autoCapitalize="characters"
                    maxLength={2}
                    placeholder="IN"
                  />

                  <Text style={styles.inputLabel}>New Mobile Number</Text>
                  <TextInput
                    style={styles.input}
                    value={newMobileNumber}
                    onChangeText={setNewMobileNumber}
                    keyboardType="phone-pad"
                    maxLength={30}
                    placeholder="Enter new mobile number"
                  />

                  <Text style={styles.helperNote}>
                    A 6-digit OTP will be sent to your new mobile number to verify ownership.
                  </Text>
                </>
              ) : null}

              {mobileChangeStep === 2 ? (
                <>
                  <Text style={styles.helperNote}>
                    Enter the 6-digit OTP sent to{' '}
                    <Text style={{ fontFamily: 'Prompt_700Bold', color: '#0F172A' }}>
                      {formatPhoneWithCountry(newMobileCountry, newMobileNumber)}
                    </Text>
                  </Text>

                  <Text style={styles.inputLabel}>6-Digit OTP</Text>
                  <TextInput
                    style={styles.input}
                    value={mobileOtp}
                    onChangeText={(txt) =>
                      setMobileOtp(txt.replace(/[^\d]/g, '').slice(0, 6))
                    }
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                  />

                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      setMobileChangeError('');
                      setMobileChangeStep(1);
                    }}
                    style={styles.linkBtn}
                  >
                    <Text style={styles.linkBtnText}>
                      Edit new mobile number / Resend OTP
                    </Text>
                  </TouchableOpacity>
                </>
              ) : null}

              {mobileChangeStep === 3 ? (
                <>
                  <Text style={styles.helperNote}>
                    New number{' '}
                    <Text style={{ fontFamily: 'Prompt_700Bold', color: '#15803D' }}>
                      {formatPhoneWithCountry(newMobileCountry, newMobileNumber)}
                    </Text>{' '}
                    verified. Enter your current account password to confirm the change.
                  </Text>

                  <Text style={styles.inputLabel}>Current Account Password</Text>
                  <View style={styles.passwordInputRow}>
                    <TextInput
                      style={styles.passwordFlexInput}
                      value={currentAccountPassword}
                      onChangeText={setCurrentAccountPassword}
                      secureTextEntry={!showConfirmCurrentPass}
                      autoCapitalize="none"
                      maxLength={128}
                      placeholder="Enter your current password"
                    />
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setShowConfirmCurrentPass((prev) => !prev)}
                    >
                      <Text style={styles.passwordToggleText}>
                        {showConfirmCurrentPass ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : null}
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 14) + 10 },
              ]}
            >
              {mobileChangeStep === 1 ? (
                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    { marginTop: 0 },
                    mobileChangeLoading && styles.saveBtnDisabled,
                  ]}
                  onPress={handleRequestMobileChangeOtp}
                  disabled={mobileChangeLoading}
                >
                  <Text style={styles.saveBtnText}>
                    {mobileChangeLoading ? 'Sending OTP...' : 'Send OTP'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {mobileChangeStep === 2 ? (
                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    { marginTop: 0 },
                    mobileChangeLoading && styles.saveBtnDisabled,
                  ]}
                  onPress={handleVerifyMobileChangeOtp}
                  disabled={mobileChangeLoading}
                >
                  <Text style={styles.saveBtnText}>
                    {mobileChangeLoading ? 'Verifying...' : 'Verify OTP'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {mobileChangeStep === 3 ? (
                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    { marginTop: 0 },
                    mobileChangeLoading && styles.saveBtnDisabled,
                  ]}
                  onPress={handleConfirmMobileChange}
                  disabled={mobileChangeLoading}
                >
                  <Text style={styles.saveBtnText}>
                    {mobileChangeLoading ? 'Updating...' : 'Confirm Mobile Change'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DashboardSidebarDrawer
  visible={drawerOpen}
  onClose={() => setDrawerOpen(false)}
  activeKey="DashboardOverviewScreen"
  studentName={student?.fullName || 'Student Profile'}
  studentSubtitle={student?.studentIdDisplay || student?.email || ''}
  avatarSource={avatarSource}
  uploadingPhoto={uploadingPhoto}
  onChangePhoto={handlePickAndUploadPhoto}
  onSelectRoute={(routeKey) => {
    if (routeKey === 'DashboardOverviewScreen') return;
    navigation.navigate(routeKey);
  }}
  onLogout={handleLogout}
  onDeleteAccount={handleDeleteAccount}
/>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuBtn: {
    padding: 4,
  },
  brandHeaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoImg: {
    width: 150,
    height: 36,
  },
  rightSpacer: {
    width: 32,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  summaryTextWrap: {
    flex: 1,
  },
  studentName: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 17,
    color: '#0F172A',
  },
  studentIdBadge: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 12.5,
    color: '#1D4ED8',
    marginTop: 2,
  },
  studentMeta: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  cardEditText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13,
    color: '#2563EB',
  },
  sectionTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 16,
    color: '#0F172A',
  },
  sectionSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  fieldRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  fieldRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  fieldRowTextWrap: {
    flex: 1,
  },
  passwordLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  changeMobileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  changeMobileBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12,
    color: '#2563EB',
  },
  passwordToggleText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#2563EB',
  },
  fieldLabel: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 12,
    color: '#64748B',
  },
  fieldValue: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 14.5,
    color: '#0F172A',
    marginTop: 2,
  },
  fieldMuted: {
    fontFamily: 'Prompt_400Regular',
    color: '#94A3B8',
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
    maxHeight: '88%',
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 16,
    color: '#0F172A',
  },
  modalForm: {
    paddingBottom: 24,
    gap: 8,
  },
  modalFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  pwdChecklistCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    gap: 4,
    marginTop: 2,
  },
  pwdCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pwdCheckText: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  pwdCheckTextOk: {
    fontFamily: 'Prompt_500Medium',
    color: '#15803D',
  },
  currentMobileBanner: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  currentMobileBannerLabel: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 11.5,
    color: '#64748B',
  },
  currentMobileBannerValue: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#0F172A',
    marginTop: 2,
  },
  stepPillRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  stepPillDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  stepPillText: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 11,
    color: '#64748B',
  },
  stepPillTextActive: {
    fontFamily: 'Prompt_700Bold',
    color: '#2563EB',
  },
  stepPillTextDone: {
    fontFamily: 'Prompt_600SemiBold',
    color: '#15803D',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: 'Prompt_500Medium',
    fontSize: 12.5,
    color: '#DC2626',
  },
  helperNote: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#475569',
    marginTop: 2,
  },
  linkBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  linkBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#2563EB',
  },
  inputLabel: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#334155',
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  chipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  chipText: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 12,
    color: '#475569',
  },
  chipTextActive: {
    fontFamily: 'Prompt_700Bold',
    color: '#2563EB',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  passwordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  passwordFlexInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnText: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#FFFFFF',
  },
});