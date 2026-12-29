import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMobileWishlist } from '../context/MobileWishlistContext';

function getBadgeStyle(badge) {
  if (!badge) return null;
  const lower = String(badge).toLowerCase();
  if (lower.includes('popular')) return { bg: '#7C3AED', label: badge };
  if (lower.includes('trend')) return { bg: '#EA580C', label: badge };
  return { bg: '#16A34A', label: badge };
}

function getCollegeId(college = {}) {
  return college.collegeId || college._id || college.id || '';
}

function getCollegeImageUri(college = {}) {
  return (
    college.thumbnailImageUrl ||
    college.coverImageUrl ||
    college.thumbnailImage ||
    null
  );
}

function getFeeRange(college = {}) {
  if (college.feeRange && (college.feeRange.minFee != null || college.feeRange.maxFee != null)) {
    return college.feeRange;
  }
  const offerings = Array.isArray(college.coursesOffered) ? college.coursesOffered : [];
  const fees = offerings
    .map((item) => Number(item?.courseFees))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (fees.length === 0) return null;
  return {
    minFee: Math.min(...fees),
    maxFee: Math.max(...fees),
  };
}

export default function CollegeListCard({
  college = {},
  onPressDetails,
  onPressCourses,
  onRequireAuth,
  showFeeMeta = false,
}) {
  const navigation = useNavigation();
  const { isWishlisted, handleHeartPress } = useMobileWishlist();
  const [imgFailed, setImgFailed] = useState(false);

  const collegeKey = getCollegeId(college);
  const imageUri = getCollegeImageUri(college);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUri]);

  const saved = isWishlisted(collegeKey || college, 'college');
  const badgeInfo = getBadgeStyle(college.featuredBadge);
  const hasLiveImage = Boolean(imageUri) && !imgFailed;

  const cityLabel = college.city || college.district || 'Salem';
  const stateLabel = college.state || 'Tamil Nadu';
  const feeRange = getFeeRange(college);
  const courseLevels = Array.isArray(college.courseLevels) && college.courseLevels.length > 0
    ? college.courseLevels
    : [college.category || college.collegeType || 'UG'];
  const accreditations =
    Array.isArray(college.accreditations) && college.accreditations.length > 0
      ? college.accreditations
      : [college.affiliation, college.category].filter(Boolean);

  const onHeartClick = async () => {
    const pendingPayload = { itemType: 'college', item: college };
    const res = await handleHeartPress(college, 'college');
    if (res?.requiresAuth) {
      if (typeof onRequireAuth === 'function') {
        onRequireAuth(pendingPayload);
      } else {
        navigation.navigate('Login', {
          pendingWishlist: pendingPayload,
          redirectTo: 'Register',
        });
      }
    }
  };

  return (
    <View style={styles.card}>
      {/* Left Campus Image Slot */}
      <View style={styles.imageWrap}>
        {hasLiveImage ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.thumbnail}
            resizeMode="cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <View style={styles.emptyImageSlot}>
            <Ionicons name="business-outline" size={28} color="#94A3B8" />
            <Text style={styles.emptySlotText}>Campus Photo</Text>
          </View>
        )}

        {badgeInfo && (
          <View style={[styles.featuredPill, { backgroundColor: badgeInfo.bg }]}>
            <Ionicons name="star" size={10} color="#FFFFFF" />
            <Text style={styles.featuredText}>{badgeInfo.label}</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.heartBtn}
          activeOpacity={0.8}
          onPress={onHeartClick}
        >
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={16}
            color={saved ? '#EF4444' : '#0F172A'}
          />
        </TouchableOpacity>
      </View>

      {/* Right Details Column */}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {college.collegeName || 'Unnamed Institution'}
        </Text>

        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={13} color="#2563EB" />
          <Text style={styles.metaText}>
            {cityLabel}, {stateLabel}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="star" size={13} color="#F59E0B" />
          <Text style={styles.ratingBold}>{college.rating ?? '4.5'}</Text>
          <Text style={styles.metaText}>({college.reviewCount ?? 0} reviews)</Text>
        </View>

        {showFeeMeta && feeRange ? (
          <View style={styles.metaRow}>
            <Ionicons name="school-outline" size={13} color="#475569" />
            <Text style={styles.metaText}>
              {courseLevels.join(', ')}  |  ₹
              {Number(feeRange.minFee || 0).toLocaleString('en-IN')} - ₹
              {Number(feeRange.maxFee || 0).toLocaleString('en-IN')}
            </Text>
          </View>
        ) : null}

        {/* Accreditations / Affiliation Pills */}
        <View style={styles.tagsWrap}>
          {accreditations.slice(0, 3).map((tag) => (
            <View key={tag} style={styles.tagChip}>
              <Ionicons name="checkmark-circle-outline" size={11} color="#1D4ED8" />
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>

        {/* Bottom Action Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.outlineBtn}
            activeOpacity={0.8}
            onPress={() => onPressDetails && onPressDetails(college)}
          >
            <Text style={styles.outlineBtnText}>View Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => onPressCourses && onPressCourses(college)}
          >
            <Text style={styles.primaryBtnText}>Apply Now →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 10,
  },
  imageWrap: {
    width: 120,
    height: 136,
    alignSelf: 'center',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  emptyImageSlot: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingTop: 18,
    gap: 4,
  },
  emptySlotText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
  },
  featuredPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  featuredText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
  },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 4,
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingBold: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  metaText: {
    fontSize: 11,
    color: '#475569',
    flexShrink: 1,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#334155',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  primaryBtn: {
    flex: 1.3,
    backgroundColor: '#1D4ED8',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});