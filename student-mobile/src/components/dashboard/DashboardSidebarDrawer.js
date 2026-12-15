import React from 'react';
import {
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
import { Ionicons } from '@expo/vector-icons';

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
  wishlistCount = 0,
  onSelectRoute,
  onLogout,
  onDeleteAccount,
  postLogoutRoute = 'MainTabs',
}) {
  const navigation = useNavigation();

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
            <View style={styles.capBadge}>
              <Ionicons name="school" size={22} color="#2563EB" />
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
              <View style={styles.avatarCircle}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
                ) : (
                  <Ionicons name="person" size={28} color="#2563EB" />
                )}
              </View>
              <Text style={styles.studentName} numberOfLines={1}>
                {studentName || 'Student Profile'}
              </Text>
              {studentSubtitle ? (
                <Text style={styles.studentSub} numberOfLines={1}>
                  {studentSubtitle}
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  capBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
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
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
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