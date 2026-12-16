import React, { useEffect, useState } from 'react';
import {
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

export default function MyApplicationsScreen({ navigation }) {
  const { user, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    async function loadApplications() {
      try {
        if (!USE_MOCK_AUTH) {
          const res = await apiRequest('/applications', { method: 'GET' });
          const list = res?.applications || res?.data?.applications || res?.data || [];
          if (Array.isArray(list)) {
            setApplications(list);
            await AsyncStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(list));
            return;
          }
        }
        const raw = await AsyncStorage.getItem(APPLICATIONS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setApplications(parsed);
        }
      } catch {
        // Fallback silently when offline
      }
    }
    loadApplications();
  }, []);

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
      >
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Submitted Applications</Text>
          <Text style={styles.sectionSub}>
            Track your college admission requests and application status.
          </Text>

          {applications.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="document-text-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No applications submitted yet</Text>
              <Text style={styles.emptySub}>
                Complete your 4 profile sections and explore colleges to apply.
              </Text>
            </View>
          ) : (
            applications.map((item, idx) => (
              <View key={item.id || item._id || idx} style={styles.appItem}>
                <Text style={styles.appTitle}>
                  {item.collegeName || item.college?.name || 'College Application'}
                </Text>
                <Text style={styles.appMeta}>
                  Course: {item.courseName || item.course || 'Selected Program'}
                </Text>
                <Text style={styles.appStatus}>
                  Status: {item.status || 'Submitted'}
                </Text>
              </View>
            ))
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
  appItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  appTitle: { fontFamily: 'Prompt_700Bold', fontSize: 14.5, color: '#0F172A' },
  appMeta: { fontFamily: 'Prompt_400Regular', fontSize: 12.5, color: '#475569' },
  appStatus: { fontFamily: 'Prompt_600SemiBold', fontSize: 12, color: '#2563EB' },
});