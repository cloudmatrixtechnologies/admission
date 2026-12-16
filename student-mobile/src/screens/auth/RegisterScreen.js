import React, { useMemo, useRef, useState } from 'react';
import SelectPickerModal from '../../components/common/SelectPickerModal';
import DateTimePicker from '@react-native-community/datetimepicker';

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
  requestRegistrationOtp,
  verifyRegistrationOtp,
} from '../../services/authService';
import { useMobileAuth } from '../../context/MobileAuthContext';

const RELATIONSHIP_OPTIONS = [
  { label: 'Father', value: 'father' },
  { label: 'Mother', value: 'mother' },
  { label: 'Guardian', value: 'guardian' },
];

const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
];

const COMMUNITY_OPTIONS =['OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST'];
const BLOOD_GROUP_OPTIONS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "A1+", "A1-", "A2+", "A2-", "A1B+", "A1B-", "A2B+", "A2B-", "Bombay Oh"];

function normalizeDateOfBirth(raw) {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parts = trimmed.split(/[-/]/).map((p) => p.trim());
  if (parts.length === 3 && parts[2].length === 4) {
    const [dd, mm, yyyy] = parts;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  return trimmed;
}

export default function RegisterScreen({ navigation }) {
  const { completeRegistration } = useMobileAuth();
  const scrollRef = useRef(null);

  // Steps: 1 = Student Mobile & OTP, 2 = Parent Mobile & OTP,
  // 3 = Student Details, 4 = Address Details, 5 = Create Password
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Country picker modal ('student' | 'guardian' | null)
  const [activeCountryTarget, setActiveCountryTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Step 1: Student Mobile & OTP
  const [mobileCountry, setMobileCountry] = useState('IN');
  const [mobileNumber, setMobileNumber] = useState('');
  const [studentOtpSent, setStudentOtpSent] = useState(false);
  const [studentOtp, setStudentOtp] = useState('');
  const [mobileVerificationToken, setMobileVerificationToken] = useState('');

  // Step 2: Parent / Guardian Mobile & OTP
  const [guardianCountry, setGuardianCountry] = useState('IN');
  const [guardianMobile, setGuardianMobile] = useState('');
  const [parentOtpSent, setParentOtpSent] = useState(false);
  const [parentOtp, setParentOtp] = useState('');
  const [guardianVerificationToken, setGuardianVerificationToken] = useState('');

  // Step 3: Student Details (exact order from video)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [parentRelationship, setParentRelationship] = useState('father');
  const [dateOfBirthInput, setDateOfBirthInput] = useState('');
  const [gender, setGender] = useState('male');
  const [community, setCommunity] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [motherTongue, setMotherTongue] = useState('');
  const [religion, setReligion] = useState('');
  const [caste, setCaste] = useState('');

  // Step 4: Address Details (skippable)
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [isSameAsPermanent, setIsSameAsPermanent] = useState(true);
  const [permAddressLine1, setPermAddressLine1] = useState('');
  const [permAddressLine2, setPermAddressLine2] = useState('');
  const [permState, setPermState] = useState('');
  const [permDistrict, setPermDistrict] = useState('');
  const [permCity, setPermCity] = useState('');
  const [permPincode, setPermPincode] = useState('');

  // Step 5: Password
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showDobPicker, setShowDobPicker] = useState(false);

  const TAMIL_NADU_DISTRICTS = [
    'Ariyalur',
    'Chengalpattu',
    'Chennai',
    'Coimbatore',
    'Cuddalore',
    'Dharmapuri',
    'Dindigul',
    'Erode',
    'Kallakurichi',
    'Kancheepuram',
    'Kanniyakumari',
    'Karur',
    'Krishnagiri',
    'Madurai',
    'Mayiladuthurai',
    'Nagapattinam',
    'Namakkal',
    'Nilgiris',
    'Perambalur',
    'Pudukkottai',
    'Ramanathapuram',
    'Ranipet',
    'Salem',
    'Sivaganga',
    'Tenkasi',
    'Thanjavur',
    'Theni',
    'Thoothukudi',
    'Tiruchirappalli',
    'Tirunelveli',
    'Tirupattur',
    'Tiruppur',
    'Tiruvallur',
    'Tiruvannamalai',
    'Tiruvarur',
    'Vellore',
    'Viluppuram',
    'Virudhunagar',
  ];

  const formatDisplayDob = (isoStr) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '';
    const [yyyy, mm, dd] = isoStr.split('-');
    return `${dd} - ${mm} - ${yyyy}`;
  };

  const handleDobChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDobPicker(false);
    }
    if (event?.type === 'dismissed' || !selectedDate) return;
    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const dd = String(selectedDate.getDate()).padStart(2, '0');
    setDateOfBirthInput(`${yyyy}-${mm}-${dd}`);
  };

  const studentCountryObj = getCountryByIso(mobileCountry);
  const guardianCountryObj = getCountryByIso(guardianCountry);

  const isSameNumber =
    mobileCountry === guardianCountry &&
    mobileNumber.length > 0 &&
    mobileNumber === guardianMobile;

  const filteredCountries = COUNTRIES.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.dialCode.toLowerCase().includes(q)
    );
  });

  const [activeDropdown, setActiveDropdown] = useState(null);

  const [countryPickerTarget, setCountryPickerTarget] = useState(null); // 'student' | 'guardian' | null
  const [countrySearch, setCountrySearch] = useState('');

  const filteredRegCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.dialCode || '').toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const handlePickRegistrationCountry = (item) => {
    if (countryPickerTarget === 'student') {
      setMobileCountry(item.iso);
      setStudentOtpSent(false);
      setStudentOtp('');
      setMobileVerificationToken('');
      if (item.maxLen && mobileNumber.length > item.maxLen) {
        setMobileNumber(mobileNumber.slice(0, item.maxLen));
      }
    } else if (countryPickerTarget === 'guardian') {
      setGuardianCountry(item.iso);
      setParentOtpSent(false);
      setParentOtp('');
      setGuardianVerificationToken('');
      if (item.maxLen && guardianMobile.length > item.maxLen) {
        setGuardianMobile(guardianMobile.slice(0, item.maxLen));
      }
    }
    setError('');
    setCountryPickerTarget(null);
    setCountrySearch('');
  };

  const handlePasswordFocus = (yOffset = 220) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: yOffset, animated: true });
    }, 120);
  };

  const handleSelectCountry = (item) => {
    if (activeCountryTarget === 'student') {
      setMobileCountry(item.iso);
      setStudentOtpSent(false);
      setStudentOtp('');
      setMobileVerificationToken('');
      if (mobileNumber.length > item.maxLen) {
        setMobileNumber(mobileNumber.slice(0, item.maxLen));
      }
    } else if (activeCountryTarget === 'guardian') {
      setGuardianCountry(item.iso);
      setParentOtpSent(false);
      setParentOtp('');
      setGuardianVerificationToken('');
      if (guardianMobile.length > item.maxLen) {
        setGuardianMobile(guardianMobile.slice(0, item.maxLen));
      }
    }
    setError('');
    setActiveCountryTarget(null);
    setSearchQuery('');
  };

  const handleSendStudentOtp = async () => {
    setError('');
    setInfo('');
    const cleanMobile = mobileNumber.replace(/\D/g, '');
    if (!isValidPhoneForCountry(cleanMobile, mobileCountry)) {
      setError(
        `Enter a valid ${studentCountryObj.name} (${studentCountryObj.dialCode}) student mobile number.`
      );
      return;
    }
    setLoading(true);
    try {
      const res = await requestRegistrationOtp(cleanMobile, mobileCountry);
      setStudentOtpSent(true);
      setInfo(
        res?.message ||
        `6-digit OTP sent to ${studentCountryObj.dialCode} ${cleanMobile}.`
      );
    } catch (err) {
      setError(err?.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyStudentOtp = async () => {
    setError('');
    setInfo('');
    if (!/^\d{6}$/.test(studentOtp)) {
      setError('Enter the 6-digit OTP sent to student mobile.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyRegistrationOtp(
        mobileNumber,
        studentOtp,
        mobileCountry
      );
      setMobileVerificationToken(res.verificationToken);
      setGuardianCountry(mobileCountry);
      setGuardianMobile('');
      setStep(2);
    } catch (err) {
      setError(err?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleParentStepNext = async () => {
    setError('');
    setInfo('');
    const cleanGuardian = guardianMobile.replace(/\D/g, '');
    if (!isValidPhoneForCountry(cleanGuardian, guardianCountry)) {
      setError(
        `Enter a valid ${guardianCountryObj.name} (${guardianCountryObj.dialCode}) parent/guardian mobile number.`
      );
      return;
    }
    if (isSameNumber) {
      setGuardianVerificationToken('');
      setStep(3);
      return;
    }
    if (!parentOtpSent) {
      setLoading(true);
      try {
        const res = await requestRegistrationOtp(cleanGuardian, guardianCountry);
        setParentOtpSent(true);
        setInfo(
          res?.message ||
          `6-digit OTP sent to ${guardianCountryObj.dialCode} ${cleanGuardian}.`
        );
      } catch (err) {
        setError(err?.message || 'Could not send parent OTP.');
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!/^\d{6}$/.test(parentOtp)) {
      setError('Enter the 6-digit OTP sent to parent mobile.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyRegistrationOtp(
        cleanGuardian,
        parentOtp,
        guardianCountry
      );
      setGuardianVerificationToken(res.verificationToken);
      setStep(3);
    } catch (err) {
      setError(err?.message || 'Parent OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentDetailsNext = () => {
    setError('');
    const formattedDob = normalizeDateOfBirth(dateOfBirthInput);
    if (!fullName.trim() || !email.trim() || !formattedDob.trim()) {
      setError(
        'Please fill in Full Name, Email Address, and Date of Birth.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formattedDob)) {
      setError('Enter Date of Birth as dd - mm - yyyy or YYYY-MM-DD.');
      return;
    }
    setStep(4);
  };

  const handleFinalSubmit = async () => {
  setError('');
  if (password.length < 6) {
    setError('Password must be at least 6 characters.');
    return;
  }
  if (password !== confirmPassword) {
    setError('Passwords do not match.');
    return;
  }

  try {
    setLoading(true);

    const formattedDob = normalizeDateOfBirth(dateOfBirthInput);
    const currentAddressObj = addressLine1.trim()
      ? {
          addressLine1: addressLine1.trim(),
          ...(addressLine2.trim() ? { addressLine2: addressLine2.trim() } : {}),
          ...(stateName.trim() ? { state: stateName.trim() } : {}),
          ...(district.trim() ? { district: district.trim() } : {}),
          ...(city.trim() ? { city: city.trim() } : {}),
          ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
        }
      : undefined;

    const permanentAddressObj = currentAddressObj
      ? isSameAsPermanent
        ? currentAddressObj
        : {
            addressLine1: permAddressLine1.trim(),
            ...(permAddressLine2.trim()
              ? { addressLine2: permAddressLine2.trim() }
              : {}),
            ...(permState.trim() ? { state: permState.trim() } : {}),
            ...(permDistrict.trim() ? { district: permDistrict.trim() } : {}),
            ...(permCity.trim() ? { city: permCity.trim() } : {}),
            ...(permPincode.trim() ? { pincode: permPincode.trim() } : {}),
          }
      : undefined;

    const payload = {
      mobileNumber,
      mobileCountry,
      guardianMobile,
      guardianCountry,
      parentRelationship,
      fullName: fullName.trim(),
      email: email.trim(),
      dateOfBirth: formattedDob,
      gender,
      password,
      confirmPassword,
      mobileVerificationToken,
      ...(!isSameNumber && guardianVerificationToken
        ? { guardianVerificationToken }
        : {}),
      ...(religion.trim() ? { religion: religion.trim() } : {}),
      ...(caste.trim() ? { caste: caste.trim() } : {}),
      ...(community ? { community } : {}),
      ...(motherTongue.trim() ? { motherTongue: motherTongue.trim() } : {}),
      ...(bloodGroup ? { bloodGroup } : {}),
      ...(currentAddressObj
        ? {
            currentAddress: currentAddressObj,
            isSameAsPermanent: Boolean(isSameAsPermanent),
            permanentAddress: permanentAddressObj,
          }
        : {}),
    };

    const result = await completeRegistration(payload);
    const registeredUser =
      result?.user || result?.data?.user || result?.student || payload;

    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'DashboardOverviewScreen',
          params: { registeredProfile: registeredUser },
        },
      ],
    });
  } catch (err) {
    setError(err?.message || 'Registration failed. Please try again.');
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
          {/* Brand Logo + ADMIZAN + Register */}
          <View style={styles.brandHeader}>
            <AdmizanBrandHeader
              layout="vertical"
              compact={false}
              titleSize={24}
              subtitleSize={10.5}
            />
            <Text style={styles.pageTitle}>Register</Text>
          </View>

          <View style={styles.card}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            {info ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>{info}</Text>
              </View>
            ) : null}

            {/* STEP 1: STUDENT MOBILE */}
            {step === 1 && (
              <>
                <Text style={styles.heading}>Verify Student Mobile</Text>
                <Text style={styles.subtext}>
                  We will send a 6-digit OTP to verify the student&apos;s number.
                </Text>

                <Text style={styles.label}>Student Mobile Number</Text>
                <View style={styles.mobileRow}>
                  <TouchableOpacity
                    style={styles.countryCodeBox}
                    activeOpacity={0.75}
                    disabled={studentOtpSent}
                    onPress={() => {
                      setCountrySearch('');
                      setCountryPickerTarget('student');
                    }}
                  >
                    <Text style={styles.countryCodeText}>
                      {studentCountryObj.dialCode}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#334155" />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.mobileInput}
                    placeholder={studentCountryObj.placeholder}
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={studentCountryObj.maxLen}
                    editable={!studentOtpSent}
                    value={mobileNumber}
                    onChangeText={(t) =>
                      setMobileNumber(
                        t.replace(/\D/g, '').slice(0, studentCountryObj.maxLen)
                      )
                    }
                  />
                </View>

                {!studentOtpSent ? (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleSendStudentOtp}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Send OTP</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <>
                    <Text style={styles.label}>Enter 6-Digit OTP</Text>
                    <TextInput
                      style={[styles.input, styles.otpInput]}
                      placeholder="••••••"
                      placeholderTextColor="#94A3B8"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={studentOtp}
                      onChangeText={(t) => setStudentOtp(t.replace(/\D/g, ''))}
                    />
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={handleVerifyStudentOtp}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFF" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Verify & Continue</Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}

            {/* STEP 2: PARENT / GUARDIAN MOBILE */}
            {step === 2 && (
              <>
                <Text style={styles.heading}>Parent / Guardian Mobile</Text>
                <Text style={styles.subtext}>
                  Enter parent mobile. Using the same number skips the second OTP.
                </Text>

                <Text style={styles.label}>Parent Mobile Number</Text>
                <View style={styles.mobileRow}>
                  <TouchableOpacity
                    style={styles.countryCodeBox}
                    activeOpacity={0.75}
                    disabled={parentOtpSent}
                    onPress={() => {
                      setCountrySearch('');
                      setCountryPickerTarget('guardian');
                    }}
                  >
                    <Text style={styles.countryCodeText}>
                      {guardianCountryObj.dialCode}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#334155" />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.mobileInput}
                    placeholder={guardianCountryObj.placeholder}
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={guardianCountryObj.maxLen}
                    value={guardianMobile}
                    onChangeText={(t) => {
                      setGuardianMobile(
                        t.replace(/\D/g, '').slice(0, guardianCountryObj.maxLen)
                      );
                      setParentOtpSent(false);
                      setParentOtp('');
                    }}
                  />
                </View>

                {isSameNumber ? (
                  <View style={styles.greenBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#15803D"
                    />
                    <Text style={styles.greenBadgeText}>
                      Same as student mobile — second OTP skipped automatically
                    </Text>
                  </View>
                ) : null}

                {!isSameNumber && parentOtpSent ? (
                  <>
                    <Text style={styles.label}>Enter Parent 6-Digit OTP</Text>
                    <TextInput
                      style={[styles.input, styles.otpInput]}
                      placeholder="••••••"
                      placeholderTextColor="#94A3B8"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={parentOtp}
                      onChangeText={(t) => setParentOtp(t.replace(/\D/g, ''))}
                    />
                  </>
                ) : null}

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleParentStepNext}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {isSameNumber
                        ? 'Continue to Details'
                        : parentOtpSent
                          ? 'Verify Parent OTP'
                          : 'Send Parent OTP'}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* STEP 3: STUDENT DETAILS (EXACT ORDER FROM VIDEO) */}
            {step === 3 && (
              <>
                <Text style={styles.heading}>Student Details</Text>
                <Text style={styles.subtext}>
                  Enter your personal details below. Demographic fields are
                  optional and can also be updated later in your profile.
                </Text>

                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Student full name"
                  placeholderTextColor="#94A3B8"
                  value={fullName}
                  onChangeText={setFullName}
                />

                <Text style={styles.label}>Email Address *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="student@example.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />

                <Text style={styles.label}>Parent / Guardian Relationship *</Text>
                <View style={styles.curvedRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.curvedDropdownBox}
                    onPress={() => setActiveDropdown('relationship')}
                  >
                    <Text
                      style={styles.curvedDropdownText}
                      numberOfLines={1}
                    >
                      {RELATIONSHIP_OPTIONS.find((r) => r.value === parentRelationship)?.label ||
                        'Select relationship'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#475569" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>Date of Birth *</Text>
                {Platform.OS === 'web' ? (
                  <TextInput
                    style={styles.curvedCalendarInput}
                    placeholder="dd - mm - yyyy"
                    placeholderTextColor="#94A3B8"
                    value={dateOfBirthInput}
                    onChangeText={setDateOfBirthInput}
                  />
                ) : (
                  <>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.curvedCalendarBox}
                      onPress={() => setShowDobPicker(true)}
                    >
                      <Text
                        style={[
                          styles.curvedCalendarText,
                          !dateOfBirthInput && styles.curvedPlaceholderText,
                        ]}
                      >
                        {dateOfBirthInput ? formatDisplayDob(dateOfBirthInput) : 'dd - mm - yyyy'}
                      </Text>
                      <Ionicons name="calendar-outline" size={20} color="#2563EB" />
                    </TouchableOpacity>

                    {showDobPicker && (
                      <DateTimePicker
                        value={
                          /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirthInput)
                            ? new Date(`${dateOfBirthInput}T00:00:00`)
                            : new Date(2008, 0, 1)
                        }
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        maximumDate={new Date()}
                        onChange={handleDobChange}
                      />
                    )}
                  </>
                )}

                <Text style={styles.label}>Community</Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.curvedDropdownBox}
                  onPress={() => setActiveDropdown('community')}
                >
                  <Text
                    style={[
                      styles.curvedDropdownText,
                      !community && styles.curvedPlaceholderText,
                    ]}
                    numberOfLines={1}
                  >
                    {community || 'Select community'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#475569" />
                </TouchableOpacity>

                {/* Blood Group */}
                <Text style={styles.label}>Blood Group</Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.curvedDropdownBox}
                  onPress={() => setActiveDropdown('bloodGroup')}
                >
                  <Text
                    style={[
                      styles.curvedDropdownText,
                      !bloodGroup && styles.curvedPlaceholderText,
                    ]}
                    numberOfLines={1}
                  >
                    {bloodGroup || 'Select blood group'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#475569" />
                </TouchableOpacity>
                <Text style={styles.label}>Mother Tongue</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Tamil"
                  placeholderTextColor="#94A3B8"
                  value={motherTongue}
                  onChangeText={setMotherTongue}
                />

                <Text style={styles.label}>Religion</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter religion"
                  placeholderTextColor="#94A3B8"
                  value={religion}
                  onChangeText={setReligion}
                />

                <Text style={styles.label}>Caste</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter caste"
                  placeholderTextColor="#94A3B8"
                  value={caste}
                  onChangeText={setCaste}
                />

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setStep(2)}
                  >
                    <Text style={styles.secondaryBtnText}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, styles.flexBtn]}
                    onPress={handleStudentDetailsNext}
                  >
                    <Text style={styles.primaryBtnText}>
                      Next: Address Details →
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* STEP 4: ADDRESS DETAILS (SKIPPABLE) */}
            {step === 4 && (
              <>
                <Text style={styles.heading}>Address Details</Text>
                <Text style={styles.subtext}>
                  Optional — you can skip and fill this later in your profile.
                </Text>

                <Text style={styles.label}>Address Line 1</Text>
                <TextInput
                  style={styles.input}
                  placeholder="House No, Street Name, Building Name"
                  placeholderTextColor="#94A3B8"
                  value={addressLine1}
                  onChangeText={setAddressLine1}
                />

                <Text style={styles.label}>Address Line 2</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Area, Landmark, Locality"
                  placeholderTextColor="#94A3B8"
                  value={addressLine2}
                  onChangeText={setAddressLine2}
                />



                <Text style={styles.label}>District</Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.curvedDropdownToggle}
                  onPress={() => setActiveDropdown('district')}
                >
                  <Text
                    style={[
                      styles.curvedDropdownValue,
                      !district && styles.curvedPlaceholderText,
                    ]}
                  >
                    {district || 'Select district'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#475569" />
                </TouchableOpacity>





                <Text style={styles.label}>Pincode</Text>
                <TextInput
                  style={styles.input}
                  placeholder="6-digit pincode"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={pincode}
                  onChangeText={(t) => setPincode(t.replace(/\D/g, ''))}
                />

                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setIsSameAsPermanent((prev) => !prev)}
                >
                  <Ionicons
                    name={isSameAsPermanent ? 'checkbox' : 'square-outline'}
                    size={20}
                    color="#2563EB"
                  />
                  <Text style={styles.checkboxLabel}>
                    Permanent address is same as current address
                  </Text>
                </TouchableOpacity>

                {!isSameAsPermanent && (
                  <>
                    <Text style={styles.label}>Permanent Address Line 1</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Permanent house / street"
                      placeholderTextColor="#94A3B8"
                      value={permAddressLine1}
                      onChangeText={setPermAddressLine1}
                    />

                    <Text style={styles.label}>Permanent Address Line 2</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Area, landmark (optional)"
                      placeholderTextColor="#94A3B8"
                      value={permAddressLine2}
                      onChangeText={setPermAddressLine2}
                    />



                    <Text style={styles.label}>Permanent District</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.curvedDropdownToggle}
                      onPress={() => setActiveDropdown('district')}
                    >
                      <Text
                        style={[
                          styles.curvedDropdownValue,
                          !district && styles.curvedPlaceholderText,
                        ]}
                      >
                        {district || 'Select district'}
                      </Text>
                      <Ionicons name="chevron-down" size={18} color="#475569" />
                    </TouchableOpacity>


                    <Text style={styles.label}>Permanent Pincode</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="6-digit pincode"
                      placeholderTextColor="#94A3B8"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={permPincode}
                      onChangeText={(t) =>
                        setPermPincode(t.replace(/\D/g, ''))
                      }
                    />
                  </>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setStep(3)}
                  >
                    <Text style={styles.secondaryBtnText}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setStep(5)}
                  >
                    <Text style={styles.secondaryBtnText}>Skip</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, styles.flexBtn]}
                    onPress={() => setStep(5)}
                  >
                    <Text style={styles.primaryBtnText}>Next →</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* STEP 5: CREATE PASSWORD */}
            {step === 5 && (
              <>
                <Text style={styles.heading}>Create Password</Text>
                <Text style={styles.subtext}>
                  Set a password to complete your account registration.
                </Text>

                <Text style={styles.label}>Password *</Text>
                <View style={styles.passwordBox}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Minimum 8 characters"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => handlePasswordFocus(220)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                  >
                    <Text style={styles.toggleText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>Confirm Password *</Text>
                <View style={styles.passwordBox}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Re-enter password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    onFocus={() => handlePasswordFocus(280)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    <Text style={styles.toggleText}>
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setStep(4)}
                  >
                    <Text style={styles.secondaryBtnText}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, styles.flexBtn]}
                    onPress={handleFinalSubmit}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text style={styles.primaryBtnText}>
                        Create Student Account
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerMuted}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Dropdown Picker Modal */}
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
    <View style={styles.modalCard}>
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
        style={styles.searchInput}
        placeholder="Search country name or +code..."
        placeholderTextColor="#94A3B8"
        value={countrySearch}
        onChangeText={setCountrySearch}
      />

      <FlatList
        data={filteredRegCountries}
        keyExtractor={(item, idx) => `${item.iso}-${item.dialCode}-${idx}`}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const selectedIso =
            countryPickerTarget === 'guardian' ? guardianCountry : mobileCountry;
          const isSelected = item.iso === selectedIso;
          return (
            <TouchableOpacity
              style={[
                styles.countryRow,
                isSelected && styles.countryRowSelected,
              ]}
              onPress={() => handlePickRegistrationCountry(item)}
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

<SelectPickerModal
        visible={Boolean(activeDropdown)}
        title={
          activeDropdown === 'relationship'
            ? 'Select Parent / Guardian Relationship'
            : activeDropdown === 'community'
            ? 'Select Community'
            : activeDropdown === 'bloodGroup'
            ? 'Select Blood Group'
            : activeDropdown === 'district'
            ? 'Select District'
            : 'Select Option'
        }
        options={
          activeDropdown === 'relationship'
            ? RELATIONSHIP_OPTIONS
            : activeDropdown === 'community'
            ? COMMUNITY_OPTIONS.map((item) => ({ label: item, value: item }))
            : activeDropdown === 'bloodGroup'
            ? BLOOD_GROUP_OPTIONS.map((item) => ({ label: item, value: item }))
            : activeDropdown === 'district'
            ? TAMIL_NADU_DISTRICTS.map((item) => ({ label: item, value: item }))
            : []
        }
        selectedValue={
          activeDropdown === 'relationship'
            ? parentRelationship
            : activeDropdown === 'community'
            ? community
            : activeDropdown === 'bloodGroup'
            ? bloodGroup
            : district
        }
        onSelect={(val) => {
          if (activeDropdown === 'relationship') {
            setParentRelationship(val);
          } else if (activeDropdown === 'community') {
            setCommunity((prev) => (prev === val ? '' : val));
          } else if (activeDropdown === 'bloodGroup') {
            setBloodGroup((prev) => (prev === val ? '' : val));
          } else if (activeDropdown === 'district') {
            setDistrict((prev) => (prev === val ? '' : val));
          }
        }}
        onClose={() => setActiveDropdown(null)}
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  curvedDropdownToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  curvedDropdownValue: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 15,
    color: '#0F172A',
  },

  curvedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  curvedWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  curvedOptionBox: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  curvedChipBox: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  curvedOptionBoxActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  curvedOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  curvedOptionTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  curvedCalendarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  curvedCalendarText: {
    fontSize: 15,
    color: '#0F172A',
  },
  curvedPlaceholderText: {
    color: '#94A3B8',
  },

  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 140,
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pageTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 30,
    fontWeight: '750',
    color: '#0F172A',
    marginTop: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heading: { fontSize: 19, fontWeight: '750', color: '#0F172A' },
  subtext: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 14 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 6,
  },
  mobileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    minHeight: 48,
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    height: 48,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  countryCodeText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  mobileInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#0F172A',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    minHeight: 48,
  },
  passwordInput: {
    flex: 1,
    height: 48,
    fontSize: 15,
    color: '#0F172A',
  },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  otpInput: {
    letterSpacing: 8,
    fontWeight: '800',
    textAlign: 'center',
    fontSize: 20,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorText: { color: '#DC2626', fontSize: 12.5, fontWeight: '600' },
  infoBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  infoText: { color: '#1D4ED8', fontSize: 12.5, fontWeight: '600' },
  greenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginTop: 12,
  },
  greenBadgeText: {
    flex: 1,
    fontSize: 12.5,
    color: '#15803D',
    fontWeight: '600',
  },
  genderRow: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genderChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  smallChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  genderChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  genderText: { fontSize: 13.5, fontWeight: '600', color: '#475569' },
  genderTextActive: { color: '#2563EB', fontWeight: '700' },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  checkboxLabel: { fontSize: 13, fontWeight: '600', color: '#1E293B', flex: 1 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  flexBtn: { flex: 1, marginTop: 0 },
  primaryBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryBtnText: { color: '#334155', fontSize: 13.5, fontWeight: '700' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerMuted: { fontSize: 13.5, color: '#64748B', fontWeight: '500' },
  footerLink: { fontSize: 13.5, fontWeight: '700', color: '#2563EB' },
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

  curvedDropdownBox: {
    width: '100%',
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  curvedDropdownText: {
    flex: 1,
    marginRight: 8,
    fontFamily: 'Prompt_500Medium',
    fontSize: 15,
    color: '#0F172A',
  },
  curvedPlaceholderText: {
    color: '#94A3B8',
  },
});