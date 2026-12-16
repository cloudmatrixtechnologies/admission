import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import { useMobileAuth } from '../../context/MobileAuthContext';

const USER_STORAGE_KEY = 'admizan_mobile_user';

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
        addr.pincode,
    ]
        .map((v) => String(v || '').trim())
        .filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Not provided';
}

export default function DashboardOverviewScreen({ navigation, route }) {
  const { user, logout, signOut, setUser } = useMobileAuth();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [localOverride, setLocalOverride] = useState({});
  const [activeEditPicker, setActiveEditPicker] = useState(null);
  const [showDobPicker, setShowDobPicker] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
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
  const [pincode, setPincode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const student = useMemo(() => {
        const reg = route?.params?.registeredProfile || route?.params?.payload || {};
        const authUser = user?.student || user || {};
        const overrideObj = localOverride || {};

        const pickNonEmpty = (obj = {}) =>
            Object.fromEntries(
                Object.entries(obj).filter(
                    ([, v]) => v !== undefined && v !== null && String(v).trim() !== ''
                )
            );

        const merged = {
            ...pickNonEmpty(authUser),
            ...pickNonEmpty(reg),
            ...pickNonEmpty(overrideObj),
        };

        const resolvedId =
            merged.studentIdDisplay ||
            merged.studentId ||
            merged.id ||
            merged._id ||
            'STU-PENDING';

        return {
            ...merged,
            studentIdDisplay: resolvedId,
            dateOfBirth: merged.dateOfBirth || merged.dob || '',
            community:
                merged.community || merged.casteCommunity || merged.caste_community || '',
            bloodGroup: merged.bloodGroup || merged.blood_group || '',
            motherTongue: merged.motherTongue || merged.mother_tongue || '',
            parentRelationship:
                merged.parentRelationship || merged.parent_relationship || '',
            currentAddress:
                overrideObj?.currentAddress ||
                reg?.currentAddress ||
                authUser?.currentAddress ||
                undefined,
            permanentAddress:
                overrideObj?.permanentAddress ||
                reg?.permanentAddress ||
                authUser?.permanentAddress ||
                undefined,
        };
    }, [user, route?.params, localOverride]);



    const formatDisplayDob = (isoStr) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr || '')) return '';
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
        setDateOfBirth(`${yyyy}-${mm}-${dd}`);
    };

    const editPickerOptions = useMemo(() => {
        if (activeEditPicker === 'relationship') {
            return [
                { label: 'Father', value: 'father' },
                { label: 'Mother', value: 'mother' },
                { label: 'Guardian', value: 'guardian' },
            ];
        }
        if (activeEditPicker === 'gender') {
            return [
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
                { label: 'Other', value: 'other' },
            ];
        }
        if (activeEditPicker === 'community') {
            return ['OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST'].map((c) => ({
                label: c,
                value: c,
            }));
        }
        if (activeEditPicker === 'bloodGroup') {
            return ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => ({
                label: b,
                value: b,
            }));
        }
        if (activeEditPicker === 'district') {
            return [
                'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
                'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kancheepuram',
                'Kanniyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
                'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
                'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
                'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
                'Tirupattur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
                'Vellore', 'Viluppuram', 'Virudhunagar',
            ].map((d) => ({ label: d, value: d }));
        }
        return [];
    }, [activeEditPicker]);

    const handleSelectEditOption = (val) => {
        if (activeEditPicker === 'relationship') setParentRelationship(val);
        else if (activeEditPicker === 'gender') setGender(val);
        else if (activeEditPicker === 'community') setCommunity(val);
        else if (activeEditPicker === 'bloodGroup') setBloodGroup(val);
        else if (activeEditPicker === 'district') setDistrict(val);
        setActiveEditPicker(null);
    };
    useEffect(() => {
        setFullName(student?.fullName || '');
        setEmail(student?.email || '');
        setParentRelationship(student?.parentRelationship || '');
        setDateOfBirth(student?.dateOfBirth || '');
        setGender(student?.gender || '');
        setCommunity(student?.community || '');
        setBloodGroup(student?.bloodGroup || '');
        setMotherTongue(student?.motherTongue || '');
        setReligion(student?.religion || '');
        setCaste(student?.caste || '');
        setAddressLine1(student?.currentAddress?.addressLine1 || '');
        setDistrict(student?.currentAddress?.district || '');
        setPincode(student?.currentAddress?.pincode || '');
        setPassword(student?.password || '');
        setConfirmPassword(student?.confirmPassword || student?.password || '');
    }, [student]);

    const personalFields = useMemo(
        () => [
            { label: 'Student ID', value: student?.studentIdDisplay || 'STU-PENDING' },
            { label: 'Full Name', value: student?.fullName || 'Not provided' },
            { label: 'Email Address', value: student?.email || 'Not provided' },
            {
                label: 'Student Mobile',
                value: formatPhoneWithCountry(student?.mobileCountry, student?.mobileNumber),
            },
            {
                label: 'Parent / Guardian Mobile',
                value: formatPhoneWithCountry(student?.guardianCountry, student?.guardianMobile),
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
                    ? String(student.gender).charAt(0).toUpperCase() + String(student.gender).slice(1)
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
                label: 'Permanent Address',
                value: student?.isSameAsPermanent
                    ? formatAddress(student?.currentAddress)
                    : formatAddress(student?.permanentAddress),
            },
            {
                label: 'Password',
                value: student?.password ? '••••••••' : 'Not provided',
            },
        ],
        [student]
    );

    const handleSavePersonalDetails = async () => {
        if (password && password.length < 6) {
            Alert.alert('Invalid Password', 'Password must be at least 6 characters.');
            return;
        }
        if (password && password !== confirmPassword) {
            Alert.alert('Password Mismatch', 'Password and confirm password do not match.');
            return;
        }

        const updatedAddress =
            addressLine1.trim() ||
                district.trim() ||
                pincode.trim() ||
                student?.currentAddress?.state
                ? {
                    ...(student?.currentAddress || {}),
                    ...(addressLine1.trim() ? { addressLine1: addressLine1.trim() } : {}),
                    ...(district.trim() ? { district: district.trim() } : {}),
                    ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
                }
                : student?.currentAddress;

        const updatedProfile = {
            ...(student || {}),
            fullName: fullName.trim(),
            email: email.trim(),
            parentRelationship: parentRelationship.trim(),
            dateOfBirth: dateOfBirth.trim(),
            gender: gender.trim(),
            community: community.trim(),
            bloodGroup: bloodGroup.trim(),
            motherTongue: motherTongue.trim(),
            religion: religion.trim(),
            caste: caste.trim(),
            ...(updatedAddress ? { currentAddress: updatedAddress } : {}),
            ...(password
                ? { password, confirmPassword: confirmPassword || password }
                : {}),
        };

        setLocalOverride(updatedProfile);
        setUser?.(updatedProfile);
        try {
            await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedProfile));
        } catch {
            // Ignore storage write failure
        }
        setEditModalVisible(false);
    };

    const handleLogout = async () => {
        try {
            const signOutFn = logout || signOut;
            await signOutFn?.();
        } finally {
            navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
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
                                routes: [{ name: 'Login' }],
                            });
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            {/* Top Header */}
<View style={styles.topBar}>
  <TouchableOpacity
    style={styles.menuBtn}
    activeOpacity={0.8}
    onPress={() => setDrawerOpen(true)}
    accessibilityLabel="Open sidebar menu"
  >
    <Ionicons name="menu" size={25} color="#0F172A" />
  </TouchableOpacity>

  <View style={styles.brandCenter}>
    <View style={styles.profileBrandStack}>
      <Image
        source={require('../../../assets/brand-logo.png')}
        style={styles.profileBrandLogo}
        resizeMode="contain"
      />

      <View style={styles.profileBrandTitleRow}>
        <Text style={styles.profileBrandWord} numberOfLines={1}>
          ADMIZ
        </Text>

        <View style={styles.profileDualAContainer}>
          <Text style={styles.profileBrandWord}>A</Text>

          <View style={styles.profileDualATopClip} pointerEvents="none">
            <Text style={[styles.profileBrandWord, styles.profileDualASecondary]}>
              A
            </Text>
          </View>

          <View style={styles.profileDualACurveGap} pointerEvents="none">
            <Svg width={15} height={7} viewBox="0 0 24 12" fill="none">
              <Path
                d="M1 10.5C7 3.5 15 2.5 23 4.5"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </Svg>
          </View>
        </View>

        <Text
          style={[styles.profileBrandWord, styles.profileBrandLastN]}
          numberOfLines={1}
        >
          N
        </Text>
      </View>
    </View>
  </View>

  <View style={styles.rightSpacer} />
</View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Profile Summary Card with Student ID for Admin Lead Recognition */}
                <View style={styles.summaryCard}>
                    <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={30} color="#2563EB" />
                    </View>
                    <View style={styles.summaryTextWrap}>
                        <Text style={styles.studentName} numberOfLines={1}>
                            {student?.fullName || 'Student Name'}
                        </Text>
                        <Text style={styles.studentIdBadge} numberOfLines={1}>
                            Student ID: {student?.studentIdDisplay}
                        </Text>
                        <Text style={styles.studentMeta} numberOfLines={1}>
                            {student?.email || 'Email not provided'}
                        </Text>
                    </View>
                </View>

                {/* Personal Details Card with Edit button on top right of box */}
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
  activeOpacity={0.8}
  onPress={() => setEditModalVisible(true)}
>
  <Ionicons name="create-outline" size={16} color="#2563EB" />
  <Text style={styles.cardEditText}>Edit</Text>
</TouchableOpacity>
                    </View>

                    {personalFields.map((item) => {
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
  <View style={styles.modalOverlay}>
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
      >
        <Text style={styles.inputLabel}>Full Name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />

        <Text style={styles.inputLabel}>Email Address</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {/* Parent / Guardian Relationship Inline Dropdown */}
        <View style={styles.fieldBlock}>
          <Text style={styles.inputLabel}>Parent / Guardian Relationship</Text>
          <TouchableOpacity
            style={styles.selectorBox}
            activeOpacity={0.8}
            onPress={() =>
              setActiveEditPicker((prev) =>
                prev === 'relationship' ? null : 'relationship'
              )
            }
          >
            <Text style={[styles.selectorText, !parentRelationship && styles.placeholderText]}>
              {parentRelationship
                ? parentRelationship.charAt(0).toUpperCase() + parentRelationship.slice(1)
                : 'Select relationship'}
            </Text>
            <Ionicons
              name={activeEditPicker === 'relationship' ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#475569"
            />
          </TouchableOpacity>
          {activeEditPicker === 'relationship' && (
            <View style={styles.inlineDropdownList}>
              {editPickerOptions.map((opt) => {
                const selected = parentRelationship === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.pickerOptionRow,
                      selected && styles.pickerOptionSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleSelectEditOption(opt.value)}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        selected && styles.pickerOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Date of Birth Calendar */}
        <Text style={styles.inputLabel}>Date of Birth</Text>
        {Platform.OS === 'web' ? (
          <TextInput
            style={styles.input}
            value={dateOfBirth}
            onChangeText={setDateOfBirth}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94A3B8"
          />
        ) : (
          <>
            <TouchableOpacity
              style={styles.selectorBox}
              activeOpacity={0.8}
              onPress={() => setShowDobPicker((prev) => !prev)}
            >
              <Text style={[styles.selectorText, !dateOfBirth && styles.placeholderText]}>
                {dateOfBirth ? formatDisplayDob(dateOfBirth) : 'dd - mm - yyyy'}
              </Text>
              <Ionicons name="calendar-outline" size={19} color="#2563EB" />
            </TouchableOpacity>
            {showDobPicker && typeof DateTimePicker !== 'undefined' && (
              <DateTimePicker
                value={
                  /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
                    ? new Date(`${dateOfBirth}T00:00:00`)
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

        {/* Gender Inline Dropdown */}
        <View style={styles.fieldBlock}>
          <Text style={styles.inputLabel}>Gender</Text>
          <TouchableOpacity
            style={styles.selectorBox}
            activeOpacity={0.8}
            onPress={() =>
              setActiveEditPicker((prev) => (prev === 'gender' ? null : 'gender'))
            }
          >
            <Text style={[styles.selectorText, !gender && styles.placeholderText]}>
              {gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : 'Select gender'}
            </Text>
            <Ionicons
              name={activeEditPicker === 'gender' ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#475569"
            />
          </TouchableOpacity>
          {activeEditPicker === 'gender' && (
            <View style={styles.inlineDropdownList}>
              {editPickerOptions.map((opt) => {
                const selected = gender === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.pickerOptionRow,
                      selected && styles.pickerOptionSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleSelectEditOption(opt.value)}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        selected && styles.pickerOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Community Inline Dropdown */}
        <View style={styles.fieldBlock}>
          <Text style={styles.inputLabel}>Community</Text>
          <TouchableOpacity
            style={styles.selectorBox}
            activeOpacity={0.8}
            onPress={() =>
              setActiveEditPicker((prev) => (prev === 'community' ? null : 'community'))
            }
          >
            <Text style={[styles.selectorText, !community && styles.placeholderText]}>
              {community || 'Select community'}
            </Text>
            <Ionicons
              name={activeEditPicker === 'community' ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#475569"
            />
          </TouchableOpacity>
          {activeEditPicker === 'community' && (
            <View style={styles.inlineDropdownList}>
              {editPickerOptions.map((opt) => {
                const selected = community === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.pickerOptionRow,
                      selected && styles.pickerOptionSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleSelectEditOption(opt.value)}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        selected && styles.pickerOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Blood Group Inline Dropdown */}
        <View style={styles.fieldBlock}>
          <Text style={styles.inputLabel}>Blood Group</Text>
          <TouchableOpacity
            style={styles.selectorBox}
            activeOpacity={0.8}
            onPress={() =>
              setActiveEditPicker((prev) => (prev === 'bloodGroup' ? null : 'bloodGroup'))
            }
          >
            <Text style={[styles.selectorText, !bloodGroup && styles.placeholderText]}>
              {bloodGroup || 'Select blood group'}
            </Text>
            <Ionicons
              name={activeEditPicker === 'bloodGroup' ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#475569"
            />
          </TouchableOpacity>
          {activeEditPicker === 'bloodGroup' && (
            <View style={styles.inlineDropdownList}>
              {editPickerOptions.map((opt) => {
                const selected = bloodGroup === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.pickerOptionRow,
                      selected && styles.pickerOptionSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleSelectEditOption(opt.value)}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        selected && styles.pickerOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <Text style={styles.inputLabel}>Mother Tongue</Text>
        <TextInput
          style={styles.input}
          value={motherTongue}
          onChangeText={setMotherTongue}
        />

        <Text style={styles.inputLabel}>Religion</Text>
        <TextInput style={styles.input} value={religion} onChangeText={setReligion} />

        <Text style={styles.inputLabel}>Caste</Text>
        <TextInput style={styles.input} value={caste} onChangeText={setCaste} />

        <Text style={styles.inputLabel}>Address Line 1</Text>
<TextInput
  style={styles.input}
  value={addressLine1}
  onChangeText={setAddressLine1}
/>

{/* District Inline Dropdown */}
<Text style={styles.inputLabel}>District</Text>
<TouchableOpacity
  style={styles.selectorBox}
  activeOpacity={0.8}
  onPress={() =>
    setActiveEditPicker((prev) => (prev === 'district' ? null : 'district'))
  }
>
  <Text style={[styles.selectorText, !district && styles.placeholderText]}>
    {district || 'Select district'}
  </Text>
  <Ionicons
    name={activeEditPicker === 'district' ? 'chevron-up' : 'chevron-down'}
    size={18}
    color="#475569"
  />
</TouchableOpacity>

{activeEditPicker === 'district' && (
  <ScrollView
    style={[styles.inlineDropdownList, { maxHeight: 210 }]}
    nestedScrollEnabled
    keyboardShouldPersistTaps="handled"
  >
    {editPickerOptions.map((opt) => {
      const selected = district === opt.value;
      return (
        <TouchableOpacity
          key={opt.value}
          style={[
            styles.pickerOptionRow,
            selected && styles.pickerOptionSelected,
          ]}
          activeOpacity={0.8}
          onPress={() => handleSelectEditOption(opt.value)}
        >
          <Text
            style={[
              styles.pickerOptionText,
              selected && styles.pickerOptionTextSelected,
            ]}
          >
            {opt.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
)}

<Text style={styles.inputLabel}>Pincode</Text>
<TextInput
  style={styles.input}
  value={pincode}
  onChangeText={setPincode}
  keyboardType="number-pad"
/>

        {/* Password with inline right-side Show/Hide */}
        <Text style={styles.inputLabel}>Password</Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            placeholder="Enter password"
            placeholderTextColor="#94A3B8"
          />
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        {/* Confirm Password with inline right-side Show/Hide */}
        <Text style={styles.inputLabel}>Confirm Password</Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            autoCapitalize="none"
            placeholder="Confirm password"
            placeholderTextColor="#94A3B8"
          />
          <TouchableOpacity
            onPress={() => setShowConfirmPassword((prev) => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.toggleText}>{showConfirmPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSavePersonalDetails}>
          <Text style={styles.saveBtnText}>Save Personal Details</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  </View>
</Modal>

            <DashboardSidebarDrawer
                visible={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                activeKey="Dashboard"
                studentName={student?.fullName || 'Student Profile'}
                studentSubtitle={student?.studentIdDisplay || student?.email || ''}
                onSelectRoute={(routeKey) => {
                    if (routeKey === 'Dashboard') return;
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

brandCenter: {
  alignItems: 'center',
  justifyContent: 'center',
},
profileBrandStack: {
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 2,
},
profileBrandLogo: {
  width: 34,
  height: 26,
},
profileBrandTitleRow: {
  flexDirection: 'row',
  flexWrap: 'nowrap',
  alignItems: 'baseline',
  justifyContent: 'center',
  paddingRight: 6,
},
profileDualAContainer: {
  position: 'relative',
  justifyContent: 'center',
  alignItems: 'center',
},
profileDualATopClip: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: '52%',
  overflow: 'hidden',
},
profileDualASecondary: {
  color: '#0284c7',
},
profileDualACurveGap: {
  position: 'absolute',
  top: '36%',
  left: 0,
  right: 0,
  alignItems: 'center',
  justifyContent: 'center',
},
profileBrandLastN: {
  paddingRight: 5,
  marginRight: 1,
},
profileBrandWord: {
  fontFamily: 'Prompt_800ExtraBold',
  fontWeight: '800',
  fontStyle: 'italic',
  fontSize: 15.5,
  lineHeight: 19,
  color: '#071d49',
  letterSpacing: -0.2,
  textTransform: 'uppercase',
  includeFontPadding: false,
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
  padding: 6,
  minWidth: 36,
  minHeight: 36,
  alignItems: 'flex-start',
  justifyContent: 'center',
},
rightSpacer: {
  minWidth: 36,
},
brandCenter: {
  alignItems: 'center',
  justifyContent: 'center',
},
topBrandLogo: {
  width: 32,
  height: 32,
},
brandText: {
  fontFamily: 'Prompt_800ExtraBold',
  fontSize: 17,
  color: '#071d49',
  letterSpacing: 0.4,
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
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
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
        maxHeight: '86%',
        padding: 16,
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
    inputLabel: {
        fontFamily: 'Prompt_600SemiBold',
        fontSize: 12.5,
        color: '#334155',
        marginTop: 4,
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
    saveBtn: {
        backgroundColor: '#2563EB',
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 14,
    },
    saveBtnText: {
        fontFamily: 'Prompt_700Bold',
        fontSize: 14.5,
        color: '#FFFFFF',
    },

    selectorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 11,
        backgroundColor: '#FFFFFF',
    },
    selectorText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#0F172A',
    },
    placeholderText: {
        color: '#94A3B8',
    },
    passwordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        backgroundColor: '#FFFFFF',
    },
    passwordInput: {
        flex: 1,
        paddingVertical: 9,
        fontSize: 14,
        color: '#0F172A',
    },
    toggleText: {
        fontFamily: 'Prompt_700Bold',
        fontSize: 12.5,
        color: '#2563EB',
        marginLeft: 8,
    },
    pickerSheet: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        maxHeight: '65%',
        padding: 16,
    },
    inlineDropdownList: {
  marginTop: 6,
  borderWidth: 1.5,
  borderColor: '#BFDBFE',
  borderRadius: 12,
  backgroundColor: '#FFFFFF',
  paddingVertical: 4,
  paddingHorizontal: 6,
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 6,
  elevation: 2,
},
pickerOptionRow: {
  paddingVertical: 10,
  paddingHorizontal: 12,
  borderRadius: 8,
},
pickerOptionText: {
  fontSize: 14,
  fontWeight: '500',
  color: '#1E293B',
},
pickerOptionSelected: {
  backgroundColor: '#EFF6FF',
},
pickerOptionTextSelected: {
  color: '#1D4ED8',
  fontWeight: '700',
},
});