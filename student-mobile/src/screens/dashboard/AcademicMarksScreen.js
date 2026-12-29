import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import ProfileCompletionCard from '../../components/dashboard/ProfileCompletionCard';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';
import AccountDeletionModal from '../../components/dashboard/AccountDeletionModal';

const BRAND_LOGO = require('../../../assets/brand_icon.png');

const RESULT_STRUCTURES = ['semester', 'year', 'professionalPhase'];

function getRecordId(item) {
  return item?._id || item?.id || '';
}

function getPeriodFieldByStructure(structure) {
  if (structure === 'year') return 'yearNumber';
  if (structure === 'professionalPhase') return 'phaseNumber';
  return 'semesterNumber';
}

function getResultsArrayFieldByStructure(structure) {
  if (structure === 'year') return 'yearResults';
  if (structure === 'professionalPhase') return 'professionalPhaseResults';
  return 'semesterResults';
}

function parseOptionalNumber(raw) {
  const trimmed = String(raw ?? '').trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

function createEmptySubjectRow() {
  return {
    rowKey: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subjectName: '',
    marksObtained: '',
    maximumMarks: '',
  };
}

export default function AcademicMarksScreen({ navigation }) {
  const { user, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [educationRecords, setEducationRecords] = useState([]);
  const [academic, setAcademic] = useState(null);
  const [selectedRecordId, setSelectedRecordId] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [saving, setSaving] = useState(false);

  // Legacy academic marks modal state (marksDetails / semesterMarks)
  const [academicModalVisible, setAcademicModalVisible] = useState(false);
  const [academicKind, setAcademicKind] = useState('marksDetails'); // 'marksDetails' | 'semesterMarks'
  const [academicEditingIndex, setAcademicEditingIndex] = useState(null);
  const [acadSubjectName, setAcadSubjectName] = useState('');
  const [acadMarksObtained, setAcadMarksObtained] = useState('');
  const [acadMaximumMarks, setAcadMaximumMarks] = useState('');
  const [acadSemester, setAcadSemester] = useState('1');
  const [acadPercentage, setAcadPercentage] = useState('');

  // Period result form state (strictly aligned with higher-education result schemas)
  const [resultStructure, setResultStructure] = useState('semester');
  const [periodNumber, setPeriodNumber] = useState('1');
  const [phaseName, setPhaseName] = useState('');
  const [sgpa, setSgpa] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [maximumGradePoint, setMaximumGradePoint] = useState('');
  const [gradingScale, setGradingScale] = useState('');
  const [marksObtained, setMarksObtained] = useState('');
  const [maximumMarks, setMaximumMarks] = useState('');
  const [percentage, setPercentage] = useState('');
  const [subjectRows, setSubjectRows] = useState([]);
  const [hasArrear, setHasArrear] = useState(false);
  const [arrearCount, setArrearCount] = useState('');

  const higherEdRecords = educationRecords.filter(
    (rec) => rec.educationLevel && rec.educationLevel !== 'school'
  );

  const activeRecord =
    higherEdRecords.find((rec) => getRecordId(rec) === selectedRecordId) ||
    higherEdRecords[0] ||
    null;

  const insets = useSafeAreaInsets();

  const resolveStudentProfileId = useCallback(async () => {
    const directCandidate = user?.student?.id || user?.student?._id;
    if (directCandidate) return String(directCandidate);

    const listRes = await apiRequest('/students');
    const firstStudent = Array.isArray(listRes?.students)
      ? listRes.students[0]
      : null;
    if (firstStudent?.id || firstStudent?._id) {
      return String(firstStudent.id || firstStudent._id);
    }

    if (user?.role === 'student') {
      return String(user?.id || user?._id || '');
    }
    return '';
  }, [user]);

  const fetchAcademicFromBackend = useCallback(async () => {
    if (USE_MOCK_AUTH || !user) {
      setEducationRecords([]);
      setAcademic(null);
      return;
    }
    try {
      const studentId = await resolveStudentProfileId();
      if (!studentId) {
        setEducationRecords([]);
        setAcademic(null);
        return;
      }
      const res = await apiRequest(`/students/${studentId}`);
      const history = Array.isArray(res?.student?.educationHistory)
        ? res.student.educationHistory
        : [];
      setEducationRecords(history);
      setAcademic(res?.student?.academic || null);

      const nextHigher = history.filter(
        (r) => r.educationLevel && r.educationLevel !== 'school'
      );
      setSelectedRecordId((prevId) => {
        const stillExists = nextHigher.some((r) => getRecordId(r) === prevId);
        if (stillExists) return prevId;
        return nextHigher[0] ? getRecordId(nextHigher[0]) : '';
      });
    } catch {
      setEducationRecords([]);
      setAcademic(null);
    }
  }, [user, resolveStudentProfileId]);

  useFocusEffect(
    useCallback(() => {
      fetchAcademicFromBackend();
    }, [fetchAcademicFromBackend])
  );

  const resetForm = (targetRecord = activeRecord) => {
    const defaultStructure =
      targetRecord?.resultStructure &&
      RESULT_STRUCTURES.includes(targetRecord.resultStructure)
        ? targetRecord.resultStructure
        : 'semester';

    setEditingIndex(null);
    setResultStructure(defaultStructure);
    setPeriodNumber('1');
    setPhaseName('');
    setSgpa('');
    setCgpa('');
    setMaximumGradePoint('');
    setGradingScale('');
    setMarksObtained('');
    setMaximumMarks('');
    setPercentage('');
    setSubjectRows([]);
    setHasArrear(false);
    setArrearCount('');
  };

  const openAddModal = () => {
    if (!activeRecord) {
      Alert.alert(
        'Higher Education Record Required',
        'Add a diploma, iti, ug, or pg record in Education History first.'
      );
      return;
    }
    resetForm(activeRecord);
    setModalVisible(true);
  };

  const openEditModal = (entry, idx, structure) => {
    const periodField = getPeriodFieldByStructure(structure);
    setEditingIndex(idx);
    setResultStructure(structure);
    setPeriodNumber(
      entry?.[periodField] != null ? String(entry[periodField]) : String(idx + 1)
    );
    setPhaseName(entry?.phaseName || '');
    setSgpa(entry?.sgpa != null ? String(entry.sgpa) : '');
    setCgpa(entry?.cgpa != null ? String(entry.cgpa) : '');
    setMaximumGradePoint(
      entry?.maximumGradePoint != null ? String(entry.maximumGradePoint) : ''
    );
    setGradingScale(
      entry?.gradingScale != null ? String(entry.gradingScale) : ''
    );
    setMarksObtained(
      entry?.marksObtained != null ? String(entry.marksObtained) : ''
    );
    setMaximumMarks(
      entry?.maximumMarks != null ? String(entry.maximumMarks) : ''
    );
    setPercentage(entry?.percentage != null ? String(entry.percentage) : '');
    setSubjectRows(
      Array.isArray(entry?.subjectMarks)
        ? entry.subjectMarks.map((s, sIdx) => ({
            rowKey: `sub_${sIdx}_${Date.now()}`,
            subjectName: s.subjectName || '',
            marksObtained:
              s.marksObtained != null ? String(s.marksObtained) : '',
            maximumMarks:
              s.maximumMarks != null ? String(s.maximumMarks) : '',
          }))
        : []
    );
    setHasArrear(Boolean(entry?.hasArrear));
    setArrearCount(
      entry?.arrearCount != null ? String(entry.arrearCount) : ''
    );
    setModalVisible(true);
  };

  const updateSubjectRow = (rowKey, field, value) => {
    setSubjectRows((prev) =>
      prev.map((row) =>
        row.rowKey === rowKey ? { ...row, [field]: value } : row
      )
    );
  };

  const buildPeriodEntry = () => {
    const periodField = getPeriodFieldByStructure(resultStructure);
    const parsedPeriod = parseOptionalNumber(periodNumber) ?? 1;

    const entry = {
      [periodField]: parsedPeriod,
    };

    if (resultStructure === 'professionalPhase' && phaseName.trim()) {
      entry.phaseName = phaseName.trim();
    }

    const parsedSgpa = parseOptionalNumber(sgpa);
    if (parsedSgpa !== undefined) entry.sgpa = parsedSgpa;

    const parsedCgpa = parseOptionalNumber(cgpa);
    if (parsedCgpa !== undefined) entry.cgpa = parsedCgpa;

    const parsedMaxGp = parseOptionalNumber(maximumGradePoint);
    if (parsedMaxGp !== undefined) entry.maximumGradePoint = parsedMaxGp;

    const parsedScale = parseOptionalNumber(gradingScale);
    if (parsedScale !== undefined) entry.gradingScale = parsedScale;

    const parsedObtained = parseOptionalNumber(marksObtained);
    if (parsedObtained !== undefined) entry.marksObtained = parsedObtained;

    const parsedMaxMarks = parseOptionalNumber(maximumMarks);
    if (parsedMaxMarks !== undefined) entry.maximumMarks = parsedMaxMarks;

    const parsedPct = parseOptionalNumber(percentage);
    if (parsedPct !== undefined) entry.percentage = parsedPct;

    const normalizedSubjects = subjectRows
      .filter((s) => s.subjectName.trim() !== '')
      .map((s) => ({
        subjectName: s.subjectName.trim(),
        marksObtained: Number(s.marksObtained),
        maximumMarks: Number(s.maximumMarks),
      }));

    if (normalizedSubjects.length > 0) {
      entry.subjectMarks = normalizedSubjects;
    }

    if (hasArrear) {
      entry.hasArrear = true;
      const parsedArrears = parseOptionalNumber(arrearCount);
      if (parsedArrears !== undefined) entry.arrearCount = parsedArrears;
    } else {
      entry.hasArrear = false;
      entry.arrearCount = 0;
    }

    return entry;
  };

  const saveUpdatedPeriodList = async (
    nextList,
    targetStructure = resultStructure
  ) => {
    if (!activeRecord) return;
    const targetId = getRecordId(activeRecord);
    const arrayField = getResultsArrayFieldByStructure(targetStructure);

    const patchBody = {
      resultStructure: targetStructure,
      [arrayField]: nextList,
      semesterResults: targetStructure === 'semester' ? nextList : [],
      yearResults: targetStructure === 'year' ? nextList : [],
      professionalPhaseResults:
        targetStructure === 'professionalPhase' ? nextList : [],
    };

    setSaving(true);
    try {
      if (!USE_MOCK_AUTH && user && targetId) {
        const studentId = await resolveStudentProfileId();
        if (!studentId) {
          Alert.alert(
            'Profile Not Ready',
            'Student profile ID is not available yet.'
          );
          return;
        }

        await apiRequest(`/students/${studentId}/education/${targetId}`, {
          method: 'PATCH',
          body: patchBody,
        });

        await fetchAcademicFromBackend();
      } else {
        setEducationRecords((prev) =>
          prev.map((rec) =>
            getRecordId(rec) === targetId ? { ...rec, ...patchBody } : rec
          )
        );
      }

      setModalVisible(false);
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err?.message || 'Unable to save academic result.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSavePeriodResult = async () => {
    if (!activeRecord) return;
    const arrayField = getResultsArrayFieldByStructure(resultStructure);
    const existingList = Array.isArray(activeRecord[arrayField])
      ? activeRecord[arrayField]
      : [];

    const newEntry = buildPeriodEntry();
    const nextList =
      editingIndex !== null && editingIndex >= 0
        ? existingList.map((item, i) => (i === editingIndex ? newEntry : item))
        : [...existingList, newEntry];

    await saveUpdatedPeriodList(nextList, resultStructure);
  };

  const handleDeletePeriodResult = (idx, structure) => {
    if (!activeRecord) return;
    const arrayField = getResultsArrayFieldByStructure(structure);
    const existingList = Array.isArray(activeRecord[arrayField])
      ? activeRecord[arrayField]
      : [];

    Alert.alert('Remove Result', 'Delete this result entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const nextList = existingList.filter((_, i) => i !== idx);
          await saveUpdatedPeriodList(nextList, structure);
        },
      },
    ]);
  };

  // --- Legacy academic.marksDetails & academic.semesterMarks CRUD ---
  const openAddAcademicRow = (kind) => {
    setAcademicKind(kind);
    setAcademicEditingIndex(null);
    setAcadSubjectName('');
    setAcadMarksObtained('');
    setAcadMaximumMarks('100');
    setAcadSemester('1');
    setAcadPercentage('');
    setAcademicModalVisible(true);
  };

  const openEditAcademicRow = (kind, item, idx) => {
    setAcademicKind(kind);
    setAcademicEditingIndex(idx);
    setAcadSubjectName(item?.subjectName || '');
    setAcadMarksObtained(
      item?.marksObtained != null ? String(item.marksObtained) : ''
    );
    setAcadMaximumMarks(
      item?.maximumMarks != null ? String(item.maximumMarks) : ''
    );
    setAcadSemester(item?.semester != null ? String(item.semester) : '1');
    setAcadPercentage(item?.percentage != null ? String(item.percentage) : '');
    setAcademicModalVisible(true);
  };

  const persistAcademicObject = async (nextAcademic) => {
    setSaving(true);
    try {
      if (!USE_MOCK_AUTH && user) {
        const studentId = await resolveStudentProfileId();
        if (!studentId) {
          Alert.alert(
            'Profile Not Ready',
            'Student profile ID is not available yet.'
          );
          return;
        }
        await apiRequest(`/students/${studentId}`, {
          method: 'PATCH',
          body: { academic: nextAcademic },
        });
        await fetchAcademicFromBackend();
      } else {
        setAcademic(nextAcademic);
      }
      setAcademicModalVisible(false);
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err?.message || 'Unable to update academic marks.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAcademicRow = async () => {
    const trimmedName = acadSubjectName.trim();
    const obtained = parseOptionalNumber(acadMarksObtained);
    const maxMarks = parseOptionalNumber(acadMaximumMarks);

    if (!trimmedName) {
      Alert.alert('Validation Error', 'Subject name is required.');
      return;
    }
    if (obtained === undefined || maxMarks === undefined || maxMarks <= 0) {
      Alert.alert(
        'Validation Error',
        'Enter valid numeric Marks Obtained and Maximum Marks (> 0).'
      );
      return;
    }

    const baseAcademic = academic && typeof academic === 'object' ? academic : {};
    const existingList = Array.isArray(baseAcademic[academicKind])
      ? [...baseAcademic[academicKind]]
      : [];

    let nextEntry;
    if (academicKind === 'semesterMarks') {
      const semNum = parseOptionalNumber(acadSemester) ?? 1;
      nextEntry = {
        semester: semNum,
        subjectName: trimmedName,
        marksObtained: obtained,
        maximumMarks: maxMarks,
      };
    } else {
      const explicitPct = parseOptionalNumber(acadPercentage);
      const computedPct =
        explicitPct !== undefined
          ? explicitPct
          : Math.round((obtained / maxMarks) * 10000) / 100;
      nextEntry = {
        subjectName: trimmedName,
        marksObtained: obtained,
        maximumMarks: maxMarks,
        percentage: computedPct,
      };
    }

    const nextList =
      academicEditingIndex !== null && academicEditingIndex >= 0
        ? existingList.map((row, idx) =>
            idx === academicEditingIndex ? nextEntry : row
          )
        : [...existingList, nextEntry];

    const nextAcademic = {
      ...baseAcademic,
      [academicKind]: nextList,
    };

    await persistAcademicObject(nextAcademic);
  };

  const handleDeleteAcademicRow = (kind, idx) => {
    const baseAcademic = academic && typeof academic === 'object' ? academic : {};
    const existingList = Array.isArray(baseAcademic[kind])
      ? baseAcademic[kind]
      : [];

    Alert.alert('Remove Entry', 'Delete this subject marks entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const nextList = existingList.filter((_, i) => i !== idx);
          await persistAcademicObject({
            ...baseAcademic,
            [kind]: nextList,
          });
        },
      },
    ]);
  };

  const handleLogout = async () => {
    try {
      await (logout || signOut)?.();
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  const handleDeleteAccount = () => setDeleteModalVisible(true);

  const activeStructure =
    activeRecord?.resultStructure &&
    RESULT_STRUCTURES.includes(activeRecord.resultStructure)
      ? activeRecord.resultStructure
      : 'semester';

  const activeArrayField = getResultsArrayFieldByStructure(activeStructure);
  const activePeriodField = getPeriodFieldByStructure(activeStructure);
  const displayedResults = Array.isArray(activeRecord?.[activeArrayField])
    ? activeRecord[activeArrayField]
    : [];

  const marksDetailsList = Array.isArray(academic?.marksDetails)
    ? academic.marksDetails
    : [];
  const semesterMarksList = Array.isArray(academic?.semesterMarks)
    ? academic.semesterMarks
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setDrawerOpen(true)}
          accessibilityLabel="Open sidebar menu"
        >
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.brandHeaderWrap}>
          <Image
            source={BRAND_LOGO}
            style={styles.brandLogoImg}
            resizeMode="contain"
          />
        </View>

        <View style={styles.rightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ProfileCompletionCard navigation={navigation} />

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderText}>
              <Text style={styles.sectionTitle}>3. Academic Results</Text>
              <Text style={styles.sectionSub}>
                Semester, year, and professional-phase results on higher-education records.
              </Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {higherEdRecords.length > 0 ? (
            <View style={styles.chipRow}>
              {higherEdRecords.map((rec, idx) => {
                const recId = getRecordId(rec) || `rec_${idx}`;
                const isSelected = getRecordId(activeRecord) === recId;
                const label = `${String(rec.educationLevel).toUpperCase()}${
                  rec.courseName ? ` — ${rec.courseName}` : ''
                }`;
                return (
                  <TouchableOpacity
                    key={recId}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => setSelectedRecordId(recId)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {!activeRecord ? (
            <View style={styles.emptyBox}>
              <Ionicons name="ribbon-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>
                No higher-education record available
              </Text>
              <Text style={styles.emptySub}>
                Add a diploma, iti, ug, or pg record in Education History first.
              </Text>
            </View>
          ) : displayedResults.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="ribbon-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No results added yet</Text>
              <Text style={styles.emptySub}>
                Tap + Add to enter {activeStructure} results.
              </Text>
            </View>
          ) : (
            displayedResults.map((item, idx) => (
              <View key={`${activePeriodField}_${idx}`} style={styles.resultItem}>
                <View style={styles.resultTopRow}>
                  <View style={styles.resultHeadingWrap}>
                    <Text style={styles.resultTitle}>
                      {resultStructureLabel(activeStructure)} #
                      {item[activePeriodField]}
                    </Text>
                    {item.phaseName ? (
                      <Text style={styles.semTag}>{item.phaseName}</Text>
                    ) : null}
                  </View>

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() =>
                        openEditModal(item, idx, activeStructure)
                      }
                    >
                      <Ionicons
                        name="create-outline"
                        size={18}
                        color="#2563EB"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() =>
                        handleDeletePeriodResult(idx, activeStructure)
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#DC2626"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.metricsRow}>
                  {item.sgpa != null ? (
                    <View style={styles.metricPill}>
                      <Text style={styles.metricLabel}>SGPA</Text>
                      <Text style={styles.metricVal}>{item.sgpa}</Text>
                    </View>
                  ) : null}
                  {item.cgpa != null ? (
                    <View style={styles.metricPill}>
                      <Text style={styles.metricLabel}>CGPA</Text>
                      <Text style={styles.metricVal}>{item.cgpa}</Text>
                    </View>
                  ) : null}
                  {item.maximumGradePoint != null ? (
                    <View style={styles.metricPill}>
                      <Text style={styles.metricLabel}>Max Grade Point</Text>
                      <Text style={styles.metricVal}>
                        {item.maximumGradePoint}
                      </Text>
                    </View>
                  ) : null}
                  {item.hasArrear ? (
                    <View style={[styles.metricPill, styles.arrearPill]}>
                      <Text style={styles.metricLabel}>Arrears</Text>
                      <Text style={styles.arrearVal}>
                        {item.arrearCount ?? 0}
                      </Text>
                    </View>
                  ) : null}
                  {item.percentage != null ? (
                    <View style={styles.metricPill}>
                      <Text style={styles.metricLabel}>Percentage</Text>
                      <Text style={styles.metricVal}>{item.percentage}%</Text>
                    </View>
                  ) : null}
                  {item.marksObtained != null && item.maximumMarks != null ? (
                    <View style={styles.metricPill}>
                      <Text style={styles.metricLabel}>Marks</Text>
                      <Text style={styles.metricVal}>
                        {item.marksObtained} / {item.maximumMarks}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {Array.isArray(item.subjectMarks) &&
                item.subjectMarks.length > 0 ? (
                  <View style={styles.subjectsTable}>
                    {item.subjectMarks.map((sub, sIdx) => (
                      <View
                        key={`${sub.subjectName}_${sIdx}`}
                        style={styles.subjectRow}
                      >
                        <Text style={styles.subjectName} numberOfLines={1}>
                          {sub.subjectName}
                        </Text>
                        <Text style={styles.subjectScore}>
                          {sub.marksObtained} / {sub.maximumMarks}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>

        {academic ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Academic Marks</Text>

            <View style={styles.subjectsTable}>
              <View style={styles.subSectionHead}>
                <Text style={styles.miniLabel}>Marks Details</Text>
                <TouchableOpacity
                  style={styles.inlineAddBtn}
                  onPress={() => openAddAcademicRow('marksDetails')}
                >
                  <Ionicons name="add" size={14} color="#2563EB" />
                  <Text style={styles.inlineAddText}>Add</Text>
                </TouchableOpacity>
              </View>

              {marksDetailsList.length === 0 ? (
                <Text style={styles.emptyInlineText}>No marksDetails entries.</Text>
              ) : (
                marksDetailsList.map((sub, idx) => (
                  <View
                    key={`md_${sub.subjectName}_${idx}`}
                    style={styles.subjectRow}
                  >
                    <Text style={styles.subjectName} numberOfLines={1}>
                      {sub.subjectName}
                    </Text>
                    <Text style={styles.subjectScore}>
                      {sub.marksObtained} / {sub.maximumMarks}
                      {sub.percentage != null ? ` (${sub.percentage}%)` : ''}
                    </Text>
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() =>
                          openEditAcademicRow('marksDetails', sub, idx)
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={17}
                          color="#2563EB"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() =>
                          handleDeleteAcademicRow('marksDetails', idx)
                        }
                      >
                        <Ionicons
                          name="trash-outline"
                          size={17}
                          color="#DC2626"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.subjectsTable}>
              <View style={styles.subSectionHead}>
                <Text style={styles.miniLabel}>Semester Marks</Text>
                <TouchableOpacity
                  style={styles.inlineAddBtn}
                  onPress={() => openAddAcademicRow('semesterMarks')}
                >
                  <Ionicons name="add" size={14} color="#2563EB" />
                  <Text style={styles.inlineAddText}>Add</Text>
                </TouchableOpacity>
              </View>

              {semesterMarksList.length === 0 ? (
                <Text style={styles.emptyInlineText}>
                  No semesterMarks entries.
                </Text>
              ) : (
                semesterMarksList.map((sub, idx) => (
                  <View
                    key={`sm_${sub.subjectName}_${idx}`}
                    style={styles.subjectRow}
                  >
                    <Text style={styles.subjectName} numberOfLines={1}>
                      Sem {sub.semester} — {sub.subjectName}
                    </Text>
                    <Text style={styles.subjectScore}>
                      {sub.marksObtained} / {sub.maximumMarks}
                    </Text>
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() =>
                          openEditAcademicRow('semesterMarks', sub, idx)
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={17}
                          color="#2563EB"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() =>
                          handleDeleteAcademicRow('semesterMarks', idx)
                        }
                      >
                        <Ionicons
                          name="trash-outline"
                          size={17}
                          color="#DC2626"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Education History period result modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingIndex !== null ? 'Edit Result' : 'Add Result'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={[styles.modalForm, { paddingBottom: 24 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
            >
              <Text style={styles.inputLabel}>Result Structure *</Text>
              <View style={styles.chipRow}>
                {RESULT_STRUCTURES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[
                      styles.chip,
                      resultStructure === st && styles.chipActive,
                    ]}
                    onPress={() => setResultStructure(st)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        resultStructure === st && styles.chipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>
                {getPeriodFieldByStructure(resultStructure)} *
              </Text>
              <TextInput
                style={styles.input}
                value={periodNumber}
                onChangeText={setPeriodNumber}
                keyboardType="number-pad"
              />

              {resultStructure === 'professionalPhase' ? (
                <>
                  <Text style={styles.inputLabel}>Phase Name</Text>
                  <TextInput
                    style={styles.input}
                    value={phaseName}
                    onChangeText={setPhaseName}
                  />
                </>
              ) : null}

              <View style={styles.dualRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>SGPA</Text>
                  <TextInput
                    style={styles.input}
                    value={sgpa}
                    onChangeText={setSgpa}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>CGPA</Text>
                  <TextInput
                    style={styles.input}
                    value={cgpa}
                    onChangeText={setCgpa}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.dualRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Maximum Grade Point</Text>
                  <TextInput
                    style={styles.input}
                    value={maximumGradePoint}
                    onChangeText={setMaximumGradePoint}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Grading Scale</Text>
                  <TextInput
                    style={styles.input}
                    value={gradingScale}
                    onChangeText={setGradingScale}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.dualRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Marks Obtained</Text>
                  <TextInput
                    style={styles.input}
                    value={marksObtained}
                    onChangeText={setMarksObtained}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Maximum Marks</Text>
                  <TextInput
                    style={styles.input}
                    value={maximumMarks}
                    onChangeText={setMaximumMarks}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Percentage</Text>
              <TextInput
                style={styles.input}
                value={percentage}
                onChangeText={setPercentage}
                keyboardType="numeric"
              />

              <View style={styles.subjectHeaderRow}>
                <Text style={styles.inputLabel}>Subject Marks</Text>
                <TouchableOpacity
                  style={styles.addSubBtn}
                  onPress={() =>
                    setSubjectRows((prev) => [...prev, createEmptySubjectRow()])
                  }
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={16}
                    color="#2563EB"
                  />
                  <Text style={styles.addSubBtnText}>Add Subject</Text>
                </TouchableOpacity>
              </View>

              {subjectRows.map((row, idx) => (
                <View key={row.rowKey} style={styles.subjectBox}>
                  <View style={styles.subjectTop}>
                    <Text style={styles.miniLabel}>Subject {idx + 1}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        setSubjectRows((prev) =>
                          prev.filter((r) => r.rowKey !== row.rowKey)
                        )
                      }
                    >
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color="#DC2626"
                      />
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.input}
                    value={row.subjectName}
                    onChangeText={(val) =>
                      updateSubjectRow(row.rowKey, 'subjectName', val)
                    }
                  />
                  <View style={styles.dualRow}>
                    <View style={styles.halfCol}>
                      <Text style={styles.miniLabel}>Marks Obtained</Text>
                      <TextInput
                        style={styles.input}
                        value={row.marksObtained}
                        onChangeText={(val) =>
                          updateSubjectRow(row.rowKey, 'marksObtained', val)
                        }
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.halfCol}>
                      <Text style={styles.miniLabel}>Maximum Marks</Text>
                      <TextInput
                        style={styles.input}
                        value={row.maximumMarks}
                        onChangeText={(val) =>
                          updateSubjectRow(row.rowKey, 'maximumMarks', val)
                        }
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>
              ))}

              <TouchableOpacity
                style={styles.arrearToggleRow}
                onPress={() => {
                  const nextVal = !hasArrear;
                  setHasArrear(nextVal);
                  if (!nextVal) setArrearCount('');
                }}
              >
                <Ionicons
                  name={hasArrear ? 'checkbox' : 'square-outline'}
                  size={20}
                  color="#2563EB"
                />
                <Text style={styles.arrearLabel}>Has Arrear</Text>
              </TouchableOpacity>

              {hasArrear ? (
                <>
                  <Text style={styles.inputLabel}>Arrear Count</Text>
                  <TextInput
                    style={styles.input}
                    value={arrearCount}
                    onChangeText={setArrearCount}
                    keyboardType="number-pad"
                  />
                </>
              ) : null}
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 14) + 10 },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { marginTop: 0 },
                  saving && styles.saveBtnDisabled,
                ]}
                onPress={handleSavePeriodResult}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving
                    ? 'Saving...'
                    : editingIndex !== null
                    ? 'Update Result'
                    : 'Save Result'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Legacy academic.marksDetails / academic.semesterMarks modal */}
      <Modal
        visible={academicModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAcademicModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {academicEditingIndex !== null ? 'Edit ' : 'Add '}
                {academicKind === 'semesterMarks'
                  ? 'Semester Mark'
                  : 'Marks Detail'}
              </Text>
              <TouchableOpacity onPress={() => setAcademicModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={[styles.modalForm, { paddingBottom: 24 }]}
              keyboardShouldPersistTaps="handled"
            >
              {academicKind === 'semesterMarks' ? (
                <>
                  <Text style={styles.inputLabel}>Semester *</Text>
                  <TextInput
                    style={styles.input}
                    value={acadSemester}
                    onChangeText={setAcadSemester}
                    keyboardType="number-pad"
                  />
                </>
              ) : null}

              <Text style={styles.inputLabel}>Subject Name *</Text>
              <TextInput
                style={styles.input}
                value={acadSubjectName}
                onChangeText={setAcadSubjectName}
              />

              <View style={styles.dualRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Marks Obtained *</Text>
                  <TextInput
                    style={styles.input}
                    value={acadMarksObtained}
                    onChangeText={setAcadMarksObtained}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Maximum Marks *</Text>
                  <TextInput
                    style={styles.input}
                    value={acadMaximumMarks}
                    onChangeText={setAcadMaximumMarks}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {academicKind === 'marksDetails' ? (
                <>
                  <Text style={styles.inputLabel}>Percentage (auto if blank)</Text>
                  <TextInput
                    style={styles.input}
                    value={acadPercentage}
                    onChangeText={setAcadPercentage}
                    keyboardType="numeric"
                  />
                </>
              ) : null}
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: Math.max(insets.bottom, 14) + 10 },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { marginTop: 0 },
                  saving && styles.saveBtnDisabled,
                ]}
                onPress={handleSaveAcademicRow}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving
                    ? 'Saving...'
                    : academicEditingIndex !== null
                    ? 'Update Entry'
                    : 'Save Entry'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="AcademicMarksScreen"
        studentName={user?.fullName || 'Student Profile'}
        studentSubtitle={user?.studentIdDisplay || user?.studentId || ''}
        onSelectRoute={(routeKey) => {
          if (routeKey === 'AcademicMarksScreen') return;
          navigation.navigate(routeKey);
        }}
        onLogout={handleLogout}
        onDeleteAccount={handleDeleteAccount}
      />

      <AccountDeletionModal
        visible={deleteModalVisible}
        role={user?.role === 'parent' ? 'parent' : 'student'}
        onClose={() => setDeleteModalVisible(false)}
        onConfirmed={handleLogout}
      />
    </SafeAreaView>
  );
}

function resultStructureLabel(structure) {
  if (structure === 'year') return 'Year';
  if (structure === 'professionalPhase') return 'Phase';
  return 'Semester';
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuBtn: { padding: 4 },
  brandHeaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  brandLogoImg: { width: 150, height: 36 },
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardHeaderText: { flex: 1 },
  sectionTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  sectionSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { fontFamily: 'Prompt_600SemiBold', fontSize: 13, color: '#FFFFFF' },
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
  resultItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultHeadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  resultTitle: { fontFamily: 'Prompt_700Bold', fontSize: 15, color: '#0F172A' },
  semTag: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11,
    color: '#1D4ED8',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 2 },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricPill: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  arrearPill: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  metricLabel: { fontFamily: 'Prompt_500Medium', fontSize: 11, color: '#64748B' },
  metricVal: { fontFamily: 'Prompt_700Bold', fontSize: 13.5, color: '#1D4ED8' },
  arrearVal: { fontFamily: 'Prompt_700Bold', fontSize: 13.5, color: '#DC2626' },
  subjectsTable: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    gap: 6,
  },
  subSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: '#EFF6FF',
  },
  inlineAddText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#2563EB',
  },
  emptyInlineText: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subjectName: {
    flex: 1,
    fontFamily: 'Prompt_500Medium',
    fontSize: 13,
    color: '#334155',
  },
  subjectScore: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '88%',
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  modalForm: { paddingBottom: 24, gap: 8 },
  modalFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  inputLabel: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#334155',
    marginTop: 4,
  },
  miniLabel: {
    fontFamily: 'Prompt_500Medium',
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 4,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  chipText: { fontFamily: 'Prompt_500Medium', fontSize: 12, color: '#475569' },
  chipTextActive: { fontFamily: 'Prompt_700Bold', color: '#2563EB' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  dualRow: { flexDirection: 'row', gap: 10 },
  halfCol: { flex: 1 },
  subjectHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  addSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  addSubBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12,
    color: '#2563EB',
  },
  subjectBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  subjectTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrearToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  arrearLabel: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13,
    color: '#334155',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  saveBtnDisabled: { opacity: 0.65 },
  saveBtnText: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#FFFFFF',
  },
});