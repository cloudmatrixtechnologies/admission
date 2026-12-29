import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../context/MobileAuthContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import SelectPickerModal from '../../components/common/SelectPickerModal';
import {
  API_BASE_URL,
  apiRequest,
  getAuthToken,
  USE_MOCK_AUTH,
} from '../../services/mobileApiClient';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import AccountDeletionModal from '../../components/dashboard/AccountDeletionModal';
import {
  COUNTRIES,
  getCountryByIso,
} from '../../services/countries';

const USER_STORAGE_KEY = 'admizan_mobile_user';

const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-',
  'A1+', 'A1-', 'A2+', 'A2-', 'A1B+', 'A1B-', 'A2B+',
  'A2B-', 'Bombay oh',
];

const COMMUNITIES = ['OC', 'BC', 'MBC', 'SC', 'ST', 'BCM', 'SCA'];

const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
];

const TAMIL_NADU_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kancheepuram',
  'Kanniyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupattur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar',
];

const formatDisplayDob = (isoStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '';
  const [yyyy, mm, dd] = isoStr.split('-');
  return `${dd} - ${mm} - ${yyyy}`;
};

function cleanString(val) {
  const s = String(val ?? '').trim();
  return s.length > 0 ? s : undefined;
}

function parseOptionalNumber(val, { integer = false } = {}) {
  const s = String(val ?? '').replace(/,/g, '').trim();
  if (!s) return undefined;
  const n = integer ? parseInt(s, 10) : Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function StudentAvatar({ studentId, refreshKey }) {
  const [photoUri, setPhotoUri] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (USE_MOCK_AUTH || !studentId) {
      setPhotoUri('');
      return;
    }

    let active = true;
    setFailed(false);
    const url = `${API_BASE_URL}/students/${studentId}/photo?t=${refreshKey || ''}`;

    (async () => {
      try {
        const token = await getAuthToken().catch(() => '');
        const res = await fetch(url, {
          method: 'GET',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        });

        if (!active) return;

        if (!res.ok) {
          setPhotoUri('');
          setFailed(true);
          return;
        }

        // Case 1: Backend redirected (302) to a signed S3 URL
        if (res.url && res.url !== url) {
          setPhotoUri(res.url);
          return;
        }

        const ct = String(res.headers.get('content-type') || '').toLowerCase();

        // Case 2: Backend returned JSON with a URL
        if (ct.includes('application/json')) {
          const json = await res.json().catch(() => ({}));
          const remoteUrl =
            json?.url || json?.photoUrl || json?.signedUrl || json?.data?.url || '';
          if (remoteUrl) {
            setPhotoUri(remoteUrl);
          } else {
            setFailed(true);
          }
          return;
        }

        // Case 3: Backend streamed raw image bytes
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          if (!active || typeof reader.result !== 'string') return;
          setPhotoUri(reader.result);
        };
        reader.onerror = () => {
          if (active) setFailed(true);
        };
        reader.readAsDataURL(blob);
      } catch {
        if (active) setFailed(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [studentId, refreshKey]);

  return (
    <View style={styles.childAvatar}>
      {photoUri && !failed ? (
        <Image
          source={{ uri: photoUri }}
          style={styles.childAvatarImg}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Ionicons name="person" size={22} color="#2563EB" />
      )}
    </View>
  );
}

export default function ParentDashboardScreen({ navigation, route }) {
  const [showChildDobPicker, setShowChildDobPicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null); // 'gender' | 'community' | 'bloodGroup' | 'district' | null

  const {
    user,
    setUser,
    logout,
    signOut,
    recordMeaningfulActivity,
    showSessionWarning,
  } = useMobileAuth();

  const insets = useSafeAreaInsets();

  const handleModalActivity = useCallback(() => {
    if (!showSessionWarning) {
      recordMeaningfulActivity?.();
    }
    return false; // never block child buttons, scrolls, or inputs
  }, [showSessionWarning, recordMeaningfulActivity]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(false);
  const [photoRefreshKey, setPhotoRefreshKey] = useState(0);

  // =========================================================================
  // FAMILY DETAILS STATE (GET / PUT /students/:studentId/family)
  // =========================================================================
  const [family, setFamily] = useState(null);
  const [familyModalVisible, setFamilyModalVisible] = useState(false);
  const [savingFamily, setSavingFamily] = useState(false);
  const [familyError, setFamilyError] = useState('');

  // Father
  const [fatherName, setFatherName] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [fatherEducation, setFatherEducation] = useState('');
  const [fatherIncome, setFatherIncome] = useState('');
  // Mother
  const [motherName, setMotherName] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [motherEducation, setMotherEducation] = useState('');
  const [motherIncome, setMotherIncome] = useState('');
  // Guardian
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelationship, setGuardianRelationship] = useState('');
  const [guardianOccupation, setGuardianOccupation] = useState('');
  // Household
  const [annualFamilyIncome, setAnnualFamilyIncome] = useState('');
  const [totalFamilyMembers, setTotalFamilyMembers] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // =========================================================================
  // FLOW 1: Add New Student Profile (POST /auth/otp/* + POST /students)
  // =========================================================================
  const [addChildModalVisible, setAddChildModalVisible] = useState(false);
  const [childFullName, setChildFullName] = useState('');
  const [childEmail, setChildEmail] = useState('');
  const [childDob, setChildDob] = useState('');
  const [childMobile, setChildMobile] = useState('');
  const [childMobileCountry, setChildMobileCountry] = useState('IN');
  const [childOtp, setChildOtp] = useState('');
  const [childOtpSent, setChildOtpSent] = useState(false);
  const [childVerificationToken, setChildVerificationToken] = useState('');
  const [sendingChildOtp, setSendingChildOtp] = useState(false);
  const [verifyingChildOtp, setVerifyingChildOtp] = useState(false);
  const [childGender, setChildGender] = useState('');
  const [childCommunity, setChildCommunity] = useState('');
  const [childBloodGroup, setChildBloodGroup] = useState('');
  const [childMotherTongue, setChildMotherTongue] = useState('');
  const [childReligion, setChildReligion] = useState('');
  const [childCaste, setChildCaste] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [addChildError, setAddChildError] = useState('');

  const handleChildDobChange = (_, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowChildDobPicker(false);
    }
    if (!selectedDate) return;
    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const dd = String(selectedDate.getDate()).padStart(2, '0');
    setChildDob(`${yyyy}-${mm}-${dd}`); // keeps YYYY-MM-DD for your backend
  };

  // =========================================================================
  // FLOW 2: Set/Change Existing Student Login Mobile
  // (POST /students/:studentId/login-mobile/request|verify|confirm)
  // =========================================================================
  const [loginMobileModalVisible, setLoginMobileModalVisible] = useState(false);
  const [targetStudent, setTargetStudent] = useState(null);
  const [setupMobile, setSetupMobile] = useState('');
  const [setupMobileCountry, setSetupMobileCountry] = useState('IN');
  const [setupOtp, setSetupOtp] = useState('');
  const [setupOtpSent, setSetupOtpSent] = useState(false);
  const [setupVerificationToken, setSetupVerificationToken] = useState('');
  const [setupParentPassword, setSetupParentPassword] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [sendingSetupOtp, setSendingSetupOtp] = useState(false);
  const [verifyingSetupOtp, setVerifyingSetupOtp] = useState(false);
  const [confirmingSetup, setConfirmingSetup] = useState(false);
  const [setupError, setSetupError] = useState('');

  // Country picker state (shared by Flow 1 & Flow 2)
  const [countryPickerTarget, setCountryPickerTarget] = useState(null); // 'child' | 'setup' | null
  const [countrySearch, setCountrySearch] = useState('');

  const selectedChildCountry = useMemo(
    () => getCountryByIso(childMobileCountry),
    [childMobileCountry]
  );

  const selectedSetupCountry = useMemo(
    () => getCountryByIso(setupMobileCountry),
    [setupMobileCountry]
  );

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.dialCode || '').toLowerCase().includes(q) ||
        String(c.iso || '').toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const handlePickCountry = (item) => {
    if (countryPickerTarget === 'child') {
      setChildMobileCountry(item.iso);
      setChildOtpSent(false);
      setChildVerificationToken('');
      setChildMobile((prev) => prev.replace(/\D/g, '').slice(0, item.maxLen || 15));
    } else if (countryPickerTarget === 'setup') {
      setSetupMobileCountry(item.iso);
      setSetupOtpSent(false);
      setSetupVerificationToken('');
      setSetupMobile((prev) => prev.replace(/\D/g, '').slice(0, item.maxLen || 15));
    }
    setCountryPickerTarget(null);
    setCountrySearch('');
  };

  const activeStudentId =
    user?.studentProfileId || user?.student?.id || user?.student?._id || '';

  const familyStudentId = useMemo(() => {
    const first = children?.[0];
    return String(first?.id || first?._id || activeStudentId || '').trim();
  }, [children, activeStudentId]);

  const parentRelationship = useMemo(
    () =>
      children?.[0]?.parentRelationship ||
      user?.student?.parentRelationship ||
      user?.parentRelationship ||
      'father',
    [children, user]
  );

  const loadFamily = useCallback(async (studentMongoId) => {
    if (USE_MOCK_AUTH || !studentMongoId) {
      return;
    }
    try {
      const res = await apiRequest(`/students/${studentMongoId}/family`);
      setFamily(res?.family || null);
    } catch {
      // Keep existing state if family isn't created yet
    }
  }, []);

  const loadChildren = useCallback(async () => {
    if (USE_MOCK_AUTH || !user) {
      setChildren([]);
      setFamily(null);
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/students');
      const list = Array.isArray(res?.students) ? res.students : [];
      setChildren(list);

      const firstId = String(list?.[0]?.id || list?.[0]?._id || '').trim();
      if (firstId) {
        await loadFamily(firstId);
      } else {
        setFamily(null);
      }
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, [user, loadFamily]);

  useFocusEffect(
    useCallback(() => {
      setPhotoRefreshKey(Date.now());
      loadChildren();
    }, [loadChildren])
  );

  const handleSelectChild = async (child) => {
    const childMongoId = String(child?.id || child?._id || '').trim();
    if (!childMongoId) return;

    const updatedUser = {
      ...(user || {}),
      studentProfileId: childMongoId,
      studentIdDisplay: child?.studentId || childMongoId,
      student: {
        ...child,
        id: childMongoId,
      },
    };

    setUser?.(updatedUser);
    await AsyncStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(updatedUser)
    ).catch(() => {});

    navigation.navigate('DashboardOverviewScreen');
  };

  // -------------------------
  // Family Details Handlers
  // -------------------------
  const openEditFamilyModal = () => {
    if (!familyStudentId) {
      Alert.alert(
        'Add a Student First',
        'Please add at least one student profile before editing family details.'
      );
      return;
    }

    const pendingAddr = route?.params?.pendingFamilyAddress;

    setFatherName(family?.father?.fullName || '');
    setFatherOccupation(family?.father?.occupation || '');
    setFatherEducation(family?.father?.education || '');
    setFatherIncome(
      family?.father?.annualIncome != null
        ? String(family.father.annualIncome)
        : ''
    );

    setMotherName(family?.mother?.fullName || '');
    setMotherOccupation(family?.mother?.occupation || '');
    setMotherEducation(family?.mother?.education || '');
    setMotherIncome(
      family?.mother?.annualIncome != null
        ? String(family.mother.annualIncome)
        : ''
    );

    setGuardianName(family?.guardian?.fullName || '');
    setGuardianRelationship(family?.guardian?.relationship || '');
    setGuardianOccupation(family?.guardian?.occupation || '');

    setAnnualFamilyIncome(
      family?.annualFamilyIncome != null
        ? String(family.annualFamilyIncome)
        : ''
    );
    setTotalFamilyMembers(
      family?.totalFamilyMembers != null
        ? String(family.totalFamilyMembers)
        : ''
    );
    setResidentialAddress(
      family?.residentialAddress || pendingAddr?.residentialAddress || ''
    );
    setDistrict(family?.district || pendingAddr?.district || '');
    setStateName(family?.state || pendingAddr?.state || '');
    setPincode(family?.pincode || pendingAddr?.pincode || '');

    setFamilyError('');
    setFamilyModalVisible(true);
  };

  const handleSaveFamily = async () => {
    if (!familyStudentId) {
      setFamilyError('No linked student found for this parent account.');
      return;
    }

    const fatherPayload = {
      ...(cleanString(fatherName) ? { fullName: cleanString(fatherName) } : {}),
      ...(cleanString(fatherOccupation)
        ? { occupation: cleanString(fatherOccupation) }
        : {}),
      ...(cleanString(fatherEducation)
        ? { education: cleanString(fatherEducation) }
        : {}),
      ...(parseOptionalNumber(fatherIncome) !== undefined
        ? { annualIncome: parseOptionalNumber(fatherIncome) }
        : {}),
    };

    const motherPayload = {
      ...(cleanString(motherName) ? { fullName: cleanString(motherName) } : {}),
      ...(cleanString(motherOccupation)
        ? { occupation: cleanString(motherOccupation) }
        : {}),
      ...(cleanString(motherEducation)
        ? { education: cleanString(motherEducation) }
        : {}),
      ...(parseOptionalNumber(motherIncome) !== undefined
        ? { annualIncome: parseOptionalNumber(motherIncome) }
        : {}),
    };

    const guardianPayload = {
      ...(cleanString(guardianName)
        ? { fullName: cleanString(guardianName) }
        : {}),
      ...(cleanString(guardianRelationship)
        ? { relationship: cleanString(guardianRelationship) }
        : {}),
      ...(cleanString(guardianOccupation)
        ? { occupation: cleanString(guardianOccupation) }
        : {}),
    };

    const parsedMembers = parseOptionalNumber(totalFamilyMembers, {
      integer: true,
    });
    const parsedHouseholdIncome = parseOptionalNumber(annualFamilyIncome);

    const payload = {
      ...(Object.keys(fatherPayload).length > 0
        ? { father: fatherPayload }
        : {}),
      ...(Object.keys(motherPayload).length > 0
        ? { mother: motherPayload }
        : {}),
      ...(Object.keys(guardianPayload).length > 0
        ? { guardian: guardianPayload }
        : {}),
      ...(parsedHouseholdIncome !== undefined
        ? { annualFamilyIncome: parsedHouseholdIncome }
        : {}),
      ...(parsedMembers !== undefined
        ? { totalFamilyMembers: parsedMembers }
        : {}),
      ...(cleanString(residentialAddress)
        ? { residentialAddress: cleanString(residentialAddress) }
        : {}),
      ...(cleanString(district) ? { district: cleanString(district) } : {}),
      ...(cleanString(stateName) ? { state: cleanString(stateName) } : {}),
      ...(cleanString(pincode) ? { pincode: cleanString(pincode) } : {}),
    };

    if (Object.keys(payload).length === 0) {
      setFamilyError('Please enter at least one family detail to save.');
      return;
    }

    setSavingFamily(true);
    setFamilyError('');
    try {
      if (!USE_MOCK_AUTH) {
        const res = await apiRequest(`/students/${familyStudentId}/family`, {
          method: 'PUT',
          body: payload,
        });
        setFamily(res?.family || null);
      } else {
        setFamily({ ...(family || {}), ...payload });
      }

      setFamilyModalVisible(false);
      Alert.alert('Saved', 'Family details updated successfully.');
    } catch (err) {
      const firstIssue =
        Array.isArray(err?.errors) && err.errors[0]?.message
          ? `\n${err.errors[0].field}: ${err.errors[0].message}`
          : '';
      setFamilyError(
        `${err?.message || 'Unable to save family details.'}${firstIssue}`
      );
    } finally {
      setSavingFamily(false);
    }
  };

  // -------------------------
  // Flow 1 Handlers
  // -------------------------
  const openAddChildFlow = () => {
    setAddChildError('');
    setAddChildModalVisible(true);
  };

  const resetAddChildForm = () => {
    setChildFullName('');
    setChildEmail('');
    setChildDob('');
    setChildMobile('');
    setChildMobileCountry('IN');
    setChildOtp('');
    setChildOtpSent(false);
    setChildVerificationToken('');
    setChildGender('');
    setChildCommunity('');
    setChildBloodGroup('');
    setChildMotherTongue('');
    setChildReligion('');
    setChildCaste('');
    setAddChildError('');
  };

  const handleSendChildOtp = async () => {
    const cleanMobile = childMobile.replace(/\D/g, '').trim();
    if (cleanMobile.length < 10) {
      setAddChildError('Enter a valid student mobile number first.');
      return;
    }

    setSendingChildOtp(true);
    setAddChildError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest('/auth/otp/request', {
          method: 'POST',
          body: {
            mobileNumber: cleanMobile,
            mobileCountry: childMobileCountry,
            purpose: 'registration',
          },
        });
      }
      setChildOtpSent(true);
    } catch (err) {
      setAddChildError(err?.message || 'Failed to send OTP.');
    } finally {
      setSendingChildOtp(false);
    }
  };

  const handleVerifyChildOtp = async () => {
    const cleanMobile = childMobile.replace(/\D/g, '').trim();
    const cleanOtp = childOtp.replace(/\D/g, '').trim();
    if (cleanOtp.length !== 6) {
      setAddChildError('Enter the 6-digit OTP.');
      return;
    }

    setVerifyingChildOtp(true);
    setAddChildError('');
    try {
      if (USE_MOCK_AUTH) {
        setChildVerificationToken('a'.repeat(43));
      } else {
        const res = await apiRequest('/auth/otp/verify', {
          method: 'POST',
          body: {
            mobileNumber: cleanMobile,
            mobileCountry: childMobileCountry,
            purpose: 'registration',
            otp: cleanOtp,
          },
        });
        setChildVerificationToken(String(res?.verificationToken || ''));
      }
    } catch (err) {
      setAddChildError(err?.message || 'Invalid or expired OTP.');
    } finally {
      setVerifyingChildOtp(false);
    }
  };

  const handleSubmitAddChild = async () => {
    const cleanName = childFullName.trim();
    const cleanEmail = childEmail.trim().toLowerCase();
    const cleanDob = childDob.trim();
    const cleanMobile = childMobile.replace(/\D/g, '').trim();

    if (!cleanName) {
      setAddChildError('Student full name is required.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAddChildError('A valid email address is required.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      setAddChildError('Date of birth must be in YYYY-MM-DD format.');
      return;
    }
    if (cleanMobile && !childVerificationToken) {
      setAddChildError('Please verify the student mobile number using OTP.');
      return;
    }

    const payload = {
      parentRelationship,
      fullName: cleanName,
      email: cleanEmail,
      dateOfBirth: cleanDob,
      ...(childGender ? { gender: childGender } : {}),
      ...(childCommunity ? { community: childCommunity } : {}),
      ...(childBloodGroup ? { bloodGroup: childBloodGroup } : {}),
      ...(cleanMobile
        ? {
            mobileNumber: cleanMobile,
            mobileCountry: childMobileCountry,
            mobileVerificationToken: childVerificationToken,
          }
        : {}),
      ...(childMotherTongue.trim()
        ? { motherTongue: childMotherTongue.trim() }
        : {}),
      ...(childReligion.trim() ? { religion: childReligion.trim() } : {}),
      ...(childCaste.trim() ? { caste: childCaste.trim() } : {}),
    };

    setAddingChild(true);
    setAddChildError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest('/students', {
          method: 'POST',
          body: payload,
        });
      }

      setAddChildModalVisible(false);
      resetAddChildForm();
      await loadChildren();
      Alert.alert(
        'Student Added',
        'The new student profile has been linked to your account.'
      );
    } catch (err) {
      const firstIssue =
        Array.isArray(err?.errors) && err.errors[0]?.message
          ? `\n${err.errors[0].field}: ${err.errors[0].message}`
          : '';
      setAddChildError(
        `${err?.message || 'Unable to add student.'}${firstIssue}`
      );
    } finally {
      setAddingChild(false);
    }
  };

  // -------------------------
  // Flow 2 Handlers
  // -------------------------
  const openLoginMobileSetup = (child) => {
    setTargetStudent(child);
    setSetupMobile('');
    setSetupMobileCountry('IN');
    setSetupOtp('');
    setSetupOtpSent(false);
    setSetupVerificationToken('');
    setSetupParentPassword('');
    setShowSetupPassword(false);
    setSetupError('');
    setLoginMobileModalVisible(true);
  };

  const closeLoginMobileSetup = () => {
    setLoginMobileModalVisible(false);
    setTargetStudent(null);
    setSetupMobile('');
    setSetupMobileCountry('IN');
    setSetupOtp('');
    setSetupOtpSent(false);
    setSetupVerificationToken('');
    setSetupParentPassword('');
    setSetupError('');
  };

  const handleRequestSetupOtp = async () => {
    const studentMongoId = String(
      targetStudent?.id || targetStudent?._id || ''
    ).trim();
    const cleanMobile = setupMobile.replace(/\D/g, '').trim();

    if (!studentMongoId) {
      setSetupError('Student profile not found.');
      return;
    }
    if (cleanMobile.length < 10) {
      setSetupError('Enter a valid student mobile number.');
      return;
    }

    setSendingSetupOtp(true);
    setSetupError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(`/students/${studentMongoId}/login-mobile/request`, {
          method: 'POST',
          body: {
            mobileNumber: cleanMobile,
            mobileCountry: setupMobileCountry,
          },
        });
      }
      setSetupOtpSent(true);
    } catch (err) {
      setSetupError(err?.message || 'Failed to send OTP.');
    } finally {
      setSendingSetupOtp(false);
    }
  };

  const handleVerifySetupOtp = async () => {
    const studentMongoId = String(
      targetStudent?.id || targetStudent?._id || ''
    ).trim();
    const cleanMobile = setupMobile.replace(/\D/g, '').trim();
    const cleanOtp = setupOtp.replace(/\D/g, '').trim();

    if (cleanOtp.length !== 6) {
      setSetupError('Enter the 6-digit OTP.');
      return;
    }

    setVerifyingSetupOtp(true);
    setSetupError('');
    try {
      if (USE_MOCK_AUTH) {
        setSetupVerificationToken('b'.repeat(43));
      } else {
        const res = await apiRequest(
          `/students/${studentMongoId}/login-mobile/verify`,
          {
            method: 'POST',
            body: {
              mobileNumber: cleanMobile,
              mobileCountry: setupMobileCountry,
              otp: cleanOtp,
            },
          }
        );
        setSetupVerificationToken(String(res?.verificationToken || ''));
      }
    } catch (err) {
      setSetupError(err?.message || 'Invalid or expired OTP.');
    } finally {
      setVerifyingSetupOtp(false);
    }
  };

  const handleConfirmSetup = async () => {
    const studentMongoId = String(
      targetStudent?.id || targetStudent?._id || ''
    ).trim();
    const cleanMobile = setupMobile.replace(/\D/g, '').trim();

    if (!setupVerificationToken) {
      setSetupError('Verify the student mobile OTP first.');
      return;
    }
    if (!setupParentPassword.trim()) {
      setSetupError('Enter your parent account current password.');
      return;
    }

    setConfirmingSetup(true);
    setSetupError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest(`/students/${studentMongoId}/login-mobile/confirm`, {
          method: 'POST',
          body: {
            mobileNumber: cleanMobile,
            mobileCountry: setupMobileCountry,
            verificationToken: setupVerificationToken,
            currentPassword: setupParentPassword,
          },
        });
      }

      closeLoginMobileSetup();
      await loadChildren();
      Alert.alert(
        'Student Mobile Saved',
        'Student login mobile has been configured successfully.'
      );
    } catch (err) {
      setSetupError(
        err?.message || 'Could not confirm student login mobile setup.'
      );
    } finally {
      setConfirmingSetup(false);
    }
  };

  const handleLogout = async () => {
    try {
      await (logout || signOut)?.();
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  const handleDeleteAccount = () => setDeleteModalVisible(true);

  const formattedRelationship =
    parentRelationship.charAt(0).toUpperCase() + parentRelationship.slice(1);

  const addressSummary = [
    family?.residentialAddress,
    family?.district,
    family?.state,
    family?.pincode,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setDrawerOpen(true)}
        >
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Parent Dashboard</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAddChildFlow}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Parent Account & Shared Family Details Card */}
        <View style={styles.parentCard}>
          <View style={styles.parentCardHeader}>
            <View style={styles.parentAvatar}>
              <Ionicons name="shield-checkmark" size={22} color="#1D4ED8" />
            </View>
            <View style={styles.parentHeaderInfo}>
              <Text style={styles.parentName} numberOfLines={1}>
                {user?.fullName || 'Parent Account'}
              </Text>
              <Text style={styles.parentRoleBadge}>
                {formattedRelationship} Account
              </Text>
            </View>
            <TouchableOpacity
              style={styles.editFamilyBtn}
              onPress={openEditFamilyModal}
            >
              <Ionicons name="create-outline" size={14} color="#1D4ED8" />
              <Text style={styles.editFamilyBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Registered Mobile</Text>
              <Text style={styles.detailValue}>
                {user?.mobileNumber
                  ? `${user?.mobileCountry || 'IN'} ${user.mobileNumber}`
                  : 'Not provided'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Linked Students</Text>
              <Text style={styles.detailValue}>{children.length}</Text>
            </View>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Father</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {family?.father?.fullName || 'Not provided'}
              </Text>
              {family?.father?.occupation ? (
                <Text style={styles.detailSub}>{family.father.occupation}</Text>
              ) : null}
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Mother</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {family?.mother?.fullName || 'Not provided'}
              </Text>
              {family?.mother?.occupation ? (
                <Text style={styles.detailSub}>{family.mother.occupation}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Annual Family Income</Text>
              <Text style={styles.detailValue}>
                {family?.annualFamilyIncome != null
                  ? `₹ ${Number(family.annualFamilyIncome).toLocaleString('en-IN')}`
                  : 'Not provided'}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Family Members</Text>
              <Text style={styles.detailValue}>
                {family?.totalFamilyMembers ?? 'Not provided'}
              </Text>
            </View>
          </View>

          {addressSummary ? (
            <View style={styles.addressRow}>
              <Text style={styles.detailLabel}>Residential Address</Text>
              <Text style={styles.detailValue}>{addressSummary}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Linked Students</Text>
        <Text style={styles.sectionSub}>
          Select a student profile to view or update their details, marks, and documents.
        </Text>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : children.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={32} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No students linked yet</Text>
            <Text style={styles.emptySub}>
              Tap + Add to create and link a student profile under your parent account.
            </Text>
          </View>
        ) : (
          children.map((child) => {
            const childId = String(child?.id || child?._id || '');
            const isActive = childId && childId === activeStudentId;
            const hasStudentMobile = Boolean(
              child?.studentMobile || child?.studentAccount?.mobileNumber
            );
            return (
              <View
                key={childId}
                style={[styles.childCard, isActive && styles.childCardActive]}
              >
                <TouchableOpacity
                  style={styles.childMainRow}
                  activeOpacity={0.85}
                  onPress={() => handleSelectChild(child)}
                >
                  <StudentAvatar studentId={childId} refreshKey={photoRefreshKey} />
                  <View style={styles.childInfo}>
                    <Text style={styles.childName} numberOfLines={1}>
                      {child?.fullName || 'Student Profile'}
                    </Text>
                    <Text style={styles.childMeta} numberOfLines={1}>
                      ID: {child?.studentId || childId}
                    </Text>
                    {child?.email ? (
                      <Text style={styles.childMeta} numberOfLines={1}>
                        {child.email}
                      </Text>
                    ) : null}
                  </View>
                  {isActive ? (
                    <View style={styles.activePill}>
                      <Text style={styles.activePillText}>Active</Text>
                    </View>
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#64748B"
                    />
                  )}
                </TouchableOpacity>

                <View style={styles.childActionBar}>
                  <Text style={styles.childMobileStatus} numberOfLines={1}>
                    Login Mobile:{' '}
                    {hasStudentMobile
                      ? child?.studentMobile ||
                        child?.studentAccount?.mobileNumber
                      : 'Not set'}
                  </Text>
                  <TouchableOpacity
                    style={styles.setupMobileBtn}
                    onPress={() => openLoginMobileSetup(child)}
                  >
                    <Ionicons
                      name="phone-portrait-outline"
                      size={14}
                      color="#1D4ED8"
                    />
                    <Text style={styles.setupMobileBtnText}>
                      {hasStudentMobile ? 'Change Mobile' : 'Set Mobile'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ================================================================= */}
      {/* MODAL 0: Edit Family Details (PUT /students/:studentId/family)    */}
      {/* ================================================================= */}
      <Modal
        visible={familyModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setFamilyModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalCard,
              {
                maxHeight: '90%',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
            onStartShouldSetResponderCapture={handleModalActivity}
            onMoveShouldSetResponderCapture={handleModalActivity}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Family Details</Text>
              <TouchableOpacity onPress={() => setFamilyModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: Math.max(insets.bottom, 24) + 16,
              }}
            >
              {familyError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{familyError}</Text>
                </View>
              ) : null}

              <Text style={styles.groupHeading}>Father Details</Text>
              <Text style={styles.modalSub}>Full Name</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Father's full name"
                placeholderTextColor="#94A3B8"
                value={fatherName}
                onChangeText={setFatherName}
              />
              <Text style={styles.modalSub}>Occupation</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Occupation"
                placeholderTextColor="#94A3B8"
                value={fatherOccupation}
                onChangeText={setFatherOccupation}
              />
              <Text style={styles.modalSub}>Education</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Highest qualification"
                placeholderTextColor="#94A3B8"
                value={fatherEducation}
                onChangeText={setFatherEducation}
              />
              <Text style={styles.modalSub}>Annual Income (₹)</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. 500000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={fatherIncome}
                onChangeText={setFatherIncome}
              />

              <Text style={styles.groupHeading}>Mother Details</Text>
              <Text style={styles.modalSub}>Full Name</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Mother's full name"
                placeholderTextColor="#94A3B8"
                value={motherName}
                onChangeText={setMotherName}
              />
              <Text style={styles.modalSub}>Occupation</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Occupation"
                placeholderTextColor="#94A3B8"
                value={motherOccupation}
                onChangeText={setMotherOccupation}
              />
              <Text style={styles.modalSub}>Education</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Highest qualification"
                placeholderTextColor="#94A3B8"
                value={motherEducation}
                onChangeText={setMotherEducation}
              />
              <Text style={styles.modalSub}>Annual Income (₹)</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. 300000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={motherIncome}
                onChangeText={setMotherIncome}
              />

              <Text style={styles.groupHeading}>Guardian Details (Optional)</Text>
              <Text style={styles.modalSub}>Full Name</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Guardian's full name"
                placeholderTextColor="#94A3B8"
                value={guardianName}
                onChangeText={setGuardianName}
              />
              <Text style={styles.modalSub}>Relationship</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. Uncle, Aunt"
                placeholderTextColor="#94A3B8"
                value={guardianRelationship}
                onChangeText={setGuardianRelationship}
              />
              <Text style={styles.modalSub}>Occupation</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Occupation"
                placeholderTextColor="#94A3B8"
                value={guardianOccupation}
                onChangeText={setGuardianOccupation}
              />

              <Text style={styles.groupHeading}>Household Details</Text>
              <Text style={styles.modalSub}>Annual Family Income (₹)</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. 800000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={annualFamilyIncome}
                onChangeText={setAnnualFamilyIncome}
              />
              <Text style={styles.modalSub}>Total Family Members</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. 4"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                value={totalFamilyMembers}
                onChangeText={setTotalFamilyMembers}
              />
              <Text style={styles.modalSub}>Residential Address</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Street, area, landmark"
                placeholderTextColor="#94A3B8"
                value={residentialAddress}
                onChangeText={setResidentialAddress}
              />
              <Text style={styles.modalSub}>District</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.dropdownBox}
                onPress={() => setPickerTarget('district')}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !district && styles.dropdownPlaceholder,
                  ]}
                >
                  {district || 'Select district'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#475569" />
              </TouchableOpacity>
              <Text style={styles.modalSub}>State</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. Tamil Nadu"
                placeholderTextColor="#94A3B8"
                value={stateName}
                onChangeText={setStateName}
              />
              <Text style={styles.modalSub}>Pincode</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. 636001"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                maxLength={10}
                value={pincode}
                onChangeText={setPincode}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, savingFamily && styles.btnDisabled]}
                onPress={handleSaveFamily}
                disabled={savingFamily}
              >
                {savingFamily ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Save Family Details</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ================================================================= */}
      {/* MODAL 1: Add New Student Profile                                  */}
      {/* ================================================================= */}
      <Modal
        visible={addChildModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAddChildModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalCard,
              {
                maxHeight: '88%',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
            onStartShouldSetResponderCapture={handleModalActivity}
            onMoveShouldSetResponderCapture={handleModalActivity}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Student Profile</Text>
              <TouchableOpacity onPress={() => setAddChildModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: Math.max(insets.bottom, 24) + 16,
              }}
            >
              {addChildError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{addChildError}</Text>
                </View>
              ) : null}

              <Text style={styles.modalSub}>Full Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Student full name"
                placeholderTextColor="#94A3B8"
                value={childFullName}
                onChangeText={setChildFullName}
              />

              <Text style={styles.modalSub}>Date of Birth *</Text>
              {Platform.OS === 'web' ? (
                <TextInput
                  style={styles.formInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#94A3B8"
                  value={childDob}
                  onChangeText={setChildDob}
                />
              ) : (
                <>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.dropdownBox}
                    onPress={() => setShowChildDobPicker(true)}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        !childDob && styles.dropdownPlaceholder,
                      ]}
                    >
                      {childDob ? formatDisplayDob(childDob) : 'dd - mm - yyyy'}
                    </Text>
                    <Ionicons name="calendar-outline" size={20} color="#2563EB" />
                  </TouchableOpacity>

                  {showChildDobPicker && (
                    <DateTimePicker
                      value={
                        /^\d{4}-\d{2}-\d{2}$/.test(childDob)
                          ? new Date(`${childDob}T00:00:00`)
                          : new Date()
                      }
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      maximumDate={new Date()}
                      onValueChange={handleChildDobChange}
                      onDismiss={() => setShowChildDobPicker(false)}
                    />
                  )}
                </>
              )}

              <Text style={styles.modalSub}>Email Address *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="student@example.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={childEmail}
                onChangeText={setChildEmail}
              />

              <Text style={styles.modalSub}>
                Student Mobile Number (Optional)
              </Text>
              <View style={styles.passwordRow}>
                <TouchableOpacity
                  style={styles.countryToggleBtn}
                  onPress={() => setCountryPickerTarget('child')}
                  disabled={Boolean(childVerificationToken)}
                >
                  <Text style={styles.countryToggleText}>
                    {selectedChildCountry.dialCode}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color="#475569" />
                </TouchableOpacity>
                <View style={styles.countryDivider} />
                <TextInput
                  style={styles.passwordInput}
                  placeholder={selectedChildCountry.placeholder || 'Student mobile number'}
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  maxLength={selectedChildCountry.maxLen || 15}
                  value={childMobile}
                  onChangeText={(txt) => {
                    setChildMobile(txt.replace(/\D/g, ''));
                    setChildOtpSent(false);
                    setChildVerificationToken('');
                  }}
                />
                <TouchableOpacity
                  onPress={handleSendChildOtp}
                  disabled={sendingChildOtp || Boolean(childVerificationToken)}
                >
                  <Text style={styles.toggleText}>
                    {childVerificationToken
                      ? 'Verified'
                      : sendingChildOtp
                        ? 'Sending...'
                        : childOtpSent
                          ? 'Resend'
                          : 'Send OTP'}
                  </Text>
                </TouchableOpacity>
              </View>

              {childOtpSent && !childVerificationToken ? (
                <View
                  style={[styles.passwordRow, { marginTop: 8, marginBottom: 10 }]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={childOtp}
                    onChangeText={(txt) =>
                      setChildOtp(txt.replace(/\D/g, '').slice(0, 6))
                    }
                  />
                  <TouchableOpacity
                    onPress={handleVerifyChildOtp}
                    disabled={verifyingChildOtp}
                  >
                    <Text style={styles.toggleText}>
                      {verifyingChildOtp ? 'Checking...' : 'Verify'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ height: 10 }} />
              )}

              <Text style={styles.modalSub}>Gender</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.dropdownBox}
                onPress={() => setPickerTarget('gender')}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !childGender && styles.dropdownPlaceholder,
                  ]}
                >
                  {GENDER_OPTIONS.find((g) => g.value === childGender)?.label ||
                    'Select gender'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#475569" />
              </TouchableOpacity>

              <Text style={styles.modalSub}>Community</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.dropdownBox}
                onPress={() => setPickerTarget('community')}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !childCommunity && styles.dropdownPlaceholder,
                  ]}
                >
                  {childCommunity || 'Select community'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#475569" />
              </TouchableOpacity>

              <Text style={styles.modalSub}>Blood Group</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.dropdownBox}
                onPress={() => setPickerTarget('bloodGroup')}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !childBloodGroup && styles.dropdownPlaceholder,
                  ]}
                >
                  {childBloodGroup || 'Select blood group'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#475569" />
              </TouchableOpacity>

              <Text style={styles.modalSub}>Mother Tongue</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Tamil"
                placeholderTextColor="#94A3B8"
                value={childMotherTongue}
                onChangeText={setChildMotherTongue}
              />

              <Text style={styles.modalSub}>Religion</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Religion"
                placeholderTextColor="#94A3B8"
                value={childReligion}
                onChangeText={setChildReligion}
              />

              <Text style={styles.modalSub}>Caste</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Caste"
                placeholderTextColor="#94A3B8"
                value={childCaste}
                onChangeText={setChildCaste}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, addingChild && styles.btnDisabled]}
                onPress={handleSubmitAddChild}
                disabled={addingChild}
              >
                {addingChild ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Add Student</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ================================================================= */}
      {/* MODAL 2: Set/Change Existing Student Login Mobile                 */}
      {/* ================================================================= */}
      <Modal
        visible={loginMobileModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeLoginMobileSetup}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
            onStartShouldSetResponderCapture={handleModalActivity}
            onMoveShouldSetResponderCapture={handleModalActivity}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Student Login Mobile</Text>
              <TouchableOpacity onPress={closeLoginMobileSetup}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              {targetStudent?.fullName || 'Student'} — verify the student mobile
              OTP, then confirm with your parent password.
            </Text>

            {setupError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{setupError}</Text>
              </View>
            ) : null}

            <Text style={styles.modalSub}>Student Mobile Number</Text>
            <View style={styles.passwordRow}>
              <TouchableOpacity
                style={styles.countryToggleBtn}
                onPress={() => setCountryPickerTarget('setup')}
                disabled={Boolean(setupVerificationToken)}
              >
                <Text style={styles.countryToggleText}>
                  {selectedSetupCountry.dialCode}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#475569" />
              </TouchableOpacity>
              <View style={styles.countryDivider} />
              <TextInput
                style={styles.passwordInput}
                placeholder={
                  selectedSetupCountry.placeholder || 'Student mobile number'
                }
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={selectedSetupCountry.maxLen || 15}
                value={setupMobile}
                onChangeText={(txt) => {
                  setSetupMobile(txt.replace(/\D/g, ''));
                  setSetupOtpSent(false);
                  setSetupVerificationToken('');
                }}
              />
              <TouchableOpacity
                onPress={handleRequestSetupOtp}
                disabled={sendingSetupOtp || Boolean(setupVerificationToken)}
              >
                <Text style={styles.toggleText}>
                  {setupVerificationToken
                    ? 'Verified'
                    : sendingSetupOtp
                      ? 'Sending...'
                      : setupOtpSent
                        ? 'Resend'
                        : 'Send OTP'}
                </Text>
              </TouchableOpacity>
            </View>

            {setupOtpSent && !setupVerificationToken ? (
              <View style={styles.passwordRow}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={setupOtp}
                  onChangeText={(txt) =>
                    setSetupOtp(txt.replace(/\D/g, '').slice(0, 6))
                  }
                />
                <TouchableOpacity
                  onPress={handleVerifySetupOtp}
                  disabled={verifyingSetupOtp}
                >
                  <Text style={styles.toggleText}>
                    {verifyingSetupOtp ? 'Checking...' : 'Verify'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {setupVerificationToken ? (
              <>
                <Text style={styles.modalSub}>Parent Current Password</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter parent password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showSetupPassword}
                    autoCapitalize="none"
                    value={setupParentPassword}
                    onChangeText={setSetupParentPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowSetupPassword((prev) => !prev)}
                  >
                    <Text style={styles.toggleText}>
                      {showSetupPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    confirmingSetup && styles.btnDisabled,
                  ]}
                  onPress={handleConfirmSetup}
                  disabled={confirmingSetup}
                >
                  {confirmingSetup ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      Confirm Login Mobile
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <SelectPickerModal
        visible={Boolean(pickerTarget)}
        title={
          pickerTarget === 'gender'
            ? 'Select Gender'
            : pickerTarget === 'community'
              ? 'Select Community'
              : pickerTarget === 'bloodGroup'
                ? 'Select Blood Group'
                : pickerTarget === 'district'
                  ? 'Select District'
                  : 'Select Option'
        }
        options={
          pickerTarget === 'gender'
            ? GENDER_OPTIONS
            : pickerTarget === 'community'
              ? COMMUNITIES.map((item) => ({ label: item, value: item }))
              : pickerTarget === 'bloodGroup'
                ? BLOOD_GROUPS.map((item) => ({ label: item, value: item }))
                : pickerTarget === 'district'
                  ? TAMIL_NADU_DISTRICTS.map((item) => ({ label: item, value: item }))
                  : []
        }
        selectedValue={
          pickerTarget === 'gender'
            ? childGender
            : pickerTarget === 'community'
              ? childCommunity
              : pickerTarget === 'bloodGroup'
                ? childBloodGroup
                : pickerTarget === 'district'
                  ? district
                  : ''
        }
        onSelect={(val) => {
          if (pickerTarget === 'gender') {
            setChildGender((prev) => (prev === val ? '' : val));
          } else if (pickerTarget === 'community') {
            setChildCommunity((prev) => (prev === val ? '' : val));
          } else if (pickerTarget === 'bloodGroup') {
            setChildBloodGroup((prev) => (prev === val ? '' : val));
          } else if (pickerTarget === 'district') {
            setDistrict((prev) => (prev === val ? '' : val));
          }
        }}
        onClose={() => setPickerTarget(null)}
      />

      {/* ================================================================= */}
      {/* MODAL 3: Searchable Country Picker (Child & Setup Mobile Flows)   */}
      {/* ================================================================= */}
      <Modal
        visible={Boolean(countryPickerTarget)}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setCountryPickerTarget(null);
          setCountrySearch('');
        }}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              {
                maxHeight: '75%',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
            onStartShouldSetResponderCapture={handleModalActivity}
            onMoveShouldSetResponderCapture={handleModalActivity}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country</Text>
              <TouchableOpacity
                onPress={() => {
                  setCountryPickerTarget(null);
                  setCountrySearch('');
                }}
              >
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.countrySearchInput}
              placeholder="Search country name or +code..."
              placeholderTextColor="#94A3B8"
              value={countrySearch}
              onChangeText={setCountrySearch}
            />

            <FlatList
              data={filteredCountries}
              keyExtractor={(item, idx) => `${item.iso}-${item.dialCode}-${idx}`}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const activeIso =
                  countryPickerTarget === 'setup'
                    ? setupMobileCountry
                    : childMobileCountry;
                const isSelected = item.iso === activeIso;
                return (
                  <TouchableOpacity
                    style={[
                      styles.countryRow,
                      isSelected && styles.countryRowSelected,
                    ]}
                    onPress={() => handlePickCountry(item)}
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

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="ParentDashboardScreen"
        studentName={user?.fullName || 'Parent Account'}
        studentSubtitle={user?.mobileNumber || ''}
        onSelectRoute={(routeKey) => {
          if (routeKey === 'ParentDashboardScreen') return;
          navigation.navigate(routeKey);
        }}
        onLogout={handleLogout}
        onDeleteAccount={handleDeleteAccount}
      />

      <AccountDeletionModal
        visible={deleteModalVisible}
        role={user?.role === 'parent' ? 'parent' : 'student'}
        onClose={() => setDeleteModalVisible(false)}
        onConfirmed={handleLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuBtn: { padding: 4 },
  headerTitle: { fontFamily: 'Prompt_700Bold', fontSize: 17, color: '#0F172A' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addBtnText: { fontFamily: 'Prompt_600SemiBold', fontSize: 12.5, color: '#FFFFFF' },
  scrollContent: { padding: 16, gap: 12 },
  parentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
    marginBottom: 4,
  },
  parentCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  parentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentHeaderInfo: { flex: 1 },
  parentName: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  parentRoleBadge: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 12,
    color: '#1D4ED8',
  },
  editFamilyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  editFamilyBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12,
    color: '#1D4ED8',
  },
  detailGrid: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  detailItem: { flex: 1 },
  detailLabel: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 11.5,
    color: '#64748B',
  },
  detailValue: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#0F172A',
    marginTop: 2,
  },
  detailSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 11.5,
    color: '#475569',
  },
  addressRow: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  sectionTitle: { fontFamily: 'Prompt_700Bold', fontSize: 17, color: '#0F172A' },
  sectionSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: -6,
    marginBottom: 4,
  },
  centerBox: { paddingVertical: 40, alignItems: 'center' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  emptyTitle: { fontFamily: 'Prompt_600SemiBold', fontSize: 14.5, color: '#334155' },
  emptySub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  childCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  childCardActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  childMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  childInfo: { flex: 1 },
  childName: { fontFamily: 'Prompt_700Bold', fontSize: 15, color: '#0F172A' },
  childMeta: { fontFamily: 'Prompt_400Regular', fontSize: 12, color: '#64748B' },
  activePill: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activePillText: { fontFamily: 'Prompt_600SemiBold', fontSize: 11.5, color: '#FFFFFF' },
  childActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  childMobileStatus: {
    flex: 1,
    fontFamily: 'Prompt_400Regular',
    fontSize: 12,
    color: '#475569',
  },
  setupMobileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  setupMobileBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#1D4ED8',
  },
  groupHeading: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14,
    color: '#1D4ED8',
    marginTop: 8,
    marginBottom: 6,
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
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  modalSub: { fontFamily: 'Prompt_400Regular', fontSize: 12.5, color: '#64748B' },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
  errorText: { fontSize: 12.5, fontWeight: '600', color: '#DC2626' },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  passwordInput: { flex: 1, height: 48, fontSize: 14.5, color: '#0F172A' },
  formInput: {
    height: 46,
    fontSize: 14.5,
    color: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 4,
    marginBottom: 10,
  },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  primaryBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.7 },
  primaryBtnText: { fontFamily: 'Prompt_700Bold', fontSize: 14.5, color: '#FFFFFF' },
  countryToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingRight: 8,
  },
  countryToggleText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#0F172A',
  },
  countryDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#CBD5E1',
    marginRight: 10,
  },
  countrySearchInput: {
    height: 44,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 8,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    borderRadius: 8,
  },
  countryRowSelected: {
    backgroundColor: '#EFF6FF',
  },
  countryName: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 14,
    color: '#0F172A',
  },
  countryDial: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#1D4ED8',
  },
  childAvatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    marginTop: 4,
    marginBottom: 10,
  },
  dropdownText: {
    fontSize: 14.5,
    color: '#0F172A',
    fontWeight: '500',
  },
  dropdownPlaceholder: {
    color: '#94A3B8',
  },
});