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

const EDUCATION_LEVELS = ['school', 'diploma', 'iti', 'ug', 'pg'];
const SCHOOL_CLASSES = ['below9th', '9th', '10th', '11th', '12th'];
const RECORD_STATUSES = ['completed', 'currentlyStudying', 'discontinued'];

function getRecordId(item) {
  return item?._id || item?.id || '';
}

function createEmptySubjectRow() {
  return {
    rowKey: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subjectName: '',
    marksObtained: '',
    maximumMarks: '',
  };
}

function parseOptionalNumber(raw) {
  const trimmed = String(raw ?? '').trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

export default function EducationHistoryScreen({ navigation }) {
  const { user, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [records, setRecords] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [saving, setSaving] = useState(false);

  // Core qualification fields
  const [educationLevel, setEducationLevel] = useState('school');
  const [schoolClass, setSchoolClass] = useState('10th');
  const [status, setStatus] = useState('completed');
  const [qualificationName, setQualificationName] = useState('');
  const [courseName, setCourseName] = useState('');
  const [streamOrGroup, setStreamOrGroup] = useState('');
  const [boardOrUniversity, setBoardOrUniversity] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [startYear, setStartYear] = useState('');
  const [completionYear, setCompletionYear] = useState('');

  // Marks, percentage, CGPA & arrears
  const [totalMarksObtained, setTotalMarksObtained] = useState('');
  const [maximumTotalMarks, setMaximumTotalMarks] = useState('');
  const [percentage, setPercentage] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [gradingScale, setGradingScale] = useState('');
  const [subjectRows, setSubjectRows] = useState([]);
  const [hasCurrentArrear, setHasCurrentArrear] = useState(false);
  const [currentArrearCount, setCurrentArrearCount] = useState('');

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

  const fetchEducationFromBackend = useCallback(async () => {
    if (USE_MOCK_AUTH || !user) {
      setRecords([]);
      return;
    }
    try {
      const studentId = await resolveStudentProfileId();
      if (!studentId) {
        setRecords([]);
        return;
      }
      const profileRes = await apiRequest(`/students/${studentId}`);
      const backendHistory = profileRes?.student?.educationHistory;
      setRecords(Array.isArray(backendHistory) ? backendHistory : []);
    } catch {
      setRecords([]);
    }
  }, [user, resolveStudentProfileId]);

  useFocusEffect(
    useCallback(() => {
      fetchEducationFromBackend();
    }, [fetchEducationFromBackend])
  );

  const resetForm = () => {
    setEditingRecord(null);
    setEducationLevel('school');
    setSchoolClass('10th');
    setStatus('completed');
    setQualificationName('');
    setCourseName('');
    setStreamOrGroup('');
    setBoardOrUniversity('');
    setInstitutionName('');
    setStartYear('');
    setCompletionYear('');
    setTotalMarksObtained('');
    setMaximumTotalMarks('');
    setPercentage('');
    setCgpa('');
    setGradingScale('');
    setSubjectRows([]);
    setHasCurrentArrear(false);
    setCurrentArrearCount('');
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingRecord(item);
    setEducationLevel(item.educationLevel || 'school');
    setSchoolClass(item.schoolClass || '10th');
    setStatus(item.status || 'completed');
    setQualificationName(item.qualificationName || '');
    setCourseName(item.courseName || '');
    setStreamOrGroup(item.streamOrGroup || '');
    setBoardOrUniversity(item.boardOrUniversity || '');
    setInstitutionName(item.institutionName || '');
    setStartYear(item.startYear != null ? String(item.startYear) : '');
    setCompletionYear(
      item.completionYear != null ? String(item.completionYear) : ''
    );
    setTotalMarksObtained(
      item.totalMarksObtained != null ? String(item.totalMarksObtained) : ''
    );
    setMaximumTotalMarks(
      item.maximumTotalMarks != null ? String(item.maximumTotalMarks) : ''
    );
    setPercentage(item.percentage != null ? String(item.percentage) : '');
    setCgpa(item.cgpa != null ? String(item.cgpa) : '');
    setGradingScale(
      item.gradingScale != null ? String(item.gradingScale) : ''
    );
    setSubjectRows(
      Array.isArray(item.subjectMarks)
        ? item.subjectMarks.map((s, idx) => ({
            rowKey: `sub_${idx}_${Date.now()}`,
            subjectName: s.subjectName || '',
            marksObtained:
              s.marksObtained != null ? String(s.marksObtained) : '',
            maximumMarks:
              s.maximumMarks != null ? String(s.maximumMarks) : '',
          }))
        : []
    );
    setHasCurrentArrear(Boolean(item.hasCurrentArrear));
    setCurrentArrearCount(
      item.currentArrearCount != null ? String(item.currentArrearCount) : ''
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

  const buildEducationPayload = () => {
    const isSchool = educationLevel === 'school';
    const payload = {
      educationLevel,
      status,
    };

    if (isSchool) {
      payload.schoolClass = schoolClass;
    }

    if (qualificationName.trim()) {
      payload.qualificationName = qualificationName.trim();
    }
    if (courseName.trim()) {
      payload.courseName = courseName.trim();
    }
    if (streamOrGroup.trim()) {
      payload.streamOrGroup = streamOrGroup.trim();
    }
    if (boardOrUniversity.trim()) {
      payload.boardOrUniversity = boardOrUniversity.trim();
    }
    if (institutionName.trim()) {
      payload.institutionName = institutionName.trim();
    }

    const parsedStartYear = parseOptionalNumber(startYear);
    if (parsedStartYear !== undefined) {
      payload.startYear = parsedStartYear;
    }

    const parsedCompletionYear = parseOptionalNumber(completionYear);
    if (parsedCompletionYear !== undefined) {
      payload.completionYear = parsedCompletionYear;
    }

    const canCollectSchoolMarks = !isSchool || schoolClass !== 'below9th';
    if (canCollectSchoolMarks) {
      const parsedObtained = parseOptionalNumber(totalMarksObtained);
      const parsedMax = parseOptionalNumber(maximumTotalMarks);
      const parsedPct = parseOptionalNumber(percentage);
      const parsedCgpa = parseOptionalNumber(cgpa);
      const parsedScale = parseOptionalNumber(gradingScale);

      if (parsedObtained !== undefined) {
        payload.totalMarksObtained = parsedObtained;
      }
      if (parsedMax !== undefined) {
        payload.maximumTotalMarks = parsedMax;
      }
      if (parsedPct !== undefined) {
        payload.percentage = parsedPct;
      }
      if (parsedCgpa !== undefined) {
        payload.cgpa = parsedCgpa;
      }
      if (parsedScale !== undefined) {
        payload.gradingScale = parsedScale;
      }

      const normalizedSubjects = subjectRows
        .filter((s) => s.subjectName.trim() !== '')
        .map((s) => ({
          subjectName: s.subjectName.trim(),
          marksObtained: Number(s.marksObtained),
          maximumMarks: Number(s.maximumMarks),
        }));

      if (normalizedSubjects.length > 0) {
        payload.subjectMarks = normalizedSubjects;
      }
    }

    if (hasCurrentArrear) {
      payload.hasCurrentArrear = true;
      const parsedArrearCount = parseOptionalNumber(currentArrearCount);
      if (parsedArrearCount !== undefined) {
        payload.currentArrearCount = parsedArrearCount;
      }
    } else if (editingRecord) {
      payload.hasCurrentArrear = false;
      payload.currentArrearCount = 0;
    }

    // Preserve existing higher-education result structure when editing a non-school record
    if (!isSchool && editingRecord) {
      if (editingRecord.resultStructure) {
        payload.resultStructure = editingRecord.resultStructure;
      }
      if (
        Array.isArray(editingRecord.semesterResults) &&
        editingRecord.semesterResults.length > 0
      ) {
        payload.semesterResults = editingRecord.semesterResults;
      }
      if (
        Array.isArray(editingRecord.yearResults) &&
        editingRecord.yearResults.length > 0
      ) {
        payload.yearResults = editingRecord.yearResults;
      }
      if (
        Array.isArray(editingRecord.professionalPhaseResults) &&
        editingRecord.professionalPhaseResults.length > 0
      ) {
        payload.professionalPhaseResults = editingRecord.professionalPhaseResults;
      }
    }

    return payload;
  };

  const handleSaveRecord = async () => {
    const payload = buildEducationPayload();
    const editingId = getRecordId(editingRecord);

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

        await apiRequest(
          editingId
            ? `/students/${studentId}/education/${editingId}`
            : `/students/${studentId}/education`,
          {
            method: editingId ? 'PATCH' : 'POST',
            body: payload,
          }
        );

        await fetchEducationFromBackend();
      } else {
        const localItem = {
          ...editingRecord,
          ...payload,
          id: editingId || `edu_${Date.now()}`,
        };
        setRecords((prev) =>
          editingId
            ? prev.map((r) => (getRecordId(r) === editingId ? localItem : r))
            : [localItem, ...prev]
        );
      }

      resetForm();
      setModalVisible(false);
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err?.message || 'Unable to save education record.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = (item) => {
    const targetId = getRecordId(item);
    Alert.alert('Remove Record', 'Delete this education record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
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
              await apiRequest(
                `/students/${studentId}/education/${targetId}`,
                { method: 'DELETE' }
              );
              await fetchEducationFromBackend();
            } else {
              setRecords((prev) =>
                prev.filter((r) => getRecordId(r) !== targetId)
              );
            }
          } catch (err) {
            Alert.alert(
              'Delete Failed',
              err?.message || 'Unable to delete education record.'
            );
          }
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

  const isSchool = educationLevel === 'school';
  const showMarksInputs = !isSchool || schoolClass !== 'below9th';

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
              <Text style={styles.sectionTitle}>2. Education History</Text>
              <Text style={styles.sectionSub}>
                School, Diploma, ITI, UG and PG records.
              </Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {records.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="school-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No education records added yet</Text>
              <Text style={styles.emptySub}>
                Tap + Add to enter your education history details.
              </Text>
            </View>
          ) : (
            records.map((item, idx) => {
              const itemKey = getRecordId(item) || `edu_${idx}`;
              const levelHeading =
                item.educationLevel === 'school' && item.schoolClass
                  ? `${item.educationLevel.toUpperCase()} (${item.schoolClass})`
                  : String(item.educationLevel || '').toUpperCase();

              return (
                <View key={itemKey} style={styles.recordItem}>
                  <View style={styles.recordTopRow}>
                    <View style={styles.badgeRow}>
                      <View style={styles.levelBadge}>
                        <Text style={styles.levelBadgeText}>{levelHeading}</Text>
                      </View>
                      {item.status ? (
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusBadgeText}>
                            {item.status}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.recordActionRow}>
                      <TouchableOpacity
                        style={styles.iconActionBtn}
                        onPress={() => openEditModal(item)}
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color="#2563EB"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.iconActionBtn}
                        onPress={() => handleDeleteRecord(item)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#DC2626"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {item.institutionName ? (
                    <Text style={styles.recordTitle}>
                      {item.institutionName}
                    </Text>
                  ) : null}

                  {item.qualificationName ? (
                    <Text style={styles.recordMeta}>
                      Qualification: {item.qualificationName}
                    </Text>
                  ) : null}

                  {item.courseName ? (
                    <Text style={styles.recordMeta}>
                      Course: {item.courseName}
                    </Text>
                  ) : null}

                  {item.streamOrGroup ? (
                    <Text style={styles.recordMeta}>
                      Stream / Group: {item.streamOrGroup}
                    </Text>
                  ) : null}

                  {item.boardOrUniversity ? (
                    <Text style={styles.recordMeta}>
                      Board / University: {item.boardOrUniversity}
                    </Text>
                  ) : null}

                  {item.startYear || item.completionYear ? (
                    <Text style={styles.recordMeta}>
                      Years: {item.startYear || '—'} –{' '}
                      {item.completionYear || '—'}
                    </Text>
                  ) : null}

                  {item.totalMarksObtained != null &&
                  item.maximumTotalMarks != null ? (
                    <Text style={styles.recordMeta}>
                      Marks: {item.totalMarksObtained} /{' '}
                      {item.maximumTotalMarks}
                    </Text>
                  ) : null}

                  {item.percentage != null ? (
                    <Text style={styles.recordMeta}>
                      Percentage: {item.percentage}%
                    </Text>
                  ) : null}

                  {item.cgpa != null ? (
                    <Text style={styles.recordMeta}>
                      CGPA: {item.cgpa}
                      {item.gradingScale != null
                        ? ` / ${item.gradingScale}`
                        : ''}
                    </Text>
                  ) : null}
{item.hasCurrentArrear ? (
                    <Text style={styles.recordMeta}>
                      Current Arrears: {item.currentArrearCount ?? 0}
                    </Text>
                  ) : null}

                  {Array.isArray(item.subjectMarks) && item.subjectMarks.length > 0 ? (
                    <View style={styles.subjectsTable}>
                      {item.subjectMarks.map((sub, sIdx) => (
                        <View key={`${sub.subjectName}_${sIdx}`} style={styles.subjectRow}>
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
              );
            })
          )}
        </View>
      </ScrollView>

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
                {editingRecord
                  ? 'Edit Education Record'
                  : 'Add Education Record'}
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
              <Text style={styles.inputLabel}>Education Level *</Text>
              <View style={styles.chipRow}>
                {EDUCATION_LEVELS.map((lvl) => (
                  <TouchableOpacity
                    key={lvl}
                    style={[
                      styles.chip,
                      educationLevel === lvl && styles.chipActive,
                    ]}
                    onPress={() => setEducationLevel(lvl)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        educationLevel === lvl && styles.chipTextActive,
                      ]}
                    >
                      {lvl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {isSchool ? (
                <>
                  <Text style={styles.inputLabel}>School Class *</Text>
                  <View style={styles.chipRow}>
                    {SCHOOL_CLASSES.map((cls) => (
                      <TouchableOpacity
                        key={cls}
                        style={[
                          styles.chip,
                          schoolClass === cls && styles.chipActive,
                        ]}
                        onPress={() => setSchoolClass(cls)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            schoolClass === cls && styles.chipTextActive,
                          ]}
                        >
                          {cls}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : null}

              <Text style={styles.inputLabel}>Status *</Text>
              <View style={styles.chipRow}>
                {RECORD_STATUSES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.chip, status === st && styles.chipActive]}
                    onPress={() => setStatus(st)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        status === st && styles.chipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Institution Name</Text>
              <TextInput
                style={styles.input}
                value={institutionName}
                onChangeText={setInstitutionName}
              />

              <Text style={styles.inputLabel}>Board / University</Text>
              <TextInput
                style={styles.input}
                value={boardOrUniversity}
                onChangeText={setBoardOrUniversity}
              />

              <Text style={styles.inputLabel}>Qualification Name</Text>
              <TextInput
                style={styles.input}
                value={qualificationName}
                onChangeText={setQualificationName}
              />

              <Text style={styles.inputLabel}>Course Name</Text>
              <TextInput
                style={styles.input}
                value={courseName}
                onChangeText={setCourseName}
              />

              <Text style={styles.inputLabel}>Stream / Group</Text>
              <TextInput
                style={styles.input}
                value={streamOrGroup}
                onChangeText={setStreamOrGroup}
              />

              <View style={styles.dualRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Start Year</Text>
                  <TextInput
                    style={styles.input}
                    value={startYear}
                    onChangeText={setStartYear}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Completion Year</Text>
                  <TextInput
                    style={styles.input}
                    value={completionYear}
                    onChangeText={setCompletionYear}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              {showMarksInputs ? (
                <>
                  <View style={styles.dualRow}>
                    <View style={styles.halfCol}>
                      <Text style={styles.inputLabel}>Total Marks Obtained</Text>
                      <TextInput
                        style={styles.input}
                        value={totalMarksObtained}
                        onChangeText={setTotalMarksObtained}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.halfCol}>
                      <Text style={styles.inputLabel}>Maximum Total Marks</Text>
                      <TextInput
                        style={styles.input}
                        value={maximumTotalMarks}
                        onChangeText={setMaximumTotalMarks}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <View style={styles.dualRow}>
                    <View style={styles.halfCol}>
                      <Text style={styles.inputLabel}>Percentage</Text>
                      <TextInput
                        style={styles.input}
                        value={percentage}
                        onChangeText={setPercentage}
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

                  <Text style={styles.inputLabel}>Grading Scale</Text>
                  <TextInput
                    style={styles.input}
                    value={gradingScale}
                    onChangeText={setGradingScale}
                    keyboardType="numeric"
                  />

                  <View style={styles.subjectHeaderRow}>
                    <Text style={styles.inputLabel}>Subject Marks</Text>
                    <TouchableOpacity
                      style={styles.addSubBtn}
                      onPress={() =>
                        setSubjectRows((prev) => [
                          ...prev,
                          createEmptySubjectRow(),
                        ])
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
                              updateSubjectRow(
                                row.rowKey,
                                'marksObtained',
                                val
                              )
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
                              updateSubjectRow(
                                row.rowKey,
                                'maximumMarks',
                                val
                              )
                            }
                            keyboardType="numeric"
                          />
                        </View>
                      </View>
                    </View>
                  ))}
                </>
              ) : null}

              <TouchableOpacity
                style={styles.arrearToggleRow}
                onPress={() => {
                  const nextVal = !hasCurrentArrear;
                  setHasCurrentArrear(nextVal);
                  if (!nextVal) setCurrentArrearCount('');
                }}
              >
                <Ionicons
                  name={hasCurrentArrear ? 'checkbox' : 'square-outline'}
                  size={20}
                  color="#2563EB"
                />
                <Text style={styles.arrearLabel}>Has Current Arrear</Text>
              </TouchableOpacity>

              {hasCurrentArrear ? (
                <>
                  <Text style={styles.inputLabel}>Current Arrear Count</Text>
                  <TextInput
                    style={styles.input}
                    value={currentArrearCount}
                    onChangeText={setCurrentArrearCount}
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
                onPress={handleSaveRecord}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving
                    ? 'Saving...'
                    : editingRecord
                    ? 'Update Education Record'
                    : 'Save Education Record'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="EducationHistoryScreen" // keep each screen's own activeKey
        studentName={user?.fullName || 'Student Profile'}
        studentSubtitle={user?.mobileNumber || ''}
        onSelectRoute={(routeKey) => {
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
  recordItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  recordTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  recordActionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconActionBtn: { padding: 2 },
  levelBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  levelBadgeText: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 11.5,
    color: '#1D4ED8',
  },
  statusBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11,
    color: '#334155',
  },
  recordTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#0F172A',
    marginTop: 4,
  },
  recordMeta: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#475569',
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
  modalFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  modalForm: { paddingBottom: 24, gap: 8 },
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

  subjectsTable: {
  borderTopWidth: 1,
  borderTopColor: '#E2E8F0',
  marginTop: 6,
  paddingTop: 6,
  gap: 4,
},
subjectRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
},
subjectName: {
  flex: 1,
  fontFamily: 'Prompt_500Medium',
  fontSize: 12.5,
  color: '#334155',
},
subjectScore: {
  fontFamily: 'Prompt_600SemiBold',
  fontSize: 12.5,
  color: '#0F172A',
},

});