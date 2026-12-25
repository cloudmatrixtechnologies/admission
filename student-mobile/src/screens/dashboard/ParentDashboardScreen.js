import React, { useCallback, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import AccountDeletionModal from '../../components/dashboard/AccountDeletionModal';

const USER_STORAGE_KEY = 'admizan_mobile_user';

export default function ParentDashboardScreen({ navigation }) {
  const { user, setUser, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(false);

  // Password confirmation modal before adding another student
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [parentPassword, setParentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Add Child form modal state (POST /students)
  const [addChildModalVisible, setAddChildModalVisible] = useState(false);
  const [childFullName, setChildFullName] = useState('');
  const [childEmail, setChildEmail] = useState('');
  const [childDob, setChildDob] = useState('');
  const [childGender, setChildGender] = useState('male');
  const [childRelationship, setChildRelationship] = useState('father');
  const [childCommunity, setChildCommunity] = useState('BC');
  const [childBloodGroup, setChildBloodGroup] = useState('O+');
  const [childMotherTongue, setChildMotherTongue] = useState('');
  const [childReligion, setChildReligion] = useState('');
  const [childCaste, setChildCaste] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [addChildError, setAddChildError] = useState('');

  const activeStudentId =
    user?.studentProfileId || user?.student?.id || user?.student?._id || '';

  const loadChildren = useCallback(async () => {
    if (USE_MOCK_AUTH || !user) {
      setChildren([]);
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/students');
      const list = Array.isArray(res?.students) ? res.students : [];
      setChildren(list);
    } catch {
      setChildren([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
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

  const openAddChildFlow = () => {
    setParentPassword('');
    setShowPassword(false);
    setPasswordError('');
    setPasswordModalVisible(true);
  };

  const handleVerifyParentPassword = async () => {
    if (!parentPassword.trim()) {
      setPasswordError('Please enter your parent account password.');
      return;
    }

    setVerifyingPassword(true);
    setPasswordError('');
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest('/auth/login', {
          method: 'POST',
          skipAuthRefresh: true,
          body: {
            mobileNumber: String(user?.mobileNumber || '').trim(),
            mobileCountry: String(user?.mobileCountry || 'IN').toUpperCase(),
            password: parentPassword,
          },
        });
      }

      setPasswordModalVisible(false);
      setAddChildError('');
      setAddChildModalVisible(true);
    } catch (err) {
      setPasswordError(
        err?.message || 'Incorrect parent password. Please try again.'
      );
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleSubmitAddChild = async () => {
    const cleanName = childFullName.trim();
    const cleanEmail = childEmail.trim().toLowerCase();
    const cleanDob = childDob.trim();

    if (!cleanName) {
      setAddChildError('Student full name is required.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      setAddChildError('Date of birth must be in YYYY-MM-DD format.');
      return;
    }

    const payload = {
      parentRelationship: childRelationship,
      fullName: cleanName,
      dateOfBirth: cleanDob,
      gender: childGender,
      community: childCommunity,
      bloodGroup: childBloodGroup,
      ...(cleanEmail ? { email: cleanEmail } : {}),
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
      setChildFullName('');
      setChildEmail('');
      setChildDob('');
      setChildMotherTongue('');
      setChildReligion('');
      setChildCaste('');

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

  const handleLogout = async () => {
    try {
      await (logout || signOut)?.();
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  const handleDeleteAccount = () => setDeleteModalVisible(true);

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
              Tap + Add to link another student under this parent account.
            </Text>
          </View>
        ) : (
          children.map((child) => {
            const childId = String(child?.id || child?._id || '');
            const isActive = childId && childId === activeStudentId;
            return (
              <TouchableOpacity
                key={childId}
                style={[styles.childCard, isActive && styles.childCardActive]}
                activeOpacity={0.85}
                onPress={() => handleSelectChild(child)}
              >
                <View style={styles.childAvatar}>
                  <Ionicons name="person" size={22} color="#2563EB" />
                </View>
                <View style={styles.childInfo}>
                  <Text style={styles.childName} numberOfLines={1}>
                    {child?.fullName || 'Student Profile'}
                  </Text>
                  <Text style={styles.childMeta} numberOfLines={1}>
                    ID: {child?.studentId || childId}
                  </Text>
                </View>
                {isActive ? (
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>Active</Text>
                  </View>
                ) : (
                  <Ionicons name="chevron-forward" size={18} color="#64748B" />
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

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
              <Text style={styles.modalTitle}>Confirm Parent Password</Text>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              Enter your parent account password to continue adding a student.
            </Text>

            {passwordError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{passwordError}</Text>
              </View>
            ) : null}

            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Parent account password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={parentPassword}
                onChangeText={setParentPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Text style={styles.toggleText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                verifyingPassword && styles.btnDisabled,
              ]}
              onPress={handleVerifyParentPassword}
              disabled={verifyingPassword}
            >
              {verifyingPassword ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Verify & Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
          <View style={[styles.modalCard, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Student Profile</Text>
              <TouchableOpacity onPress={() => setAddChildModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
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

              <Text style={styles.modalSub}>Date of Birth (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="2008-05-14"
                placeholderTextColor="#94A3B8"
                value={childDob}
                onChangeText={setChildDob}
              />

              <Text style={styles.modalSub}>Email Address</Text>
              <TextInput
                style={styles.formInput}
                placeholder="student@example.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={childEmail}
                onChangeText={setChildEmail}
              />

              <Text style={styles.modalSub}>Relationship</Text>
              <View style={styles.chipRow}>
                {['father', 'mother', 'guardian'].map((rel) => (
                  <TouchableOpacity
                    key={rel}
                    style={[
                      styles.chip,
                      childRelationship === rel && styles.chipActive,
                    ]}
                    onPress={() => setChildRelationship(rel)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        childRelationship === rel && styles.chipTextActive,
                      ]}
                    >
                      {rel.charAt(0).toUpperCase() + rel.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalSub}>Gender</Text>
              <View style={styles.chipRow}>
                {['male', 'female', 'other'].map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={[
                      styles.chip,
                      childGender === g && styles.chipActive,
                    ]}
                    onPress={() => setChildGender(g)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        childGender === g && styles.chipTextActive,
                      ]}
                    >
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalSub}>Community</Text>
              <View style={styles.chipRow}>
                {['OC', 'BC', 'MBC', 'SC', 'ST'].map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.chip,
                      childCommunity === c && styles.chipActive,
                    ]}
                    onPress={() => setChildCommunity(c)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        childCommunity === c && styles.chipTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  childCardActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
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
    marginBottom: 8,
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  chipText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#2563EB' },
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
});