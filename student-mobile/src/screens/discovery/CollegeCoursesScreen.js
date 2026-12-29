import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MobileTopHeader from '../../components/MobileTopHeader';
import * as collegeService from '../../services/collegeService';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';
import { useMobileAuth } from '../../context/MobileAuthContext';

const LEVELS = ['UG', 'PG', 'Diploma', 'ITI'];
const APPLICATIONS_STORAGE_KEY = 'admizan_mobile_applications';

function getCourseKey(course = {}, idx = 0) {
  return course.courseId || course._id || course.id || `course-${idx}`;
}

export default function CollegeCoursesScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user } = useMobileAuth();
  const filterCollegeId = route?.params?.collegeId || null;
  const filterCollegeName = route?.params?.collegeName || null;

  const [courses, setCourses] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [search, setSearch] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    let active = true;
    collegeService
      .getCoursesList(filterCollegeId)
      .then((list) => {
        if (active) {
          setCourses(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (active) {
          setCourses([]);
        }
      });
    return () => {
      active = false;
    };
  }, [filterCollegeId]);

  const availableStreams = useMemo(() => {
    const set = new Set();
    courses.forEach((crs) => {
      const s = String(crs?.stream || '').trim();
      if (s) set.add(s);
    });
    return Array.from(set).sort();
  }, [courses]);

  const activeFilterCount =
    (selectedLevel ? 1 : 0) +
    (selectedStream ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const displayedCourses = useMemo(() => {
    const safeList = Array.isArray(courses) ? courses : [];
    return safeList.filter((crs) => {
      if (selectedLevel && crs.courseLevel !== selectedLevel) {
        return false;
      }
      if (selectedStream && crs.stream !== selectedStream) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCourse = (crs.courseName || '').toLowerCase().includes(q);
        const matchCollege = (crs.collegeName || '').toLowerCase().includes(q);
        const matchStream = (crs.stream || '').toLowerCase().includes(q);
        if (!matchCourse && !matchCollege && !matchStream) {
          return false;
        }
      }
      return true;
    });
  }, [courses, selectedLevel, selectedStream, search]);

  const handleResetAll = () => {
    setSelectedLevel('');
    setSelectedStream('');
    setSearch('');
  };

  const handleApplyPress = async (course, idx) => {
    const courseKey = getCourseKey(course, idx);

    if (!isAuthenticated) {
      navigation.navigate('Register', {
        pendingWishlist: { itemType: 'course', item: course },
      });
      return;
    }

    const collegeId = course.collegeId || course.college?._id || filterCollegeId;
    const courseId = course._id || course.id || course.courseId;

    if (USE_MOCK_AUTH || !collegeId || !courseId) {
      Alert.alert(
        'Course Shortlisted',
        `Ready to apply for ${course.courseName} at ${course.collegeName || filterCollegeName || 'selected college'}.`
      );
      return;
    }

    setSubmittingId(courseKey);
    try {
      const payload = {
        college: collegeId,
        course: courseId,
      };
      if (['telecaller', 'superAdmin'].includes(user?.role) && user?.studentId) {
        payload.student = user.studentId;
      }

      const res = await apiRequest('/applications', {
        method: 'POST',
        body: payload,
      });

      const created = res?.data;
      if (created) {
        const existingRaw = await AsyncStorage.getItem(APPLICATIONS_STORAGE_KEY).catch(() => null);
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const next = [created, ...(Array.isArray(existing) ? existing : [])];
        await AsyncStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      }

      Alert.alert(
        'Application Submitted',
        created?.applicationId
          ? `Application ${created.applicationId} created for ${course.courseName}.`
          : `Application submitted for ${course.courseName}.`,
        [
          { text: 'Stay Here', style: 'cancel' },
          { text: 'View My Applications', onPress: () => navigation.navigate('MyApplications') },
        ]
      );
    } catch (err) {
      Alert.alert(
        'Unable to Apply',
        err?.message || 'Could not submit application right now.'
      );
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <MobileTopHeader />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.headerBanner}>
          <View style={styles.breadcrumbPill}>
            <Text style={styles.breadcrumbText}>Home  ›  Courses</Text>
          </View>
          <Text style={styles.title}>
            {filterCollegeName ? (
              `${filterCollegeName} — Courses`
            ) : (
              <>
                Explore <Text style={{ color: '#1D4ED8' }}>Courses</Text>
              </>
            )}
          </Text>
          <Text style={styles.subtitle}>
            Compare programs, duration, eligibility, and annual tuition fees
          </Text>
        </View>

        {filterCollegeId ? (
          <TouchableOpacity
            style={styles.clearCollegeBtn}
            onPress={() =>
              navigation.setParams({ collegeId: null, collegeName: null })
            }
          >
            <Text style={styles.clearCollegeText}>Show All Colleges&apos; Courses ✕</Text>
          </TouchableOpacity>
        ) : null}

        {/* Course Cards */}
        {displayedCourses.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="book-outline" size={30} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No matching courses found</Text>
            <Text style={styles.emptySub}>
              Try tapping Filters to clear your selection or search keyword.
            </Text>
          </View>
        ) : (
          displayedCourses.map((course, idx) => {
            const courseKey = getCourseKey(course, idx);
            const busy = submittingId === courseKey;
            return (
              <View key={courseKey} style={styles.courseCard}>
                <View style={styles.cardTop}>
                  <View style={styles.badgesRow}>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelBadgeText}>{course.courseLevel || 'UG'}</Text>
                    </View>
                    <View style={styles.streamBadge}>
                      <Text style={styles.streamBadgeText}>{course.stream || 'General'}</Text>
                    </View>
                  </View>

                  <Text style={styles.durationText}>{course.duration || 'N/A'}</Text>
                </View>

                <Text style={styles.courseTitle}>{course.courseName}</Text>
                <Text style={styles.collegeSub}>
                  {course.collegeName || filterCollegeName || 'Institution'}
                </Text>

                {course.eligibility ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoLabel}>Eligibility:</Text>
                    <Text style={styles.infoValue}>{course.eligibility}</Text>
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.feeLabel}>Annual Fee</Text>
                    <Text style={styles.feeAmount}>
                      ₹{Number(course.annualFee || 0).toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <View style={styles.footerActions}>
                    {!filterCollegeId ? (
                      <TouchableOpacity
                        style={styles.viewCollegesBtn}
                        onPress={() =>
                          navigation.navigate('Colleges', {
                            courseId: course._id || course.id || course.courseId,
                            courseName: course.courseName,
                            stream: course.stream || '',
                          })
                        }
                      >
                        <Text style={styles.viewCollegesText}>View Colleges</Text>
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={[styles.applyBtn, busy && styles.applyBtnDisabled]}
                      disabled={busy}
                      onPress={() => handleApplyPress(course, idx)}
                    >
                      <Text style={styles.applyBtnText}>
                        {busy ? 'Submitting...' : 'Apply Now →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Floating Filters Pill — single filter entry point, stays accessible while scrolling */}
      <TouchableOpacity
        style={styles.floatingFilterBtn}
        activeOpacity={0.9}
        onPress={() => setFilterModalOpen(true)}
      >
        <Ionicons name="funnel" size={16} color="#FFFFFF" />
        <Text style={styles.floatingFilterText}>Filters</Text>
        {activeFilterCount > 0 ? (
          <View style={styles.floatingCountBadge}>
            <Text style={styles.floatingCountText}>{activeFilterCount}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      <Modal
        visible={filterModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                maxHeight: '85%',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Courses</Text>
              <TouchableOpacity onPress={() => setFilterModalOpen(false)}>
                <Ionicons name="close" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Search Course, College or Stream</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., B.E., B.Sc., Diploma, MBBS..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />

              <Text style={styles.fieldLabel}>Course Level</Text>
              <View style={styles.levelRow}>
                {LEVELS.map((lvl) => {
                  const active = selectedLevel === lvl;
                  return (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.levelChip, active && styles.levelChipActive]}
                      onPress={() =>
                        setSelectedLevel((prev) => (prev === lvl ? '' : lvl))
                      }
                    >
                      <Text
                        style={[
                          styles.levelChipText,
                          active && styles.levelChipTextActive,
                        ]}
                      >
                        {lvl}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {availableStreams.length > 0 ? (
                <>
                  <Text style={styles.fieldLabel}>Stream / Category</Text>
                  <View style={styles.categoryWrap}>
                    {availableStreams.map((stream) => {
                      const active = selectedStream === stream;
                      return (
                        <TouchableOpacity
                          key={stream}
                          style={[
                            styles.categoryChip,
                            active && styles.levelChipActive,
                          ]}
                          onPress={() =>
                            setSelectedStream((prev) =>
                              prev === stream ? '' : stream
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.levelChipText,
                              active && styles.levelChipTextActive,
                            ]}
                          >
                            {stream}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={handleResetAll}
              >
                <Text style={styles.resetBtnText}>Reset All</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyFilterBtn}
                onPress={() => setFilterModalOpen(false)}
              >
                <Text style={styles.applyFilterBtnText}>
                  Show {displayedCourses.length} Courses
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 14, paddingBottom: 88 },
  headerBanner: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  breadcrumbPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  breadcrumbText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  title: { fontSize: 21, fontWeight: '900', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#475569', marginTop: 3 },
  clearCollegeBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 10,
  },
  clearCollegeText: { color: '#1D4ED8', fontSize: 12, fontWeight: '700' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  emptySub: { fontSize: 12.5, color: '#64748B', textAlign: 'center' },
  courseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  levelBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelBadgeText: { color: '#1D4ED8', fontSize: 11, fontWeight: '800' },
  streamBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  streamBadgeText: { color: '#475569', fontSize: 11, fontWeight: '600' },
  durationText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  courseTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  collegeSub: { fontSize: 12.5, color: '#1D4ED8', fontWeight: '600', marginTop: 2 },
  infoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  infoLabel: { fontSize: 11, fontWeight: '700', color: '#475569' },
  infoValue: { fontSize: 11.5, color: '#334155', marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  feeLabel: { fontSize: 11, color: '#64748B' },
  feeAmount: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  applyBtn: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  applyBtnDisabled: {
    opacity: 0.65,
  },
  applyBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  viewCollegesBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  viewCollegesText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '700',
  },
  floatingFilterBtn: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  floatingFilterText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  floatingCountBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCountText: {
    color: '#1D4ED8',
    fontSize: 10.5,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#1E293B', marginTop: 12, marginBottom: 6 },
  modalInput: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  levelRow: { flexDirection: 'row', gap: 8 },
  levelChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  levelChipActive: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  levelChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  levelChipTextActive: { color: '#1D4ED8', fontWeight: '800' },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  resetBtnText: { fontWeight: '700', color: '#475569' },
  applyFilterBtn: {
    flex: 1.6,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
  },
  applyFilterBtnText: { fontWeight: '700', color: '#FFFFFF' },
});