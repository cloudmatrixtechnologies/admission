import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MobileTopHeader from '../../components/MobileTopHeader';
import { submitContactInquiry } from '../../services/collegeService';
import { useMobileAuth } from '../../context/MobileAuthContext';

const SUPPORT_PHONE = '+916369247296'; // Replace with your official Admizan phone
const SUPPORT_EMAIL = 'support@admizan.com'; // Replace with your official support email

const FAQS = [
  {
    q: 'How do I save colleges to my Wishlist?',
    a: 'Tap the heart icon on any college card or inside the college detail screen. Your saved colleges sync to your account automatically.',
  },
  {
    q: 'Why does the app log me out automatically?',
    a: 'For your account security, sessions show a warning after 13 minutes of inactivity and auto-logout after 15 minutes (with an 8-hour maximum session limit).',
  },
  {
    q: 'What documents should I keep ready?',
    a: 'Keep your 10th/12th marksheets, transfer certificate, community certificate (if applicable), and passport-size photo ready in your Dashboard.',
  },
];

export default function ContactScreen() {
  const { user, isAuthenticated } = useMobileAuth();

  const [inquiryType, setInquiryType] = useState('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusType, setStatusType] = useState('info'); // 'success' | 'error' | 'info'
  const [openFaqIndex, setOpenFaqIndex] = useState(null);

  useEffect(() => {
    if (isAuthenticated && user && inquiryType === 'student') {
      if (!fullName && user.fullName) setFullName(user.fullName);
      if (!mobileNumber && user.mobileNumber) {
        setMobileNumber(String(user.mobileNumber).replace(/\D/g, '').slice(-10));
      }
      if (!email && user.email) setEmail(user.email);
    }
  }, [isAuthenticated, user, inquiryType]);

  const handleSubmit = async () => {
    setStatusMsg('');
    if (!fullName.trim() || !mobileNumber.trim() || !message.trim()) {
      setStatusType('error');
      setStatusMsg('Please fill in Name, Mobile Number, and Message.');
      return;
    }

    if (mobileNumber.trim().length !== 10) {
      setStatusType('error');
      setStatusMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        inquiryType === 'partner'
          ? {
              inquiryType: 'partner',
              institutionName: fullName.trim(),
              contactPersonName: fullName.trim(),
              organizationType: subject.trim() || 'College / University',
              email: email.trim(),
              mobileNumber: mobileNumber.trim(),
              requirementsMessage: message.trim(),
            }
          : {
              inquiryType: 'student',
              fullName: fullName.trim(),
              email: email.trim(),
              mobileNumber: mobileNumber.trim(),
              subject: subject.trim() || 'Admission Guidance',
              message: message.trim(),
            };

      const res = await submitContactInquiry(payload);
      setStatusType('success');
      setStatusMsg(
        res?.message || 'Inquiry submitted successfully! Our team will contact you soon.'
      );
      setSubject('');
      setMessage('');
      if (!isAuthenticated || inquiryType === 'partner') {
        setFullName('');
        setEmail('');
        setMobileNumber('');
      }
    } catch (err) {
      setStatusType('error');
      setStatusMsg(
        err?.message || 'Unable to submit your message. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <MobileTopHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <Text style={styles.title}>Contact & Support</Text>
        <Text style={styles.subtitle}>
          Reach our Salem counselling desk or register an institution partnership
        </Text>

        {/* Inquiry Type Toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              inquiryType === 'student' && styles.toggleActive,
            ]}
            onPress={() => {
              setInquiryType('student');
              setStatusMsg('');
            }}
          >
            <Text
              style={[
                styles.toggleText,
                inquiryType === 'student' && styles.toggleTextActive,
              ]}
            >
              Student Inquiry
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toggleBtn,
              inquiryType === 'partner' && styles.toggleActive,
            ]}
            onPress={() => {
              setInquiryType('partner');
              setStatusMsg('');
            }}
          >
            <Text
              style={[
                styles.toggleText,
                inquiryType === 'partner' && styles.toggleTextActive,
              ]}
            >
              College Partnership
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          {statusMsg ? (
            <View
              style={[
                styles.alertBox,
                statusType === 'error' && styles.alertError,
                statusType === 'success' && styles.alertSuccess,
              ]}
            >
              <Text
                style={[
                  styles.alertText,
                  statusType === 'error' && styles.alertErrorText,
                  statusType === 'success' && styles.alertSuccessText,
                ]}
              >
                {statusMsg}
              </Text>
            </View>
          ) : null}

          <Text style={styles.label}>
            {inquiryType === 'partner' ? 'Institution Name *' : 'Full Name *'}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={
              inquiryType === 'partner'
                ? 'Enter college or institution name'
                : 'Enter student / parent name'
            }
            placeholderTextColor="#94A3B8"
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.label}>Mobile Number *</Text>
          <TextInput
            style={styles.input}
            placeholder="10-digit mobile number"
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            maxLength={10}
            value={mobileNumber}
            onChangeText={(t) => setMobileNumber(t.replace(/\D/g, ''))}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="name@example.com"
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>
            {inquiryType === 'partner' ? 'Institution Type' : 'Subject'}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={
              inquiryType === 'partner'
                ? 'Engineering / Arts & Science / Medical'
                : 'Course guidance, fee details, etc.'
            }
            placeholderTextColor="#94A3B8"
            value={subject}
            onChangeText={setSubject}
          />

          <Text style={styles.label}>Message *</Text>
          <TextInput
            style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
            placeholder="How can our guidance team help you?"
            placeholderTextColor="#94A3B8"
            multiline
            value={message}
            onChangeText={setMessage}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitBtnText}>Send Message →</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Support Actions */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)}
          >
            <Ionicons name="call-outline" size={18} color="#1D4ED8" />
            <Text style={styles.quickBtnText}>Call Support</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
          >
            <Ionicons name="mail-outline" size={18} color="#1D4ED8" />
            <Text style={styles.quickBtnText}>Email Support</Text>
          </TouchableOpacity>
        </View>

        {/* FAQs */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {FAQS.map((item, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <TouchableOpacity
              key={item.q}
              style={styles.faqCard}
              activeOpacity={0.8}
              onPress={() => setOpenFaqIndex(isOpen ? null : idx)}
            >
              <View style={styles.faqHeader}>
                <Text style={styles.faqQ}>{item.q}</Text>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#475569"
                />
              </View>
              {isOpen ? <Text style={styles.faqA}>{item.a}</Text> : null}
            </TouchableOpacity>
          );
        })}

        {/* Salem Office Info */}
        <View style={styles.officeCard}>
          <Ionicons name="location-outline" size={20} color="#1D4ED8" />
          <View style={{ flex: 1 }}>
            <Text style={styles.officeTitle}>Admizan Admissions Office</Text>
            <Text style={styles.officeText}>
              Salem, Tamil Nadu • Mon – Sat, 9:30 AM – 6:30 PM
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 14, paddingBottom: 28 },
  title: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 12.5, color: '#64748B', marginTop: 3, marginBottom: 14 },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: '#FFFFFF' },
  toggleText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  toggleTextActive: { color: '#1D4ED8', fontWeight: '800' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  alertBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  alertError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  alertSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  alertText: { color: '#1D4ED8', fontSize: 12.5, fontWeight: '600' },
  alertErrorText: { color: '#B91C1C' },
  alertSuccessText: { color: '#15803D' },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  submitBtn: {
    backgroundColor: '#1D4ED8',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingVertical: 12,
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 18,
    marginBottom: 8,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 13,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  faqQ: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  faqA: {
    fontSize: 12.5,
    color: '#475569',
    marginTop: 6,
    lineHeight: 18,
  },
  officeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  officeTitle: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  officeText: { fontSize: 12, color: '#475569', marginTop: 2 },
});