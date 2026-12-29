import React, { useEffect, useState } from 'react';
import {
  Linking,
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMobileWishlist } from '../../context/MobileWishlistContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';

function resolveCollegeId(college = {}) {
  return college.collegeId || college._id || college.id || '';
}

function resolveHeroUri(college = {}) {
  return (
    college.coverImageUrl ||
    college.thumbnailImageUrl ||
    college.thumbnailImage ||
    null
  );
}

function formatWebsiteUrl(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function CollegeDetailScreen({ route, navigation }) {
  const initialCollege = route?.params?.college;
  const [college, setCollege] = useState(initialCollege || null);
  const [heroFailed, setHeroFailed] = useState(false);
  const [failedGalleryKeys, setFailedGalleryKeys] = useState({});
  const { isWishlisted, handleHeartPress } = useMobileWishlist();

  const collegeId = resolveCollegeId(college || {});

  useEffect(() => {
    setCollege(initialCollege || null);
    setHeroFailed(false);
    setFailedGalleryKeys({});
  }, [initialCollege]);

  useEffect(() => {
    const id = resolveCollegeId(initialCollege || {});
    if (!id || USE_MOCK_AUTH) return;

    let active = true;
    apiRequest(`/colleges/${id}`, { method: 'GET' })
      .then((res) => {
        const fresh = res?.data || res?.college || null;
        if (active && fresh && typeof fresh === 'object') {
          setCollege((prev) => ({
            ...(prev || {}),
            ...fresh,
          }));
          setHeroFailed(false);
          setFailedGalleryKeys({});
        }
      })
      .catch(() => {
        // Keep initial route college data if detail fetch fails
      });

    return () => {
      active = false;
    };
  }, [initialCollege]);

  if (!college) return null;

  const saved = isWishlisted(collegeId || college, 'college');
  const heroUri = resolveHeroUri(college);

  const galleryItems = Array.isArray(college.galleryImageUrls)
    ? college.galleryImageUrls.filter((item) => {
        const url = typeof item === 'string' ? item : item?.url;
        const key = typeof item === 'string' ? item : item?.storageKey || url;
        return Boolean(url) && !failedGalleryKeys[key];
      })
    : [];

  const offerings = Array.isArray(college.coursesOffered)
    ? college.coursesOffered.filter((item) => item?.status !== 'inactive')
    : [];

  const facilities = Array.isArray(college.facilities)
    ? college.facilities.filter((f) => f?.facilityName)
    : [];

  const placementRecords = Array.isArray(college.placementRecords)
    ? [...college.placementRecords].sort((a, b) => Number(b?.year || 0) - Number(a?.year || 0))
    : [];

  const minOfferingFee = offerings.reduce((min, item) => {
    const fee = Number(item?.courseFees);
    if (!Number.isFinite(fee) || fee <= 0) return min;
    return min == null ? fee : Math.min(min, fee);
  }, null);

  const totalOfferingSeats = offerings.reduce((sum, item) => {
    const seats = Number(item?.availableSeats);
    return Number.isFinite(seats) && seats > 0 ? sum + seats : sum;
  }, 0);

  const accreditations =
    Array.isArray(college.accreditations) && college.accreditations.length > 0
      ? college.accreditations
      : [college.affiliation, college.category].filter(Boolean);

  const hasContactDetails = Boolean(
    college.address ||
      college.pincode ||
      college.contactPerson ||
      college.mobileNumber ||
      college.email ||
      college.website
  );

  const onDetailHeartPress = async () => {
    await handleHeartPress(college, 'college');
  };

  const openExternal = (url) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>
          College Details
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={onDetailHeartPress}>
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={20}
            color={saved ? '#EF4444' : '#0F172A'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {heroUri && !heroFailed ? (
          <Image
            source={{ uri: heroUri }}
            style={styles.heroImg}
            resizeMode="cover"
            onError={() => setHeroFailed(true)}
          />
        ) : (
          <View style={styles.heroPlaceholder}>
            <Ionicons name="business-outline" size={44} color="#64748B" />
            <Text style={styles.heroPlaceholderText}>No campus image available</Text>
          </View>
        )}

        <View style={styles.content}>
          <Text style={styles.collegeName}>
            {college.collegeName || 'Unnamed College'}
          </Text>
          <View style={styles.row}>
            <Ionicons name="location" size={15} color="#1D4ED8" />
            <Text style={styles.locationText}>
              {[college.city || college.district, college.state]
                .filter(Boolean)
                .join(', ') || 'Location TBA'}
              {college.establishedYear ? ` • Est. ${college.establishedYear}` : ''}
            </Text>
          </View>

          {college.description ? (
            <Text style={styles.descriptionText}>{college.description}</Text>
          ) : null}

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Category</Text>
              <Text style={styles.statVal}>{college.category || 'N/A'}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Affiliation</Text>
              <Text style={styles.statVal} numberOfLines={2}>
                {college.affiliation || 'N/A'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Seats</Text>
              <Text style={styles.statVal}>
                {college.totalSeats != null
                  ? `${college.totalSeats}+`
                  : totalOfferingSeats > 0
                    ? `${totalOfferingSeats}+`
                    : 'N/A'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Annual Fee</Text>
              <Text style={styles.statVal}>
                {college.feeRange?.minFee != null
                  ? `₹${Number(college.feeRange.minFee).toLocaleString('en-IN')}`
                  : minOfferingFee != null
                    ? `₹${Number(minOfferingFee).toLocaleString('en-IN')}`
                    : 'N/A'}
              </Text>
            </View>
          </View>

          {/* Campus Gallery */}
          {galleryItems.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>
                Campus Gallery ({galleryItems.length})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryRow}
              >
                {galleryItems.map((item, idx) => {
                  const url = typeof item === 'string' ? item : item?.url;
                  const key =
                    typeof item === 'string'
                      ? item
                      : item?.storageKey || `${url}-${idx}`;
                  return (
                    <Image
                      key={key}
                      source={{ uri: url }}
                      style={styles.galleryImg}
                      resizeMode="cover"
                      onError={() =>
                        setFailedGalleryKeys((prev) => ({ ...prev, [key]: true }))
                      }
                    />
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          {/* Approvals & Accreditations */}
          {accreditations.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>Approvals & Accreditations</Text>
              <View style={styles.tagsRow}>
                {accreditations.map((acc) => (
                  <View key={acc} style={styles.accPill}>
                    <Ionicons name="shield-checkmark" size={14} color="#15803D" />
                    <Text style={styles.accText}>{acc}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {/* Address & Contact */}
          {hasContactDetails ? (
            <>
              <Text style={styles.sectionHeading}>Address & Contact</Text>
              <View style={styles.infoCard}>
                {college.address ? (
                  <View style={styles.infoRow}>
                    <Ionicons name="map-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoText}>
                      {college.address}
                      {college.pincode ? ` - ${college.pincode}` : ''}
                    </Text>
                  </View>
                ) : college.pincode ? (
                  <View style={styles.infoRow}>
                    <Ionicons name="map-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoText}>Pincode: {college.pincode}</Text>
                  </View>
                ) : null}

                {college.contactPerson ? (
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoText}>{college.contactPerson}</Text>
                  </View>
                ) : null}

                {college.mobileNumber ? (
                  <TouchableOpacity
                    style={styles.infoRow}
                    onPress={() => openExternal(`tel:${college.mobileNumber}`)}
                  >
                    <Ionicons name="call-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoLink}>{college.mobileNumber}</Text>
                  </TouchableOpacity>
                ) : null}

                {college.email ? (
                  <TouchableOpacity
                    style={styles.infoRow}
                    onPress={() => openExternal(`mailto:${college.email}`)}
                  >
                    <Ionicons name="mail-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoLink}>{college.email}</Text>
                  </TouchableOpacity>
                ) : null}

                {college.website ? (
                  <TouchableOpacity
                    style={styles.infoRow}
                    onPress={() => openExternal(formatWebsiteUrl(college.website))}
                  >
                    <Ionicons name="globe-outline" size={16} color="#1D4ED8" />
                    <Text style={styles.infoLink} numberOfLines={1}>
                      {college.website}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          ) : null}

          {/* Facilities */}
          {facilities.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>Facilities</Text>
              <View style={styles.offeringsWrap}>
                {facilities.map((fac, idx) => (
                  <View
                    key={fac._id || `${fac.facilityName}-${idx}`}
                    style={styles.facilityCard}
                  >
                    <View style={styles.facilityHeader}>
                      <Ionicons
                        name={fac.available === false ? 'close-circle' : 'checkmark-circle'}
                        size={16}
                        color={fac.available === false ? '#DC2626' : '#15803D'}
                      />
                      <Text style={styles.facilityTitle}>{fac.facilityName}</Text>
                    </View>
                    {fac.description ? (
                      <Text style={styles.offeringSub}>{fac.description}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {/* Courses Offered */}
          {offerings.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>
                Courses Offered ({offerings.length})
              </Text>
              <View style={styles.offeringsWrap}>
                {offerings.map((item, idx) => {
                  const courseObj =
                    item?.course && typeof item.course === 'object'
                      ? item.course
                      : null;
                  const label =
                    courseObj?.courseName ||
                    courseObj?.courseCode ||
                    item?.courseName ||
                    `Course ${idx + 1}`;
                  return (
                    <View
                      key={item._id || courseObj?._id || idx}
                      style={styles.offeringCard}
                    >
                      <Text style={styles.offeringTitle}>{label}</Text>
                      <Text style={styles.offeringMeta}>
                        {item.courseFees != null
                          ? `Fee: ₹${Number(item.courseFees).toLocaleString('en-IN')}`
                          : 'Fee: TBA'}
                        {item.availableSeats != null
                          ? ` • Seats: ${item.availableSeats}`
                          : ''}
                      </Text>
                      {item.eligibility ? (
                        <Text style={styles.offeringDetail}>
                          Eligibility: {item.eligibility}
                        </Text>
                      ) : null}
                      {item.courseDescription ? (
                        <Text style={styles.offeringSub}>
                          {item.courseDescription}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* Placement Records */}
          {placementRecords.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>Placement Records</Text>
              <View style={styles.offeringsWrap}>
                {placementRecords.map((rec, idx) => (
                  <View key={`${rec.year}-${idx}`} style={styles.infoCard}>
                    <Text style={styles.placementYear}>
                      {rec.year} • Eligible Students: {rec.totalEligibleStudents ?? 0}
                    </Text>
                    {Array.isArray(rec.companies) && rec.companies.length > 0 ? (
                      rec.companies.map((comp, cIdx) => (
                        <View
                          key={`${comp.companyName}-${cIdx}`}
                          style={styles.companyRow}
                        >
                          <Text style={styles.companyName}>{comp.companyName}</Text>
                          <Text style={styles.companyStats}>
                            {comp.studentsPlaced} placed ({comp.placementPercentage}%)
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.offeringSub}>No company breakdown listed.</Text>
                    )}
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'Courses',
                params: {
                  collegeId,
                  collegeName: college.collegeName,
                },
              })
            }
          >
            <Text style={styles.ctaBtnText}>Apply Now — Select Course →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  heroImg: { width: '100%', height: 210, backgroundColor: '#CBD5E1' },
  heroPlaceholder: {
    width: '100%',
    height: 180,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroPlaceholderText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  content: { padding: 16, paddingBottom: 28 },
  collegeName: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  locationText: { fontSize: 13, color: '#475569', fontWeight: '500', flexShrink: 1 },
  descriptionText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    marginTop: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  statBox: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statLabel: { fontSize: 11.5, color: '#64748B', fontWeight: '600' },
  statVal: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 3 },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 18,
    marginBottom: 8,
  },
  galleryRow: { gap: 10, paddingBottom: 4 },
  galleryImg: {
    width: 170,
    height: 115,
    borderRadius: 12,
    backgroundColor: '#CBD5E1',
  },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  accPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  accText: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  infoText: { flex: 1, fontSize: 12.5, color: '#334155', lineHeight: 18 },
  infoLink: { flex: 1, fontSize: 12.5, color: '#1D4ED8', fontWeight: '600' },
  offeringsWrap: { gap: 8 },
  facilityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 3,
  },
  facilityHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  facilityTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  offeringCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 3,
  },
  offeringTitle: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  offeringMeta: { fontSize: 12, color: '#1D4ED8', fontWeight: '600' },
  offeringDetail: { fontSize: 12, color: '#334155', fontWeight: '600', marginTop: 2 },
  offeringSub: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  placementYear: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  companyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  companyName: { fontSize: 12.5, fontWeight: '700', color: '#1E293B', flex: 1 },
  companyStats: { fontSize: 12, fontWeight: '600', color: '#15803D' },
  ctaBtn: {
    backgroundColor: '#1D4ED8',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  ctaBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});