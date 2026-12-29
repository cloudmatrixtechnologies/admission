import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

function extractExplicitStudentProfileId(authUser) {
  const candidates = [
    authUser?.studentProfileId,
    authUser?.studentIdMongo,
    authUser?.student?.id,
    authUser?.student?._id,
  ];
  for (const c of candidates) {
    const clean = String(c || '').trim();
    if (isMongoObjectId(clean)) return clean;
  }
  return '';
}

async function uploadPhotoMultipartWithXhr({
  url,
  token,
  fileUri,
  fileName,
  mimeType,
}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);

    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.onload = () => {
      let parsed = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        parsed = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(
          new Error(
            parsed?.message || `Upload failed with status ${xhr.status}`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading student photo.'));
    };

    const formData = new FormData();
    formData.append('photo', {
      uri: fileUri,
      name: fileName,
      type: mimeType,
    });

    xhr.send(formData);
  });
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
  wishlistCount = 0,
  onSelectRoute,
  onLogout,
  onDeleteAccount,
  postLogoutRoute = 'MainTabs',
}) {
  const navigation = useNavigation();
  const { user, setUser } = useMobileAuth();
  const isParentHeader = activeKey === 'ParentDashboardScreen';

  const navItems = useMemo(() => {
    if (user?.role !== 'parent') return PRIMARY_NAV;
    return [
      {
        key: 'ParentDashboardScreen',
        label: 'Parent Dashboard',
        icon: 'people-outline',
        activeIcon: 'people',
      },
      ...PRIMARY_NAV,
    ];
  }, [user?.role]);

  const [authToken, setAuthToken] = useState('');
  const [backendStudentId, setBackendStudentId] = useState('');
  const [internalUploading, setInternalUploading] = useState(false);
  const [photoCacheBuster, setPhotoCacheBuster] = useState(0);
  const [backendPhotoUri, setBackendPhotoUri] = useState('');
  const [localPhotoFailed, setLocalPhotoFailed] = useState(false);
  const [backendPhotoFailed, setBackendPhotoFailed] = useState(false);
  const [photoMenuVisible, setPhotoMenuVisible] = useState(false);
  const [photoViewerVisible, setPhotoViewerVisible] = useState(false);

  const isUploading = Boolean(uploadingPhotoProp || internalUploading);

  const resolvedMongoId = useMemo(() => {
    if (isMongoObjectId(backendStudentId)) return backendStudentId;
    return extractExplicitStudentProfileId(user);
  }, [backendStudentId, user]);

  const ensureStudentId = useCallback(async () => {
    if (isMongoObjectId(backendStudentId)) {
      return backendStudentId;
    }

    const explicitId = extractExplicitStudentProfileId(user);
    if (explicitId) {
      setBackendStudentId(explicitId);
      return explicitId;
    }

    if (!USE_MOCK_AUTH) {
      const listRes = await apiRequest('/students');
      const firstStudent = Array.isArray(listRes?.students)
        ? listRes.students[0]
        : null;
      const fetchedId = String(
        firstStudent?.id || firstStudent?._id || ''
      ).trim();

      if (isMongoObjectId(fetchedId)) {
        setBackendStudentId(fetchedId);

        if (user && user.studentProfileId !== fetchedId) {
          const updatedUser = {
            ...user,
            studentProfileId: fetchedId,
            ...(firstStudent?.studentId
              ? { studentIdDisplay: firstStudent.studentId }
              : {}),
          };
          setUser?.(updatedUser);
          AsyncStorage.setItem(
            USER_STORAGE_KEY,
            JSON.stringify(updatedUser)
          ).catch(() => {});
        }

        return fetchedId;
      }
    }

    return '';
  }, [backendStudentId, user, setUser]);

  useEffect(() => {
    let active = true;

    getAuthToken()
      .then((t) => {
        if (active && t) setAuthToken(t);
      })
      .catch(() => {});

    ensureStudentId().catch(() => {});

    return () => {
      active = false;
    };
  }, [user, visible, ensureStudentId]);

  useEffect(() => {
    setLocalPhotoFailed(false);
  }, [user?.localPhotoUri, user?.student?.localPhotoUri, avatarUri]);

  useEffect(() => {
    if (USE_MOCK_AUTH || !resolvedMongoId || isParentHeader) return;

    let active = true;
    setBackendPhotoFailed(false);

    const url = `${API_BASE_URL}/students/${resolvedMongoId}/photo${
      photoCacheBuster ? `?t=${photoCacheBuster}` : ''
    }`;

    (async () => {
      try {
        const latestToken = (await getAuthToken().catch(() => '')) || authToken;
        const headers = {};
        if (latestToken) {
          headers.Authorization = `Bearer ${latestToken}`;
        }

        const res = await fetch(url, {
          method: 'GET',
          headers,
          credentials: 'include',
        });

        if (!active) return;

        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok) {
          setBackendPhotoUri('');
          setBackendPhotoFailed(true);
          return;
        }

        if (res.url && res.url !== url) {
          setBackendPhotoUri(res.url);
          setBackendPhotoFailed(false);
          return;
        }

        if (ct.includes('application/json')) {
          const json = await res.json().catch(() => ({}));
          const remoteUrl =
            json?.url || json?.photoUrl || json?.signedUrl || json?.data?.url || '';
          if (remoteUrl) {
            setBackendPhotoUri(remoteUrl);
            setBackendPhotoFailed(false);
          } else {
            setBackendPhotoFailed(true);
          }
          return;
        }

        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          if (!active || typeof reader.result !== 'string') return;
          let dataUri = reader.result;
          if (dataUri.startsWith('data:application/octet-stream')) {
            const safeMime = ct.startsWith('image/')
              ? ct.split(';')[0]
              : 'image/jpeg';
            dataUri = dataUri.replace(
              'data:application/octet-stream',
              `data:${safeMime}`
            );
          }
          setBackendPhotoUri(dataUri);
          setBackendPhotoFailed(false);
        };
        reader.onerror = () => {
          if (active) setBackendPhotoFailed(true);
        };
        reader.readAsDataURL(blob);
      } catch {
        if (active) setBackendPhotoFailed(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [resolvedMongoId, photoCacheBuster, isParentHeader]);

  const activeLocalUri =
    user?.localPhotoUri || user?.student?.localPhotoUri || avatarUri || '';

  const resolvedAvatarSource = useMemo(() => {
    if (isParentHeader) return null;
    if (activeLocalUri && !localPhotoFailed) {
      return { uri: activeLocalUri };
    }
    if (avatarSource && !backendPhotoFailed) {
      return avatarSource;
    }
    if (backendPhotoUri && !backendPhotoFailed) {
      return { uri: backendPhotoUri };
    }
    return null;
  }, [
    isParentHeader,
    activeLocalUri,
    localPhotoFailed,
    avatarSource,
    backendPhotoUri,
    backendPhotoFailed,
  ]);

  const handleAvatarImageError = () => {
    if (activeLocalUri && !localPhotoFailed) {
      setLocalPhotoFailed(true);
    } else {
      setBackendPhotoFailed(true);
    }
  };

  const handleInternalPhotoUpload = async () => {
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
        const targetStudentId = await ensureStudentId();

        if (!isMongoObjectId(targetStudentId)) {
          Alert.alert(
            'Profile Not Ready',
            'Student profile ID is not available yet.'
          );
          return;
        }

        const latestToken = (await getAuthToken()) || authToken;
        if (latestToken) setAuthToken(latestToken);

        await uploadPhotoMultipartWithXhr({
          url: `${API_BASE_URL}/students/${targetStudentId}/photo`,
          token: latestToken,
          fileUri: asset.uri,
          fileName,
          mimeType,
        });

        setBackendPhotoFailed(false);
        setPhotoCacheBuster(Date.now());
      }

      setLocalPhotoFailed(false);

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
              <View style={styles.avatarWrap}>
                <TouchableOpacity
                  style={styles.avatarCircle}
                  activeOpacity={isParentHeader ? 1 : 0.85}
                  onPress={() => {
                    if (!isParentHeader) setPhotoViewerVisible(true);
                  }}
                  disabled={isUploading || isParentHeader}
                  accessibilityLabel={
                    isParentHeader
                      ? 'Parent account icon'
                      : 'View student profile photo'
                  }
                >
                  {isParentHeader ? (
                    <Ionicons name="shield-checkmark" size={28} color="#1D4ED8" />
                  ) : isUploading ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : resolvedAvatarSource ? (
                    <Image
                      source={resolvedAvatarSource}
                      style={styles.avatarImg}
                      onError={handleAvatarImageError}
                    />
                  ) : (
                    <Ionicons name="person" size={28} color="#2563EB" />
                  )}
                </TouchableOpacity>

                {!isParentHeader ? (
                  <TouchableOpacity
                    style={styles.cameraBadge}
                    activeOpacity={0.85}
                    onPress={() => setPhotoMenuVisible(true)}
                    disabled={isUploading}
                    accessibilityLabel="Profile photo options"
                  >
                    <Ionicons name="camera" size={11} color="#FFFFFF" />
                  </TouchableOpacity>
                ) : null}
              </View>

              <Text style={styles.studentName} numberOfLines={1}>
                {studentName || user?.fullName || 'Student Profile'}
              </Text>
              {studentSubtitle || user?.studentIdDisplay ? (
                <Text style={styles.studentSub} numberOfLines={1}>
                  {studentSubtitle || user?.studentIdDisplay}
                </Text>
              ) : null}
            </View>

            <View style={styles.navGroup}>
              {navItems.map((item) => {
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
                      if (item.key === 'HelpSupport') {
                        navigation.navigate('MainTabs', { screen: 'Contact' });
                        return;
                      }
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

        {!isParentHeader && photoMenuVisible ? (
          <TouchableOpacity
            style={[StyleSheet.absoluteFillObject, styles.photoMenuBackdrop]}
            activeOpacity={1}
            onPress={() => setPhotoMenuVisible(false)}
          >
            <View
              style={styles.photoMenuCard}
              onStartShouldSetResponder={() => true}
            >
              <View style={styles.photoMenuHeader}>
                <Text style={styles.photoMenuTitle}>Profile Photo</Text>
                <TouchableOpacity
                  onPress={() => setPhotoMenuVisible(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Close profile photo options"
                >
                  <Ionicons name="close" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.photoMenuOption}
                activeOpacity={0.8}
                onPress={() => {
                  setPhotoMenuVisible(false);
                  setPhotoViewerVisible(true);
                }}
              >
                <View
                  style={[styles.photoMenuIconWrap, styles.photoMenuViewIconWrap]}
                >
                  <Ionicons name="eye-outline" size={18} color="#0F172A" />
                </View>
                <Text style={styles.photoMenuOptionText}>View Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.photoMenuOption, styles.photoMenuUploadOption]}
                activeOpacity={0.8}
                onPress={() => {
                  setPhotoMenuVisible(false);
                  setTimeout(() => {
                    void handleInternalPhotoUpload();
                  }, 150);
                }}
              >
                <View
                  style={[
                    styles.photoMenuIconWrap,
                    styles.photoMenuUploadIconWrap,
                  ]}
                >
                  <Ionicons
                    name="cloud-upload-outline"
                    size={18}
                    color="#2563EB"
                  />
                </View>
                <Text
                  style={[styles.photoMenuOptionText, styles.photoMenuUploadText]}
                >
                  Upload Profile
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ) : null}

        {!isParentHeader && photoViewerVisible ? (
          <View
            style={[StyleSheet.absoluteFillObject, styles.photoViewerBackdrop]}
          >
            <View style={styles.photoViewerHeader}>
              <Text style={styles.photoViewerTitle} numberOfLines={1}>
                {studentName || user?.fullName || 'Student Profile'}
              </Text>
              <TouchableOpacity
                style={styles.photoViewerCloseBtn}
                onPress={() => setPhotoViewerVisible(false)}
                accessibilityLabel="Close profile photo viewer"
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.photoViewerBody}>
              {resolvedAvatarSource ? (
                <Image
                  source={resolvedAvatarSource}
                  style={styles.photoViewerImg}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.photoViewerFallbackCircle}>
                  <Ionicons name="person" size={64} color="#2563EB" />
                </View>
              )}
            </View>
          </View>
        ) : null}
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
  photoMenuBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  photoMenuCard: {
    width: '100%',
    maxWidth: 310,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
  },
  photoMenuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  photoMenuTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 15.5,
    color: '#0F172A',
  },
  photoMenuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  photoMenuUploadOption: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  photoMenuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoMenuViewIconWrap: {
    backgroundColor: '#E2E8F0',
  },
  photoMenuUploadIconWrap: {
    backgroundColor: '#DBEAFE',
  },
  photoMenuOptionText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 14,
    color: '#0F172A',
  },
  photoMenuUploadText: {
    fontFamily: 'Prompt_700Bold',
    color: '#2563EB',
  },
  photoViewerBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(2, 6, 23, 0.95)',
    paddingTop: 44,
    paddingBottom: 28,
    paddingHorizontal: 16,
  },
  photoViewerHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  photoViewerTitle: {
    flex: 1,
    fontFamily: 'Prompt_700Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  photoViewerCloseBtn: {
    padding: 6,
  },
  photoViewerBody: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoViewerImg: {
    width: '100%',
    height: 360,
    borderRadius: 12,
  },
  photoViewerFallbackCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});