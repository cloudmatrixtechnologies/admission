import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MobileTopHeader from '../../components/MobileTopHeader';
import CollegeListCard from '../../components/CollegeListCard';
import {
  getHomeFeedColleges,
  STREAM_CATEGORIES,
} from '../../services/collegeService';

const HERO_BG = require('../../../assets/hero-homepage.jpeg');
const HOME_PAGE_LIMIT = 10;

const STREAM_CHIPS = STREAM_CATEGORIES.map((item) => item.id);

const CATEGORY_ALIASES = {
  Engineering: [
    'eng',
    'engin',
    'enginer',
    'enginerr',
    'enginering',
    'engneering',
    'enginnering',
    'engeneering',
    'engniring',
    'engeenering',
    'enigneering',
    'engg',
    'engh',
    'enginner',
    'engeneer',
    'btech',
    'b.tech',
    'be',
    'b.e',
    'cse',
    'ece',
    'eee',
    'mech',
    'mechanical',
    'civil',
    'computer science',
    'it',
    'information technology',
  ],
  Paramedical: [
    'paramedical',
    'para medical',
    'med',
    'medic',
    'medicl',
    'medcal',
    'mediacl',
    'medcine',
    'medicine',
    'mbbs',
    'bds',
    'bams',
    'bhms',
    'nursing',
    'nursng',
    'pharmacy',
    'pharmcy',
    'bpharm',
    'dental',
    'dentl',
    'physiotherapy',
    'bpt',
  ],
  'Arts & Science': [
    'art',
    'arts',
    'scince',
    'sciense',
    'scence',
    'sience',
    'science',
    'arts and science',
    'arts & scince',
    'arts and scince',
    'arts n science',
    'bsc',
    'b.sc',
    'ba',
    'b.a',
    'bcom',
    'b.com',
    'commerce',
    'comerce',
    'commerece',
    'bca',
    'bba',
  ],
  Diploma: [
    'dip',
    'diplma',
    'diploma',
    'diplomaa',
  ],
  Polytechnic: [
    'polytechnic',
    'polytecnic',
    'polytech',
  ],
  ITI: [
    'iti',
    'i.t.i',
    'industrial training',
    'fitter',
    'welder',
    'electrician',
    'electrcian',
  ],
};

function normalizeQuery(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function resolveSearchCategoryAndCorrection(rawQuery) {
  const cleaned = normalizeQuery(rawQuery);
  if (!cleaned) {
    return {
      rawQuery: '',
      cleanedQuery: '',
      matchedCategory: null,
      correctedTerm: null,
      wasTypo: false,
    };
  }

  const tokens = cleaned.split(' ');

  for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
    const lowerCat = category.toLowerCase();

    const directHit =
      cleaned === lowerCat ||
      aliases.some(
        (alias) =>
          cleaned === alias ||
          tokens.includes(alias) ||
          (alias.length >= 4 && cleaned.includes(alias)) ||
          (cleaned.length >= 4 && alias.startsWith(cleaned))
      );

    if (directHit) {
      return {
        rawQuery,
        cleanedQuery: cleaned,
        matchedCategory: category,
        correctedTerm: category,
        wasTypo: cleaned !== lowerCat,
      };
    }

    const fuzzyHit = tokens.some((tok) => {
      if (tok.length < 4) return false;
      const maxAllowed = tok.length >= 7 ? 2 : 1;
      if (editDistance(tok, lowerCat) <= maxAllowed) return true;
      return aliases.some(
        (alias) => alias.length >= 4 && editDistance(tok, alias) <= maxAllowed
      );
    });

    if (fuzzyHit) {
      return {
        rawQuery,
        cleanedQuery: cleaned,
        matchedCategory: category,
        correctedTerm: category,
        wasTypo: true,
      };
    }
  }

  return {
    rawQuery,
    cleanedQuery: cleaned,
    matchedCategory: null,
    correctedTerm: null,
    wasTypo: false,
  };
}

export default function HomeScreen({ navigation }) {
  const [colleges, setColleges] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [activeChip, setActiveChip] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [searchInfo, setSearchInfo] = useState({
    rawQuery: '',
    cleanedQuery: '',
    matchedCategory: null,
    correctedTerm: null,
    wasTypo: false,
  });

  const loadColleges = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage('');

      try {
        const params = {};
        if (activeChip && !searchInfo.matchedCategory) {
          params.category = activeChip;
        }
        const data = await getHomeFeedColleges(params);
        setColleges(Array.isArray(data) ? data : []);
      } catch (err) {
        setColleges([]);
        setErrorMessage(
          err?.message || 'Unable to load published colleges right now.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeChip, searchInfo.matchedCategory]
  );

  useEffect(() => {
    loadColleges();
  }, [loadColleges]);

  const handleSearch = () => {
    const trimmed = searchInput.trim();
    setAppliedSearch(trimmed);

    if (!trimmed) {
      setSearchInfo({
        rawQuery: '',
        cleanedQuery: '',
        matchedCategory: null,
        correctedTerm: null,
        wasTypo: false,
      });
      return;
    }

    const info = resolveSearchCategoryAndCorrection(trimmed);
    setSearchInfo(info);
  };

  const handleChipPress = (chip) => {
    setActiveChip((prev) => (prev === chip ? '' : chip));
  };

  const filteredColleges = useMemo(() => {
    const q = normalizeQuery(appliedSearch);
    const targetCategory = searchInfo.matchedCategory;

    return colleges.filter((college) => {
      const typeLower = String(
        college.category || college.collegeType || ''
      ).toLowerCase();
      const nameLower = String(college.collegeName || '').toLowerCase();
      const cityLower = String(
        college.city || college.district || ''
      ).toLowerCase();

      if (activeChip && !targetCategory) {
        if (typeLower !== activeChip.toLowerCase()) {
          return false;
        }
      }

      if (q) {
        const categoryMatches = targetCategory
          ? typeLower.includes(targetCategory.toLowerCase()) ||
            nameLower.includes(targetCategory.toLowerCase())
          : false;
        const textMatches =
          nameLower.includes(q) ||
          typeLower.includes(q) ||
          cityLower.includes(q);

        if (!categoryMatches && !textMatches) return false;
      } else if (activeChip && typeLower !== activeChip.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [colleges, activeChip, appliedSearch, searchInfo]);

  const visibleColleges = useMemo(
    () => filteredColleges.slice(0, HOME_PAGE_LIMIT),
    [filteredColleges]
  );

  const hasMoreColleges = filteredColleges.length > HOME_PAGE_LIMIT;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <MobileTopHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadColleges({ isRefresh: true })}
          />
        }
      >
        {/* Hero Banner with Campus & Students Background */}
        <View style={styles.heroBg}>
          <Image
            source={HERO_BG}
            style={styles.heroBgImage}
            resizeMode="stretch"
          />
          <View style={styles.heroOverlay}>
            <View style={styles.guidanceBadge}>
              <Text style={styles.guidanceBadgeText}>ADMISSION GUIDANCE</Text>
            </View>

            <Text style={styles.heroTitleWhite}>Choose Degree, Pick Campus</Text>
            <Text style={styles.heroTitleGold}>Start Your Story</Text>

            {/* Unified Search Bar */}
            <View style={styles.searchPill}>
              <Ionicons name="search" size={18} color="#475569" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by college name, course, or specialization..."
                placeholderTextColor="#64748B"
                value={searchInput}
                onChangeText={(txt) => {
                  setSearchInput(txt);
                  if (!txt.trim()) {
                    setAppliedSearch('');
                    setSearchInfo({
                      rawQuery: '',
                      cleanedQuery: '',
                      matchedCategory: null,
                      correctedTerm: null,
                      wasTypo: false,
                    });
                  }
                }}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
                <Text style={styles.searchBtnText}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Horizontal Backend Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {STREAM_CHIPS.map((chip) => {
            const active = activeChip === chip;
            return (
              <TouchableOpacity
                key={chip}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => handleChipPress(chip)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {chip}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Top Colleges in Tamil Nadu */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Top Colleges in Tamil Nadu</Text>
              <Text style={styles.sectionSub}>
                Discover approved and published institutions
              </Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('Colleges', {
                  stream: activeChip || undefined,
                })
              }
              style={styles.viewAllBtn}
            >
              <Text style={styles.viewAllText}>View All →</Text>
            </TouchableOpacity>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {appliedSearch.trim().length > 0 && (
            <View style={styles.typoBanner}>
              <Ionicons
                name={
                  searchInfo.wasTypo
                    ? 'sparkles-outline'
                    : 'information-circle-outline'
                }
                size={18}
                color="#1D4ED8"
              />
              <View style={{ flex: 1 }}>
                {searchInfo.matchedCategory ? (
                  <>
                    <Text style={styles.typoBannerTitle}>
                      Field Category: {searchInfo.matchedCategory}
                    </Text>
                    <Text style={styles.typoBannerSub}>
                      {searchInfo.wasTypo
                        ? `Spelling corrected "${appliedSearch.trim()}" → "${searchInfo.correctedTerm}" (${searchInfo.matchedCategory} colleges)`
                        : `Showing ${searchInfo.matchedCategory} results for "${appliedSearch.trim()}"`}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.typoBannerTitle}>
                      Search Query: "{appliedSearch.trim()}"
                    </Text>
                    <Text style={styles.typoBannerSub}>
                      Checking college names, courses & specializations. Try
                      terms like Engineering, Paramedical, Arts & Science,
                      Diploma, Polytechnic, or ITI.
                    </Text>
                  </>
                )}
              </View>
            </View>
          )}

          {loading && colleges.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#1D4ED8" />
              <Text style={styles.loadingText}>Loading colleges...</Text>
            </View>
          ) : visibleColleges.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {activeChip || appliedSearch.trim()
                  ? 'No colleges matched your filter. Tap the selected stream again or clear search.'
                  : 'No published colleges yet. Newly added colleges appear here after superAdmin approval.'}
              </Text>
            </View>
          ) : (
            <>
              {visibleColleges.map((college, idx) => {
                const collegeId =
                  college._id || college.collegeId || college.id;
                return (
                  <CollegeListCard
                    key={collegeId || `college-${idx}`}
                    college={college}
                    onPressDetails={(item) =>
                      navigation.navigate('CollegeDetail', { college: item })
                    }
                    onPressCourses={(item) =>
                      navigation.navigate('Courses', {
                        collegeId,
                        collegeName: item.collegeName,
                      })
                    }
                  />
                );
              })}

              {hasMoreColleges ? (
                <TouchableOpacity
                  style={styles.viewMoreBtn}
                  onPress={() =>
                    navigation.navigate('Colleges', {
                      stream: activeChip || undefined,
                    })
                  }
                >
                  <Text style={styles.viewMoreBtnText}>
                    View All {filteredColleges.length} Colleges →
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  heroBg: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    height: 245,
  },
  heroBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'relative',
    zIndex: 1,
    width: '100%',
    height: '100%',
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidanceBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  guidanceBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitleWhite: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  heroTitleGold: {
    color: '#FACC15',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 18,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    width: '100%',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#0F172A',
    paddingVertical: 6,
  },
  searchBtn: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  searchBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipsRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#1D4ED8',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionWrap: {
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  viewAllBtn: {
    paddingVertical: 4,
  },
  viewAllText: {
    color: '#1D4ED8',
    fontSize: 12.5,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 12,
  },
  errorText: { flex: 1, fontSize: 12.5, color: '#991B1B', fontWeight: '600' },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  loadingText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  typoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  typoBannerTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  typoBannerSub: {
    fontSize: 12,
    color: '#334155',
    marginTop: 2,
    lineHeight: 17,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  viewMoreBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  viewMoreBtnText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '800',
  },
});