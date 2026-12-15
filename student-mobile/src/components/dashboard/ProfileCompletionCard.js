import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const EDUCATION_HISTORY_KEYS = ['admizan_mobile_education_history'];
const DOCUMENTS_STORAGE_KEYS = ['admizan_mobile_documents'];

const REQUIRED_DOCUMENT_KEYS = [
  'tenthMarksheet',
  'twelfthMarksheet',
  'aadhaarCard',
  'communityCertificate',
  'transferCertificate',
];

const REQUIRED_DOCUMENT_TITLES = [
  '10th marksheet',
  '12th marksheet',
  'aadhaar card',
  'community certificate',
  'transfer certificate (tc)',
];

async function readFirstValidJson(keys) {
  for (const key of keys) {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore invalid JSON
    }
  }
  return null;
}

function isFilled(val) {
  return val !== undefined && val !== null && String(val).trim() !== '';
}

function isEducationRecordComplete(rec) {
  if (!rec || !isFilled(rec.educationLevel) || !isFilled(rec.status)) {
    return false;
  }
  if (rec.educationLevel === 'school') {
    return isFilled(rec.schoolClass) && isFilled(rec.institutionName);
  }
  return isFilled(rec.institutionName) && isFilled(rec.boardOrUniversity);
}

function hasAcademicResults(educationList = [], academicObj = {}) {
  const hasHigherEdResults = educationList.some((rec) => {
    const semCount = Array.isArray(rec?.semesterResults) ? rec.semesterResults.length : 0;
    const yearCount = Array.isArray(rec?.yearResults) ? rec.yearResults.length : 0;
    const phaseCount = Array.isArray(rec?.professionalPhaseResults)
      ? rec.professionalPhaseResults.length
      : 0;
    return semCount > 0 || yearCount > 0 || phaseCount > 0;
  });

  if (hasHigherEdResults) return true;

  const hasSchoolOrOverallMarks = educationList.some(
    (rec) =>
      (Array.isArray(rec?.subjectMarks) && rec.subjectMarks.length > 0) ||
      (rec?.totalMarksObtained != null && rec?.maximumTotalMarks != null) ||
      rec?.percentage != null ||
      rec?.cgpa != null
  );

  if (hasSchoolOrOverallMarks) return true;

  return (
    (Array.isArray(academicObj?.marksDetails) && academicObj.marksDetails.length > 0) ||
    (Array.isArray(academicObj?.semesterMarks) && academicObj.semesterMarks.length > 0)
  );
}

export default function ProfileCompletionCard({ navigation, overrideStudent }) {
  const { user } = useMobileAuth();
  const [sections, setSections] = useState([
    { key: 'DashboardOverviewScreen', label: 'Personal Profile', done: false },
    { key: 'EducationHistoryScreen', label: 'Education History', done: false },
    { key: 'AcademicMarksScreen', label: 'Academic Results', done: false },
    { key: 'DocumentsScreen', label: 'Documents', done: false },
  ]);

  const computeStatus = useCallback(async () => {
    const savedUserRaw = await readFirstValidJson([USER_STORAGE_KEY]);
    const cachedStudent = {
      ...(savedUserRaw?.student || savedUserRaw || {}),
      ...(user?.student || user || {}),
      ...(overrideStudent || {}),
    };

    let backendStudent = null;
    let backendDocuments = null;

    if (!USE_MOCK_AUTH && (cachedStudent?.id || cachedStudent?._id)) {
      const studentId = cachedStudent.id || cachedStudent._id;
      const [profileRes, docsRes] = await Promise.all([
        apiRequest(`/students/${studentId}`).catch(() => null),
        apiRequest(`/students/${studentId}/documents`).catch(() => null),
      ]);
      if (profileRes?.student) {
        backendStudent = profileRes.student;
      }
      if (Array.isArray(docsRes?.documents)) {
        backendDocuments = docsRes.documents;
      }
    }

    const student = {
      ...cachedStudent,
      ...(backendStudent || {}),
      ...(overrideStudent || {}),
    };

    const educationStored = await readFirstValidJson(EDUCATION_HISTORY_KEYS);
    const documentsStored = await readFirstValidJson(DOCUMENTS_STORAGE_KEYS);

    // 1. Personal Profile (matches updateStudentSchema & studentModel personal fields)
    const personalDone =
      isFilled(student?.fullName) &&
      isFilled(student?.email) &&
      isFilled(student?.dateOfBirth || student?.dob) &&
      isFilled(student?.gender) &&
      isFilled(student?.religion) &&
      isFilled(student?.caste) &&
      isFilled(student?.community) &&
      isFilled(student?.motherTongue) &&
      isFilled(student?.bloodGroup);

    // 2. Education History (matches educationRecordSchema)
    const educationList = Array.isArray(student?.educationHistory)
      ? student.educationHistory
      : Array.isArray(educationStored)
      ? educationStored
      : [];

    const educationDone =
      educationList.length > 0 &&
      educationList.every((rec) => isEducationRecordComplete(rec));

    // 3. Academic Results (matches higher-ed period results, school marks, or legacy academic)
    const academicDone = hasAcademicResults(educationList, student?.academic);

    // 4. Documents (matches all 5 required documents in local storage or backend /documents)
    const docsObj =
      (documentsStored && typeof documentsStored === 'object'
        ? documentsStored
        : null) ||
      (student?.documents && typeof student.documents === 'object'
        ? student.documents
        : {});

    const localDocsComplete = REQUIRED_DOCUMENT_KEYS.every((docKey) =>
      isFilled(docsObj?.[docKey]?.fileName)
    );

    const backendDocTypes = new Set(
      (backendDocuments || []).map((d) =>
        String(d?.documentType || '').trim().toLowerCase()
      )
    );

    const backendDocsComplete =
      backendDocTypes.size > 0 &&
      REQUIRED_DOCUMENT_TITLES.every((title) => backendDocTypes.has(title));

    const documentsDone = localDocsComplete || backendDocsComplete;

    setSections([
      {
        key: 'DashboardOverviewScreen',
        label: 'Personal Profile',
        done: personalDone,
      },
      {
        key: 'EducationHistoryScreen',
        label: 'Education History',
        done: educationDone,
      },
      {
        key: 'AcademicMarksScreen',
        label: 'Academic Results',
        done: academicDone,
      },
      {
        key: 'DocumentsScreen',
        label: 'Documents',
        done: documentsDone,
      },
    ]);
  }, [user, overrideStudent]);

  useFocusEffect(
    useCallback(() => {
      computeStatus();
    }, [computeStatus])
  );

  const completedCount = sections.filter((s) => s.done).length;
  const totalPercentage = completedCount * 25;

  return (
    <View style={styles.statusCard}>
      <View style={styles.topRow}>
        <View style={styles.circleOuter}>
          <View
            style={[
              styles.circleProgressBorder,
              {
                borderTopColor: totalPercentage >= 25 ? '#2563EB' : '#E2E8F0',
                borderRightColor: totalPercentage >= 50 ? '#2563EB' : '#E2E8F0',
                borderBottomColor: totalPercentage >= 75 ? '#2563EB' : '#E2E8F0',
                borderLeftColor: totalPercentage === 100 ? '#16A34A' : '#E2E8F0',
              },
            ]}
          >
            <Text style={styles.circlePercentText}>{totalPercentage}%</Text>
          </View>
        </View>

        <View style={styles.statusTextWrap}>
          <Text style={styles.statusTitle}>Overall Profile Status</Text>
          <Text style={styles.statusSub}>
            {completedCount} of {sections.length} sections completed (25% each)
          </Text>
          <View style={styles.miniTrack}>
            <View
              style={[
                styles.miniFill,
                {
                  width: `${totalPercentage}%`,
                  backgroundColor: totalPercentage === 100 ? '#16A34A' : '#2563EB',
                },
              ]}
            />
          </View>
        </View>
      </View>

      <View style={styles.pillsWrap}>
        {sections.map((sec) => (
          <TouchableOpacity
            key={sec.key}
            activeOpacity={0.75}
            style={[styles.pill, sec.done ? styles.pillDone : styles.pillPending]}
            onPress={() => navigation?.navigate?.(sec.key)}
          >
            <Ionicons
              name={sec.done ? 'checkmark-circle' : 'ellipse-outline'}
              size={14}
              color={sec.done ? '#16A34A' : '#64748B'}
            />
            <Text
              style={[
                styles.pillText,
                sec.done ? styles.pillTextDone : styles.pillTextPending,
              ]}
            >
              {sec.label} (25%)
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  circleOuter: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleProgressBorder: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlePercentText: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14,
    color: '#0F172A',
  },
  statusTextWrap: {
    flex: 1,
  },
  statusTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 15,
    color: '#0F172A',
  },
  statusSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  miniTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginTop: 8,
  },
  miniFill: {
    height: '100%',
    borderRadius: 999,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  pill: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  pillPending: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  pillText: {
    flex: 1,
    fontFamily: 'Prompt_500Medium',
    fontSize: 11.5,
  },
  pillTextDone: {
    color: '#15803D',
  },
  pillTextPending: {
    color: '#475569',
  },
});