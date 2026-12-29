import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MobileTopHeader from '../../components/MobileTopHeader';

const HIGHLIGHTS = [
  { value: '6', label: 'Streams' },
  { value: '1', label: 'Profile' },
  { value: 'Salem', label: 'Help Desk' },
];

const TRUST_PILLARS = [
  {
    icon: 'business',
    iconBg: '#DBEAFE',
    iconColor: '#1D4ED8',
    title: 'Verified Campuses',
    desc: 'Approved Engineering, Arts & Science, Diploma, ITI, Polytechnic, and Paramedical colleges.',
  },
  {
    icon: 'wallet',
    iconBg: '#D1FAE5',
    iconColor: '#059669',
    title: 'Clear Fee Insights',
    desc: 'Review tuition ranges, affiliations, and eligibility details upfront before applying.',
  },
  {
    icon: 'document-text',
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    title: 'Single Profile',
    desc: 'Fill your student details and upload marksheets once to apply across multiple colleges.',
  },
  {
    icon: 'headset',
    iconBg: '#EDE9FE',
    iconColor: '#7C3AED',
    title: 'Guided Support',
    desc: 'Personalised admission counselling from our Salem team at every step of your journey.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Discover & Filter',
    desc: 'Browse published colleges and courses across Tamil Nadu by stream and location.',
  },
  {
    step: '02',
    title: 'Shortlist & Compare',
    desc: 'Save up to 3 favourite colleges in your Wishlist to compare them side by side.',
  },
  {
    step: '03',
    title: 'Apply with Ease',
    desc: 'Submit course applications with one student profile and track updates anytime.',
  },
];

const STREAMS = [
  { label: 'Engineering', icon: 'construct' },
  { label: 'Arts & Science', icon: 'flask' },
  { label: 'Diploma', icon: 'ribbon' },
  { label: 'Polytechnic', icon: 'cog' },
  { label: 'ITI', icon: 'hammer' },
  { label: 'Paramedical', icon: 'medkit' },
];

export default function AboutScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <MobileTopHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroCircleLg} />
          <View style={styles.heroCircleSm} />

          <View style={styles.heroBadge}>
            <Ionicons name="sparkles" size={12} color="#FACC15" />
            <Text style={styles.heroBadgeText}>ABOUT ADMIZAN</Text>
          </View>

          <Text style={styles.heroTitle}>
            Your Choice. Your College.{'\n'}
            <Text style={styles.heroTitleAccent}>Your Future.</Text>
          </Text>

          <Text style={styles.heroSubtitle}>
            Admizan simplifies higher-education discovery and admissions for
            students and parents across Tamil Nadu with verified data and
            transparent guidance.
          </Text>

          <View style={styles.statsStrip}>
            {HIGHLIGHTS.map((item, idx) => (
              <View
                key={item.label}
                style={[
                  styles.statItem,
                  idx < HIGHLIGHTS.length - 1 && styles.statDivider,
                ]}
              >
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Mission Card */}
        <View style={styles.missionCard}>
          <View style={styles.missionAccent} />
          <View style={styles.missionBody}>
            <View style={styles.missionHeader}>
              <View style={styles.missionIconWrap}>
                <Ionicons name="compass" size={18} color="#1D4ED8" />
              </View>
              <Text style={styles.missionTitle}>Our Mission</Text>
            </View>
            <Text style={styles.missionText}>
              To remove confusion from college admissions by bringing approved
              institutions, course options, fee visibility, and real human
              counselling into one simple mobile experience.
            </Text>
          </View>
        </View>

        {/* Why Students Trust Admizan — 2x2 Grid */}
        <Text style={styles.sectionTitle}>Why Students Trust Admizan</Text>
        <View style={styles.grid}>
          {TRUST_PILLARS.map((item) => (
            <View key={item.title} style={styles.gridCard}>
              <View
                style={[styles.iconTile, { backgroundColor: item.iconBg }]}
              >
                <Ionicons name={item.icon} size={20} color={item.iconColor} />
              </View>
              <Text style={styles.gridTitle}>{item.title}</Text>
              <Text style={styles.gridDesc}>{item.desc}</Text>
            </View>
          ))}
        </View>

        {/* How It Works */}
        <Text style={styles.sectionTitle}>How Admizan Works</Text>
        <View style={styles.stepsCard}>
          {JOURNEY_STEPS.map((item, idx) => (
            <View
              key={item.step}
              style={[
                styles.stepRow,
                idx < JOURNEY_STEPS.length - 1 && styles.stepRowSpacing,
              ]}
            >
              <View style={styles.stepLeft}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>{item.step}</Text>
                </View>
                {idx < JOURNEY_STEPS.length - 1 ? (
                  <View style={styles.stepConnector} />
                ) : null}
              </View>

              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Streams We Cover */}
        <Text style={styles.sectionTitle}>Streams We Cover</Text>
        <View style={styles.streamsWrap}>
          {STREAMS.map((stream) => (
            <View key={stream.label} style={styles.streamPill}>
              <Ionicons name={stream.icon} size={14} color="#1D4ED8" />
              <Text style={styles.streamText}>{stream.label}</Text>
            </View>
          ))}
        </View>

        {/* Bottom CTA */}
        <View style={styles.ctaCard}>
          <View style={styles.ctaHeader}>
            <Ionicons name="school" size={22} color="#FACC15" />
            <Text style={styles.ctaTitle}>Ready to find your campus?</Text>
          </View>
          <Text style={styles.ctaSub}>
            Explore approved colleges across Tamil Nadu or speak with our Salem
            guidance desk.
          </Text>

          <View style={styles.ctaBtnRow}>
            <TouchableOpacity
              style={styles.ctaPrimary}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Colleges')}
            >
              <Text style={styles.ctaPrimaryText}>Explore Colleges</Text>
              <Ionicons name="arrow-forward" size={16} color="#0F172A" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ctaSecondary}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Contact')}
            >
              <Ionicons name="call" size={15} color="#FFFFFF" />
              <Text style={styles.ctaSecondaryText}>Contact</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F1F5F9' },
  scroll: { padding: 14, paddingBottom: 28 },

  // Hero
  heroCard: {
    backgroundColor: '#1D4ED8',
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 5,
  },
  heroCircleLg: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -55,
    right: -45,
  },
  heroCircleSm: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(250, 204, 21, 0.12)',
    bottom: -30,
    left: -30,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    lineHeight: 31,
  },
  heroTitleAccent: {
    color: '#FACC15',
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 10,
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.22)',
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 18,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.2)',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },

  // Mission
  missionCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  missionAccent: {
    width: 5,
    backgroundColor: '#1D4ED8',
  },
  missionBody: {
    flex: 1,
    padding: 14,
  },
  missionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  missionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  missionText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
  },

  // Sections
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 20,
    marginBottom: 10,
  },

  // 2x2 Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  gridTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  gridDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },

  // How It Works
  stepsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
  },
  stepRowSpacing: {
    paddingBottom: 14,
  },
  stepLeft: {
    alignItems: 'center',
  },
  stepBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    color: '#1D4ED8',
    fontSize: 12.5,
    fontWeight: '900',
  },
  stepConnector: {
    width: 2,
    flex: 1,
    backgroundColor: '#DBEAFE',
    marginTop: 4,
  },
  stepContent: {
    flex: 1,
    paddingTop: 2,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  stepDesc: {
    fontSize: 12.5,
    color: '#64748B',
    lineHeight: 18,
    marginTop: 2,
  },

  // Streams
  streamsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  streamPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  streamText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
  },

  // Bottom CTA
  ctaCard: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 18,
    marginTop: 20,
  },
  ctaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  ctaSub: {
    color: '#CBD5E1',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 6,
  },
  ctaBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  ctaPrimary: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FACC15',
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaPrimaryText: {
    color: '#0F172A',
    fontSize: 13.5,
    fontWeight: '800',
  },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaSecondaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});