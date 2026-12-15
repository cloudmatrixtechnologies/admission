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

const GENDER_OPTIONS = ['male', 'female', 'other'];
const COMMUNITY_OPTIONS = ['OC', 'BC', 'MBC', 'SC', 'ST'];
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PARENT_RELATIONSHIP_OPTIONS = ['father', 'mother', 'guardian'];
const ALLOWED_PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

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
      let nextPhotoUri = asset.uri;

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

        // Backend multer enforces single field "photo" and fields: 0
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

  // Edit form state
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
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [showModalConfirmPassword, setShowModalConfirmPassword] = useState(false);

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

    const existingPass = student?.studentIdPassword || student?.password || '';
    setPassword(existingPass);
    setConfirmPassword(existingPass);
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
      },
      {
        label: 'Parent / Guardian Mobile',
        value: formatPhoneWithCountry(
          student?.guardianCountry || student?.mobileCountry || 'IN',
          student?.guardianMobile
        ),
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
        value:
          rawPassword.length > 0 ? '*'.repeat(rawPassword.length) : 'Not provided',
      },
    ];
  }, [student]);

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
    const trimmedPass = String(password || '').trim();
    const trimmedConfirm = String(confirmPassword || '').trim();

    if (trimmedPass && trimmedPass.length < 6) {
      Alert.alert('Invalid Password', 'Password must be at least 6 characters.');
      return;
    }
    if (trimmedPass && trimmedPass !== trimmedConfirm) {
      Alert.alert('Password Mismatch', 'Password and confirm password do not match.');
      return;
    }

    const effectivePassword =
      trimmedPass || student?.studentIdPassword || student?.password || '';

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
      ...(effectivePassword
        ? {
            password: effectivePassword,
            confirmPassword: trimmedConfirm || effectivePassword,
            studentIdPassword: effectivePassword,
          }
        : {}),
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
            ...(effectivePassword
              ? {
                  password: effectivePassword,
                  studentIdPassword: effectivePassword,
                }
              : {}),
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
        {/* 1. Summary Card with Student Photo Upload (`PUT /students/:studentId/photo`) */}
        <View style={styles.summaryCard}>
          <TouchableOpacity
            style={styles.avatarCircle}
            activeOpacity={0.8}
            onPress={handlePickAndUploadPhoto}
            disabled={uploadingPhoto}
            accessibilityLabel="Upload or change student photo"
          >
            {uploadingPhoto ? (
              <ActivityIndicator size="small" color="#2563EB" />
            ) : avatarSource ? (
              <Image
                source={avatarSource}
                style={styles.avatarImage}
                onError={() => setPhotoLoadError(true)}
              />
            ) : (
              <Ionicons name="person" size={28} color="#2563EB" />
            )}
            <View style={styles.avatarCameraBadge}>
              <Ionicons name="camera" size={11} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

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
              const isMissing = item.rawValue.length === 0;
              return (
                <View key={item.label} style={styles.fieldRow}>
                  <View style={styles.passwordRowHeader}>
                    <Text style={styles.fieldLabel}>{item.label}</Text>
                    {!isMissing ? (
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
                  <Text style={[styles.fieldValue, isMissing && styles.fieldMuted]}>
                    {showProfilePassword && !isMissing ? item.rawValue : item.value}
                  </Text>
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

              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.passwordInputRow}>
                <TextInput
                  style={styles.passwordFlexInput}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showModalPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowModalPassword((prev) => !prev)}
                >
                  <Text style={styles.passwordToggleText}>
                    {showModalPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Confirm Password</Text>
              <View style={styles.passwordInputRow}>
                <TextInput
                  style={styles.passwordFlexInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showModalConfirmPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowModalConfirmPassword((prev) => !prev)}
                >
                  <Text style={styles.passwordToggleText}>
                    {showModalConfirmPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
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

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="DashboardOverviewScreen"
        studentName={student?.fullName || 'Student Profile'}
        studentSubtitle={student?.studentIdDisplay || student?.email || ''}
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
  passwordRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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