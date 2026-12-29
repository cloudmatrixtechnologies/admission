import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';

const APPLICATIONS_STORAGE_KEY = 'admizan_mobile_applications';

function getStorageKey(studentId) {
  return studentId
    ? `${APPLICATIONS_STORAGE_KEY}_${studentId}`
    : APPLICATIONS_STORAGE_KEY;
}

function formatStatusLabel(status = '') {
  const normalized = String(status || 'pending').toLowerCase();
  const labels = {
    pending: 'Pending',
    under_review: 'Under Review',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    submitted: 'Submitted',
  };
  return labels[normalized] || status;
}

function getStatusBadgeStyle(status = '') {
  const normalized = String(status || 'pending').toLowerCase();
  if (normalized === 'approved') {
    return { bg: '#DCFCE7', text: '#15803D' };
  }
  if (normalized === 'rejected' || normalized === 'cancelled') {
    return { bg: '#FEE2E2', text: '#B91C1C' };
  }
  if (normalized === 'under_review') {
    return { bg: '#FEF3C7', text: '#B45309' };
  }
  return { bg: '#DBEAFE', text: '#1D4ED8' };
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function MyApplicationsScreen({ navigation }) {
  const { user, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const resolveStudentId = useCallback(async () => {
    const directId = user?.student?.id || user?.student?._id;
    if (directId) return String(directId);

    if (!USE_MOCK_AUTH && user?.role === 'parent') {
      const listRes = await apiRequest('/students').catch(() => null);
      const firstStudent = Array.isArray(listRes?.students)
        ? listRes.students[0]
        : null;
      if (firstStudent?.id || firstStudent?._id) {
        return String(firstStudent.id || firstStudent._id);
      }
    }

    if (user?.role === 'student') {
      return String(user?.studentId || user?.id || user?._id || '');
    }

    return '';
  }, [user]);

  const loadApplications = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage('');

      let storageKey = APPLICATIONS_STORAGE_KEY;

      try {
        const studentId = await resolveStudentId();
        storageKey = getStorageKey(studentId);

        if (!USE_MOCK_AUTH) {
          const endpoint = studentId
            ? `/applications/student/${studentId}`
            : '/applications';
          const res = await apiRequest(endpoint, { method: 'GET' });
          const list =
            res?.data || res?.applications || res?.data?.applications || [];

          if (Array.isArray(list)) {
            setApplications(list);
            await AsyncStorage.setItem(storageKey, JSON.stringify(list)).catch(
              () => {}
            );
            return;
          }
        }

        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setApplications(parsed);
        }
      } catch (err) {
        try {
          const raw = await AsyncStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setApplications(parsed);
          }
        } catch {
          // Ignore cache read error
        }
        setErrorMessage(
          err?.message || 'Unable to refresh applications. Showing cached copy.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [resolveStudentId]
  );

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleLogout = async () => {
    try {
      await (logout || signOut)?.();
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.menuBtn} onPress={() => setDrawerOpen(true)}>
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Applications</Text>
        <View style={styles.rightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadApplications({ isRefresh: true })}
          />
        }
      >
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Submitted Applications</Text>
          <Text style={styles.sectionSub}>
            Track your college admission requests and application status.
          </Text>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="information-circle-outline" size={18} color="#B45309" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {loading && applications.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#2563EB" />
              <Text style={styles.loadingText}>Loading applications...</Text>
            </View>
          ) : applications.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="document-text-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No applications submitted yet</Text>
              <Text style={styles.emptySub}>
                Complete your 4 profile sections and explore colleges to apply.
              </Text>
              <TouchableOpacity
                style={styles.ctaBtn}
                onPress={() => navigation.navigate('MainTabs')}
              >
                <Text style={styles.ctaBtnText}>Explore Colleges</Text>
              </TouchableOpacity>
            </View>
          ) : (
            applications.map((item, idx) => {
              const rawStatus =
                item.applicationStatus || item.status || 'pending';
              const badge = getStatusBadgeStyle(rawStatus);
              const collegeName =
                item.college?.collegeName ||
                item.collegeName ||
                item.college?.name ||
                'College Application';
              const courseName =
                item.course?.courseName ||
                item.courseName ||
                item.course ||
                'Selected Program';
              const appliedLabel = formatDate(item.appliedAt || item.createdAt);

              return (
                <View key={item._id || item.id || idx} style={styles.appItem}>
                  <View style={styles.appTopRow}>
                    <Text style={styles.appTitle} numberOfLines={2}>
                      {collegeName}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.text }]}>
                        {formatStatusLabel(rawStatus)}
                      </Text>
                    </View>
                  </View>

                  {item.applicationId ? (
                    <Text style={styles.appId}>ID: {item.applicationId}</Text>
                  ) : null}

                  <Text style={styles.appMeta}>Course: {courseName}</Text>

                  {appliedLabel ? (
                    <Text style={styles.appMeta}>Applied: {appliedLabel}</Text>
                  ) : null}

                  {item.remarks ? (
                    <Text style={styles.remarksText}>Remarks: {item.remarks}</Text>
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="MyApplications"
        studentName={user?.fullName || 'Student Profile'}
        studentSubtitle={user?.studentIdDisplay || user?.studentId || ''}
        onSelectRoute={(routeKey) => {
          if (routeKey === 'MyApplications') return;
          navigation.navigate(routeKey);
        }}
        onLogout={handleLogout}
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
  rightSpacer: { width: 32 },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  sectionTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  sectionSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  errorText: {
    flex: 1,
    fontFamily: 'Prompt_500Medium',
    fontSize: 12,
    color: '#92400E',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  loadingText: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 13,
    color: '#475569',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  emptyTitle: { fontFamily: 'Prompt_600SemiBold', fontSize: 14, color: '#334155' },
  emptySub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  ctaBtn: {
    marginTop: 8,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  ctaBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  appItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  appTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  appTitle: {
    flex: 1,
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#0F172A',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11,
  },
  appId: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#2563EB',
  },
  appMeta: { fontFamily: 'Prompt_400Regular', fontSize: 12.5, color: '#475569' },
  remarksText: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12,
    color: '#334155',
    marginTop: 2,
  },
});