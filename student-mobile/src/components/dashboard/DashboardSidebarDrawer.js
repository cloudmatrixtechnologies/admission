import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../context/MobileAuthContext';
import {
  API_BASE_URL,
  apiRequest,
  getAuthToken,
  USE_MOCK_AUTH,
} from '../../services/mobileApiClient';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const BRAND_LOGO = require('../../../assets/brand_icon.png');
const ALLOWED_PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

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

const PRIMARY_NAV = [
  {
    key: 'DashboardOverviewScreen',
    label: 'Personal Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
  {
    key: 'EducationHistoryScreen',
    label: 'Education History',
    icon: 'school-outline',
    activeIcon: 'school',
  },
  {
    key: 'AcademicMarksScreen',
    label: 'Academic Results',
    icon: 'ribbon-outline',
    activeIcon: 'ribbon',
  },
  {
    key: 'DocumentsScreen',
    label: 'Documents',
    icon: 'document-text-outline',
    activeIcon: 'document-text',
  },
  {
    key: 'MyApplications',
    label: 'My Applications',
    icon: 'list-outline',
    activeIcon: 'list',
  },
  {
    key: 'Wishlist',
    label: 'Wishlist',
    icon: 'heart-outline',
    activeIcon: 'heart',
  },
];

const SECONDARY_NAV = [
  { key: 'HelpSupport', label: 'Help & Support', icon: 'help-circle-outline' },
];

export default function DashboardSidebarDrawer({
  visible,
  onClose,
  activeKey = 'DashboardOverviewScreen',
  studentName = 'Student Profile',
  studentSubtitle = '',
  avatarUri = '',
  avatarSource = null,
  uploadingPhoto: uploadingPhotoProp = false,
  onChangePhoto,
  wishlistCount = 0,
  onSelectRoute,
  onLogout,
  onDeleteAccount,
  postLogoutRoute = 'MainTabs',
}) {
  const navigation = useNavigation();
  const { user, setUser } = useMobileAuth();
  const [authToken, setAuthToken] = useState('');
  const [internalUploading, setInternalUploading] = useState(false);
  const [photoCacheBuster, setPhotoCacheBuster] = useState(0);
  const [photoLoadError, setPhotoLoadError] = useState(false);

  const isUploading = Boolean(uploadingPhotoProp || internalUploading);

  useEffect(() => {
    getAuthToken().then((t) => {
      if (t) setAuthToken(t);
    });
  }, [user, visible]);

  const resolvedMongoId = useMemo(() => {
    const candidate =
      user?.student?.id || user?.student?._id || user?.id || user?._id || '';
    return isMongoObjectId(candidate) ? String(candidate) : '';
  }, [user]);

  const resolvedAvatarSource = useMemo(() => {
    if (avatarSource) return avatarSource;
    if (avatarUri) return { uri: avatarUri };
    const localUri = user?.localPhotoUri || user?.student?.localPhotoUri;
    if (localUri) return { uri: localUri };
    if (!USE_MOCK_AUTH && resolvedMongoId && authToken && !photoLoadError) {
      const query = photoCacheBuster ? `?t=${photoCacheBuster}` : '';
      return {
        uri: `${API_BASE_URL}/students/${resolvedMongoId}/photo${query}`,
        headers: { Authorization: `Bearer ${authToken}` },
      };
    }
    return null;
  }, [
    avatarSource,
    avatarUri,
    user?.localPhotoUri,
    user?.student?.localPhotoUri,
    resolvedMongoId,
    authToken,
    photoLoadError,
    photoCacheBuster,
  ]);

  const handleInternalPhotoUpload = async () => {
    if (onChangePhoto) {
      onChangePhoto();
      return;
    }
    if (internalUploading) return;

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

      setInternalUploading(true);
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

      const nextAuthUser = {
        ...(user || {}),
        localPhotoUri: nextPhotoUri,
        hasPhoto: true,
        ...(user?.student
          ? {
              student: {
                ...user.student,
                localPhotoUri: nextPhotoUri,
                hasPhoto: true,
              },
            }
          : {}),
      };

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
      setInternalUploading(false);
    }
  };

  const handleLogoutPress = async () => {
    onClose?.();
    await onLogout?.();
    navigation.reset({
      index: 0,
      routes: [{ name: postLogoutRoute }],
    });
  };

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlayRoot}>
        <SafeAreaView style={styles.drawerPanel} edges={['top', 'bottom', 'left']}>
          <View style={styles.drawerTopBar}>
            <View style={styles.brandBadge}>
              <Image
                source={BRAND_LOGO}
                style={styles.brandLogoImg}
                resizeMode="contain"
              />
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              accessibilityLabel="Close sidebar"
            >
              <Ionicons name="close" size={22} color="#334155" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.studentCard}>
              <TouchableOpacity
                style={styles.avatarWrap}
                activeOpacity={0.8}
                onPress={handleInternalPhotoUpload}
                disabled={isUploading}
                accessibilityLabel="Change student profile photo"
              >
                <View style={styles.avatarCircle}>
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : resolvedAvatarSource ? (
                    <Image
                      source={resolvedAvatarSource}
                      style={styles.avatarImg}
                      onError={() => setPhotoLoadError(true)}
                    />
                  ) : (
                    <Ionicons name="person" size={28} color="#2563EB" />
                  )}
                </View>
                <View style={styles.cameraBadge}>
                  <Ionicons name="camera" size={11} color="#FFFFFF" />
                </View>
              </TouchableOpacity>

              <Text style={styles.studentName} numberOfLines={1}>
                {studentName || user?.fullName || 'Student Profile'}
              </Text>
              {studentSubtitle || user?.studentIdDisplay || user?.studentId ? (
                <Text style={styles.studentSub} numberOfLines={1}>
                  {studentSubtitle || user?.studentIdDisplay || user?.studentId}
                </Text>
              ) : null}
            </View>

            <View style={styles.navGroup}>
              {PRIMARY_NAV.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.8}
                    style={[styles.navRow, isActive && styles.navRowActive]}
                    onPress={() => {
                      onClose?.();
                      onSelectRoute?.(item.key);
                    }}
                  >
                    <Ionicons
                      name={isActive ? item.activeIcon : item.icon}
                      size={20}
                      color={isActive ? '#2563EB' : '#334155'}
                    />
                    <Text
                      style={[styles.navLabel, isActive && styles.navLabelActive]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {item.key === 'Wishlist' && wishlistCount > 0 && (
                      <View style={styles.countPill}>
                        <Text style={styles.countPillText}>{wishlistCount}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.divider} />

            <View style={styles.navGroup}>
              {SECONDARY_NAV.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.8}
                    style={[styles.navRow, isActive && styles.navRowActive]}
                    onPress={() => {
                      onClose?.();
                      onSelectRoute?.(item.key);
                    }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={20}
                      color={isActive ? '#2563EB' : '#334155'}
                    />
                    <Text
                      style={[styles.navLabel, isActive && styles.navLabelActive]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footerWrap}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.logoutBtn}
              onPress={handleLogoutPress}
            >
              <Ionicons name="log-out-outline" size={20} color="#DC2626" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.deleteAccountBtn}
              onPress={() => {
                onClose?.();
                onDeleteAccount?.();
              }}
            >
              <Ionicons name="trash-outline" size={19} color="#991B1B" />
              <Text style={styles.deleteAccountText}>Delete Account</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  drawerPanel: {
    width: '78%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    height: '100%',
    paddingTop: Platform.OS === 'android' ? 10 : 0,
    justifyContent: 'space-between',
  },
  backdrop: {
    flex: 1,
  },
  drawerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  brandBadge: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  brandLogoImg: {
    width: 112,
    height: 32,
  },
  closeBtn: {
    padding: 6,
  },
  drawerScroll: {
    flex: 1,
  },
  drawerScrollContent: {
    padding: 14,
    gap: 12,
  },
  studentCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  cameraBadge: {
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
  studentName: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 15.5,
    color: '#0F172A',
  },
  studentSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  navGroup: {
    gap: 4,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  navRowActive: {
    backgroundColor: '#EFF6FF',
  },
  navLabel: {
    flex: 1,
    fontFamily: 'Prompt_500Medium',
    fontSize: 14,
    color: '#334155',
  },
  navLabelActive: {
    fontFamily: 'Prompt_700Bold',
    color: '#2563EB',
  },
  countPill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countPillText: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 11.5,
    color: '#1D4ED8',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  footerWrap: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
  },
  logoutText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 14,
    color: '#DC2626',
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFF5F5',
  },
  deleteAccountText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13.5,
    color: '#991B1B',
  },
});