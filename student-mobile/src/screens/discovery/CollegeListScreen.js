import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  FlatList,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MobileTopHeader from '../../components/MobileTopHeader';
import CollegeListCard from '../../components/CollegeListCard';
import SelectPickerModal from '../../components/common/SelectPickerModal';
import {
  getHomeFeedColleges,
  STREAM_CATEGORIES,
} from '../../services/collegeService';

const PAGE_SIZE = 15;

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

function getCollegeKey(college = {}, idx = 0) {
  return college.collegeId || college._id || college.id || `college-${idx}`;
}

function collegeOffersCourse(college = {}, targetCourseId = '') {
  if (!targetCourseId) return true;
  const offerings = Array.isArray(college.coursesOffered)
    ? college.coursesOffered
    : [];
  return offerings.some((entry) => {
    if (entry?.status === 'inactive') return false;
    const cid =
      typeof entry?.course === 'object'
        ? entry.course?._id || entry.course?.id
        : entry?.course;
    return String(cid || '') === String(targetCourseId);
  });
}

export default function CollegeListScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const paramCourseId = route?.params?.courseId || '';
  const paramCourseName = route?.params?.courseName || '';
  const paramStream = route?.params?.stream || '';

  const [colleges, setColleges] = useState([]);
  const [selectedStream, setSelectedStream] = useState(paramStream);
  const [selectedCourseId, setSelectedCourseId] = useState(paramCourseId);
  const [selectedCourseName, setSelectedCourseName] = useState(paramCourseName);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [affiliationQuery, setAffiliationQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [districtPickerOpen, setDistrictPickerOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (route?.params?.courseId !== undefined) {
      setSelectedCourseId(route.params.courseId || '');
      setSelectedCourseName(route.params.courseName || '');
    }
    if (route?.params?.stream !== undefined) {
      setSelectedStream(route.params.stream || '');
    }
    setVisibleCount(PAGE_SIZE);
  }, [route?.params?.courseId, route?.params?.courseName, route?.params?.stream]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (selectedStream) params.category = selectedStream;

    getHomeFeedColleges(params)
      .then((list) => {
        if (active) setColleges(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setColleges([]);
      });

    return () => {
      active = false;
    };
  }, [selectedStream]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedStream,
    selectedCourseId,
    selectedLevel,
    selectedDistrict,
    affiliationQuery,
    searchQuery,
  ]);

  const activeFilterCount =
    (selectedStream ? 1 : 0) +
    (selectedCourseId ? 1 : 0) +
    (selectedLevel ? 1 : 0) +
    (selectedDistrict ? 1 : 0) +
    (affiliationQuery.trim() ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const filteredColleges = useMemo(() => {
    return colleges.filter((c) => {
      const categoryValue = c.category || c.collegeType || '';
      if (selectedStream && categoryValue !== selectedStream) return false;
      if (selectedCourseId && !collegeOffersCourse(c, selectedCourseId)) {
        return false;
      }

      const levels = Array.isArray(c.courseLevels) ? c.courseLevels : [];
      if (selectedLevel && !levels.includes(selectedLevel)) {
        return false;
      }

      if (selectedDistrict) {
        const collegeDistrict = String(c.district || c.city || '').toLowerCase();
        if (!collegeDistrict.includes(selectedDistrict.toLowerCase())) {
          return false;
        }
      }

      if (affiliationQuery.trim()) {
        const aff = String(c.affiliation || '').toLowerCase();
        if (!aff.includes(affiliationQuery.trim().toLowerCase())) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const name = String(c.collegeName || '').toLowerCase();
        const place = String(c.city || c.district || '').toLowerCase();
        const cat = String(categoryValue).toLowerCase();
        if (!name.includes(q) && !place.includes(q) && !cat.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    colleges,
    selectedStream,
    selectedCourseId,
    selectedLevel,
    selectedDistrict,
    affiliationQuery,
    searchQuery,
  ]);

  const paginatedColleges = useMemo(
    () => filteredColleges.slice(0, visibleCount),
    [filteredColleges, visibleCount]
  );

  const hasMore = visibleCount < filteredColleges.length;

  const handleLoadMore = useCallback(() => {
    if (hasMore) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  }, [hasMore]);

  const clearCourseFilter = () => {
    setSelectedCourseId('');
    setSelectedCourseName('');
    navigation.setParams({ courseId: '', courseName: '' });
  };

  const handleResetAll = () => {
    setSelectedStream('');
    setSelectedLevel('');
    setSelectedDistrict('');
    setAffiliationQuery('');
    setSearchQuery('');
    clearCourseFilter();
  };

  const renderHeader = () => (
    <View>
      <View style={styles.banner}>
        <View style={styles.breadcrumbPill}>
          <Text style={styles.breadcrumbText}>Home  ›  Colleges</Text>
        </View>
        <Text style={styles.bannerTitle}>
          Explore <Text style={{ color: '#1D4ED8' }}>Colleges</Text>
        </Text>
        <Text style={styles.bannerSub}>
          Discover top colleges, compare courses, fees, eligibility, facilities and more.
        </Text>
      </View>

      {selectedCourseId ? (
        <View style={styles.courseFilterBar}>
          <Text style={styles.courseFilterText} numberOfLines={1}>
            Course: {selectedCourseName || 'Selected Course'}
          </Text>
          <TouchableOpacity onPress={clearCourseFilter}>
            <Ionicons name="close-circle" size={18} color="#1D4ED8" />
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={STREAM_CATEGORIES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.streamStrip}
        renderItem={({ item }) => {
          const active = selectedStream === item.id;
          return (
            <TouchableOpacity
              style={[styles.streamCard, active && styles.streamCardActive]}
              onPress={() =>
                setSelectedStream((prev) => (prev === item.id ? '' : item.id))
              }
            >
              <Ionicons name={item.icon} size={22} color={item.color} />
              <Text style={styles.streamCardLabel}>{item.label}</Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );

  const renderFooter = () => {
    if (!hasMore) return <View style={{ height: 84 }} />;
    return (
      <TouchableOpacity style={styles.loadMoreBtn} onPress={handleLoadMore}>
        <Text style={styles.loadMoreText}>
          Load More ({filteredColleges.length - visibleCount} remaining)
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <MobileTopHeader />

      <FlatList
        data={paginatedColleges}
        keyExtractor={(item, idx) => getCollegeKey(item, idx)}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const collegeId = item.collegeId || item._id || item.id;
          return (
            <View style={styles.cardWrap}>
              <CollegeListCard
                college={item}
                showFeeMeta
                onPressDetails={(college) =>
                  navigation.navigate('CollegeDetail', { college })
                }
                onPressCourses={(college) =>
                  navigation.navigate('Courses', {
                    collegeId,
                    collegeName: college.collegeName,
                  })
                }
              />
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons name="business-outline" size={32} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No colleges found</Text>
            <Text style={styles.emptySub}>
              {selectedCourseId
                ? 'No published colleges currently offer this course.'
                : 'Newly added colleges appear here after superAdmin approval.'}
            </Text>
          </View>
        }
      />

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
              <Text style={styles.modalTitle}>Filter Colleges</Text>
              <TouchableOpacity onPress={() => setFilterModalOpen(false)}>
                <Ionicons name="close" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Search College or Keyword</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., Engineering, Salem, Polytechnic..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />

              <Text style={styles.fieldLabel}>District</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.dropdownBox}
                onPress={() => setDistrictPickerOpen(true)}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !selectedDistrict && styles.dropdownPlaceholder,
                  ]}
                >
                  {selectedDistrict || 'Select district'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#475569" />
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>College Category</Text>
              <View style={styles.categoryWrap}>
                {STREAM_CATEGORIES.map((cat) => {
                  const active = selectedStream === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryChip,
                        active && styles.levelChipActive,
                      ]}
                      onPress={() =>
                        setSelectedStream((prev) =>
                          prev === cat.id ? '' : cat.id
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.levelChipText,
                          active && styles.levelChipTextActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Course Level</Text>
              <View style={styles.levelRow}>
                {['UG', 'PG', 'Diploma', 'ITI'].map((lvl) => {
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

              <Text style={styles.fieldLabel}>Affiliation / University</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., Anna University, DOTE, Periyar..."
                placeholderTextColor="#94A3B8"
                value={affiliationQuery}
                onChangeText={setAffiliationQuery}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={handleResetAll}
              >
                <Text style={styles.resetBtnText}>Reset All</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => setFilterModalOpen(false)}
              >
                <Text style={styles.applyBtnText}>
                  Show {filteredColleges.length} Colleges
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <SelectPickerModal
        visible={districtPickerOpen}
        title="Select District"
        options={TAMIL_NADU_DISTRICTS.map((item) => ({
          label: item,
          value: item,
        }))}
        selectedValue={selectedDistrict}
        onSelect={(val) =>
          setSelectedDistrict((prev) => (prev === val ? '' : val))
        }
        onClose={() => setDistrictPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  listContent: { paddingBottom: 16 },
  cardWrap: { paddingHorizontal: 14 },
  banner: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  breadcrumbPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  breadcrumbText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  bannerTitle: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
  bannerSub: { fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 17 },
  courseFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 14,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  courseFilterText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: '#1D4ED8' },
  streamStrip: { paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  streamCard: {
    width: 92,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  streamCardActive: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  streamCardLabel: { fontSize: 11, fontWeight: '700', color: '#0F172A', textAlign: 'center' },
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
  loadMoreBtn: {
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 84,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
  },
  loadMoreText: { fontSize: 13, fontWeight: '800', color: '#1D4ED8' },
  emptyCard: {
    marginHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  emptySub: { fontSize: 12.5, color: '#64748B', textAlign: 'center', lineHeight: 18 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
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
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  dropdownText: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  dropdownPlaceholder: {
    color: '#94A3B8',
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
  applyBtn: {
    flex: 1.6,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
  },
  applyBtnText: { fontWeight: '700', color: '#FFFFFF' },
});