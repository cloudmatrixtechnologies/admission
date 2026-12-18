// src/pages/StudentProfilePage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { request } from '../services/apiClient';
import { logoutSession } from '../services/authService';
import {
  createStudentEducation,
  updateStudentEducation,
  deleteStudentEducation,
} from '../services/educationService';
import './StudentProfilePage.css';
import PersonalProfileSection from '../components/profile/PersonalProfileSection';
import EducationHistorySection from '../components/profile/EducationHistorySection';
import AcademicResultsSection from '../components/profile/AcademicResultsSection';
import DocumentsSection from '../components/profile/DocumentsSection';

const STORAGE_PROFILE_KEY = 'admizan_student_profile';
const APPS_STORAGE_KEY = 'admizan_student_applications';
const DEFAULT_COLLEGE_THUMB =
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=400&q=80';

const cleanOrNull = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
};

const EMPTY_EDU_FORM = {
  id: '',
  level: 'School (12th / HSC)',
  educationLevel: 'school',
  schoolClass: '12th',
  status: 'completed',
  institution: '',
  boardOrUniversity: '',
  streamOrCourse: '',
  yearOfPassing: '',
  totalMarksObtained: '',
  maximumTotalMarks: '',
  hasCurrentArrear: false,
  currentArrearCount: '',
  resultStructure: '',
  subjectMarks: [],
  semesterResults: [],
  yearResults: [],
  professionalPhaseResults: [],
};

const DEFAULT_PROFILE_DATA = {
  backendId: '',
  studentCode: '',
  accountStatus: '',
  createdAt: '',
  personal: {
    avatarUrl: null,
    fullName: null,
    email: null,
    parentRelationship: null,
    dateOfBirth: null,
    gender: null,
    community: null,
    bloodGroup: null,
    motherTongue: null,
    religion: null,
    caste: null,
    mobileNumber: null,
    district: null,
    state: null,
    currentAddress: {
      addressLine1: null,
      addressLine2: null,
      state: null,
      district: null,
      pincode: null,
    },
  },
  academic: {
    currentEducationLevel: '',
    board: '',
    streamOrGroup: '',
    courseName: '',
    courseDuration: '',
    higherEducationPath: '',
    marksDetails: [],
    semesterMarks: [],
  },
  educationHistory: [],
  academicResults: [],
  documents: [
    { id: 'doc_10th', label: '10th Marksheet', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_12th', label: '12th Marksheet', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_aadhaar', label: 'Aadhaar Card', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_community', label: 'Community Certificate', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
  ],
  isSubmitted: false,
  submittedAt: null,
};

export function getSavedApplications() {
  try {
    const raw = localStorage.getItem(APPS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createCollegeApplication(college, courseName = 'General Admission') {
  const existing = getSavedApplications();
  const collegeId = college?.collegeId || college?.id || college?._id || `col_${Date.now()}`;
  const formattedFee = college?.feeRange?.minFee
    ? `₹${Number(college.feeRange.minFee).toLocaleString()}${
        college?.feeRange?.maxFee ? ` - ₹${Number(college.feeRange.maxFee).toLocaleString()}` : ''
      }`
    : college?.annualFee || 'Contact College';

  const newApplication = {
    id: `app_${Date.now()}`,
    collegeId,
    collegeName: college?.collegeName || college?.name || 'College',
    courseName:
      courseName ||
      college?.courseName ||
      college?.preferredCourse ||
      'Undergraduate Program',
    city: college?.city || '',
    state: college?.state || '',
    annualFee: formattedFee,
    imageUrl: college?.thumbnailImage || college?.coverImage || college?.image || '',
    status: 'Under Review',
    statusNote: 'Application is being verified',
    notes: '',
    appliedDate: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  const next = [newApplication, ...existing];
  try {
    localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('admizan-applications-updated'));
  } catch {
    // Ignore storage error
  }
  return newApplication;
}

function normalizeGenderLabel(gender) {
  if (!gender) return null;
  const lower = String(gender).trim().toLowerCase();
  if (lower === 'male') return 'Male';
  if (lower === 'female') return 'Female';
  if (lower === 'other') return 'Other';
  return null;
}

function normalizeRelationshipValue(val) {
  if (!val) return '';
  const lower = String(val).trim().toLowerCase();
  if (lower === 'father' || lower === 'mother' || lower === 'guardian') return lower;
  return '';
}

function mergeSessionIntoProfile(prevProfile, sess) {
  if (!sess || typeof sess !== 'object') return prevProfile;

  const formattedMobile = sess.mobileNumber
    ? String(sess.mobileNumber).startsWith('+') || !sess.mobileCountry
      ? String(sess.mobileNumber)
      : `${sess.mobileCountry} ${sess.mobileNumber}`
    : null;

  const prevAddr = prevProfile.personal?.currentAddress || {};
  const sessAddr = sess.currentAddress || {};

  return {
    ...prevProfile,
    studentCode: sess.studentIdDisplay || sess.studentCode || prevProfile.studentCode || '',
    personal: {
      ...prevProfile.personal,
      avatarUrl: cleanOrNull(sess.avatarUrl) ?? prevProfile.personal.avatarUrl ?? null,
      fullName: cleanOrNull(sess.fullName) ?? prevProfile.personal.fullName ?? null,
      email: cleanOrNull(sess.email) ?? prevProfile.personal.email ?? null,
      parentRelationship:
        cleanOrNull(normalizeRelationshipValue(sess.parentRelationship)) ??
        prevProfile.personal.parentRelationship ??
        null,
      dateOfBirth:
        cleanOrNull(sess.dateOfBirth || sess.dob) ?? prevProfile.personal.dateOfBirth ?? null,
      gender: sess.gender ? normalizeGenderLabel(sess.gender) : prevProfile.personal.gender ?? null,
      community: cleanOrNull(sess.community) ?? prevProfile.personal.community ?? null,
      bloodGroup: cleanOrNull(sess.bloodGroup) ?? prevProfile.personal.bloodGroup ?? null,
      motherTongue: cleanOrNull(sess.motherTongue) ?? prevProfile.personal.motherTongue ?? null,
      religion: cleanOrNull(sess.religion) ?? prevProfile.personal.religion ?? null,
      caste: cleanOrNull(sess.caste) ?? prevProfile.personal.caste ?? null,
      mobileNumber: cleanOrNull(formattedMobile) ?? prevProfile.personal.mobileNumber ?? null,
      district: cleanOrNull(sess.district) ?? prevProfile.personal.district ?? null,
      state: cleanOrNull(sess.state) ?? prevProfile.personal.state ?? null,
      currentAddress: {
        addressLine1: cleanOrNull(sessAddr.addressLine1) ?? prevAddr.addressLine1 ?? null,
        addressLine2: cleanOrNull(sessAddr.addressLine2) ?? prevAddr.addressLine2 ?? null,
        state: cleanOrNull(sessAddr.state ?? sess.state) ?? prevAddr.state ?? null,
        district: cleanOrNull(sessAddr.district ?? sess.district) ?? prevAddr.district ?? null,
        pincode: cleanOrNull(sessAddr.pincode) ?? prevAddr.pincode ?? null,
      },
    },
  };
}

function formatPeriodResultsSummary(results = [], prefix, numKey, nameKey = '') {
  if (!Array.isArray(results) || results.length === 0) return '';
  return results
    .map((item) => {
      const label = nameKey && item?.[nameKey]
        ? `${prefix} ${item?.[numKey]} (${item[nameKey]})`
        : `${prefix} ${item?.[numKey]}`;
      const gpaParts = [];
      if (item?.sgpa !== undefined && item?.sgpa !== null) gpaParts.push(`SGPA ${item.sgpa}`);
      if (item?.cgpa !== undefined && item?.cgpa !== null) gpaParts.push(`CGPA ${item.cgpa}`);
      if (item?.percentage !== undefined && item?.percentage !== null) gpaParts.push(`${item.percentage}%`);
      if (item?.hasArrear || (Number(item?.arrearCount) || 0) > 0) {
        gpaParts.push(`Arrears: ${item.arrearCount || 1}`);
      }
      return `${label}${gpaParts.length ? ` (${gpaParts.join(', ')})` : ''}`;
    })
    .join(' • ');
}

function mapStudentFromBackend(s, fallbackId = '', authUser = null, prevProfile = DEFAULT_PROFILE_DATA) {
  const acad = s.academic || s.academicDetails || {};

  const rawEducation =
    Array.isArray(s.educationHistory) && s.educationHistory.length > 0
      ? s.educationHistory
      : Array.isArray(s.educationRecords) && s.educationRecords.length > 0
      ? s.educationRecords
      : Array.isArray(acad.educationRecords)
      ? acad.educationRecords
      : [];

  const mappedEducation = rawEducation.map((rec, idx) => {
    const levelLabel = rec.educationLevel || rec.level || rec.stage || 'Education Record';
    const classOrCourse =
      rec.schoolClass ||
      rec.courseName ||
      rec.streamOrCourse ||
      rec.streamOrGroup ||
      rec.qualificationName ||
      '';
    const institutionLabel =
      rec.institutionName || rec.institution || rec.schoolName || rec.collegeName || 'Institution';
    const yearValue = rec.completionYear ?? rec.yearOfPassing ?? '';
    const yearLabel = yearValue
      ? String(yearValue)
      : rec.status
      ? String(rec.status)
      : '';

    const periodSummary =
      rec.resultStructure === 'year'
        ? formatPeriodResultsSummary(rec.yearResults, 'Year', 'yearNumber')
        : rec.resultStructure === 'professionalPhase'
        ? formatPeriodResultsSummary(
            rec.professionalPhaseResults,
            'Phase',
            'phaseNumber',
            'phaseName'
          )
        : formatPeriodResultsSummary(rec.semesterResults, 'Sem', 'semesterNumber');

    const totalMarksLabel =
      rec.totalMarksObtained !== undefined &&
      rec.totalMarksObtained !== null &&
      rec.maximumTotalMarks !== undefined &&
      rec.maximumTotalMarks !== null
        ? `Total: ${rec.totalMarksObtained}/${rec.maximumTotalMarks}`
        : '';

    const arrearSummary =
      rec.hasCurrentArrear || (Number(rec.currentArrearCount) || 0) > 0
        ? `Current Arrears: ${rec.currentArrearCount || 1}`
        : '';

    return {
      id: rec.id || rec._id || `edu_be_${idx}`,
      level: levelLabel,
      educationLevel: rec.educationLevel || levelLabel,
      schoolClass: rec.schoolClass || '',
      status: rec.status || '',
      institution: institutionLabel,
      boardOrUniversity: rec.boardOrUniversity || rec.board || rec.university || '',
      streamOrCourse: classOrCourse,
      yearOfPassing: yearLabel,
      totalMarksObtained: rec.totalMarksObtained ?? '',
      maximumTotalMarks: rec.maximumTotalMarks ?? '',
      hasCurrentArrear: Boolean(rec.hasCurrentArrear),
      currentArrearCount: rec.currentArrearCount ?? '',
      resultStructure: rec.resultStructure || '',
      subjectMarks: Array.isArray(rec.subjectMarks) ? rec.subjectMarks : [],
      semesterResults: Array.isArray(rec.semesterResults) ? rec.semesterResults : [],
      yearResults: Array.isArray(rec.yearResults) ? rec.yearResults : [],
      professionalPhaseResults: Array.isArray(rec.professionalPhaseResults)
        ? rec.professionalPhaseResults
        : [],
      detailSummary: [totalMarksLabel, arrearSummary, periodSummary].filter(Boolean).join(' • '),
    };
  });

  if (mappedEducation.length === 0 && (acad.currentEducationLevel || acad.board || acad.courseName)) {
    mappedEducation.push({
      id: 'edu_acad_1',
      level: acad.currentEducationLevel || acad.highestQualification || 'Current Education',
      educationLevel: acad.currentEducationLevel || '',
      schoolClass: '',
      status: '',
      institution: acad.board || 'Institution',
      boardOrUniversity: acad.board || '',
      streamOrCourse: acad.courseName || acad.streamOrGroup || '',
      yearOfPassing: acad.yearOfPassing ? String(acad.yearOfPassing) : '',
      totalMarksObtained: '',
      maximumTotalMarks: '',
      hasCurrentArrear: false,
      currentArrearCount: '',
      resultStructure: '',
      subjectMarks: [],
      semesterResults: [],
      yearResults: [],
      professionalPhaseResults: [],
      detailSummary: acad.courseDuration ? `Duration: ${acad.courseDuration}` : '',
    });
  }

  const mappedResults = [];
  if (Array.isArray(acad.marksDetails) && acad.marksDetails.length > 0) {
    const totalObtained = acad.marksDetails.reduce(
      (acc, m) => acc + (Number(m.marksObtained ?? m.marks) || 0),
      0
    );
    const totalMax = acad.marksDetails.reduce(
      (acc, m) => acc + (Number(m.maximumMarks ?? m.maxMarks) || 0),
      0
    );
    const overallPct =
      totalMax > 0 ? `${((totalObtained / totalMax) * 100).toFixed(1)}%` : null;

    acad.marksDetails.forEach((m, idx) => {
      const obtained = m.marksObtained ?? m.marks;
      const maxMarks = m.maximumMarks ?? m.maxMarks;
      const pct =
        m.percentage !== undefined && m.percentage !== null
          ? `${m.percentage}%`
          : m.cgpa !== undefined && m.cgpa !== null
          ? `${m.cgpa} CGPA`
          : overallPct || 'Recorded';
      const avgPct =
        m.percentage !== undefined && m.percentage !== null
          ? Number(m.percentage)
          : m.cgpa !== undefined && m.cgpa !== null
          ? Number(m.cgpa) * 10
          : 0;
      const marksPair =
        obtained !== undefined && maxMarks !== undefined
          ? `${obtained}/${maxMarks}`
          : obtained !== undefined
          ? `${obtained}`
          : '';
      const subjectSummary = Array.isArray(m.subjects)
        ? m.subjects.map((sub) => `${sub.name}: ${sub.marks}/${sub.maxMarks}`).join(', ')
        : totalMax > 0
        ? `Total: ${totalObtained}/${totalMax}${overallPct ? ` (${overallPct})` : ''}`
        : '';

      mappedResults.push({
        id: m.id || m._id || `res_be_${idx}`,
        title: m.subjectName || m.examName || m.title || `Subject ${idx + 1}`,
        linkedEducationId: '',
        marksOrGrade: marksPair || m.grade || '',
        percentageOrCgpa: pct,
        numericScore: Number.isFinite(avgPct) ? avgPct : 0,
        subjectNotes: subjectSummary || m.remarks || '',
      });
    });
  }

  if (Array.isArray(acad.semesterMarks) && acad.semesterMarks.length > 0) {
    const groupedBySem = new Map();
    acad.semesterMarks.forEach((sem, idx) => {
      const key =
        sem.semesterLabel ||
        (sem.semester !== undefined ? `Semester ${sem.semester}` : `Semester ${idx + 1}`);
      if (!groupedBySem.has(key)) {
        groupedBySem.set(key, {
          id: sem.id || sem._id || `sem_be_${idx}`,
          title: key,
          items: [],
          totalObtained: 0,
          totalMax: 0,
        });
      }
      const group = groupedBySem.get(key);
      const obtained = Number(sem.marksObtained ?? 0) || 0;
      const maxMarks = Number(sem.maximumMarks ?? sem.maxMarks ?? 100) || 100;
      group.totalObtained += obtained;
      group.totalMax += maxMarks;
      if (sem.subjectName) {
        group.items.push(`${sem.subjectName}: ${obtained}/${maxMarks}`);
      }
    });

    groupedBySem.forEach((group) => {
      const semPct =
        group.totalMax > 0 ? `${((group.totalObtained / group.totalMax) * 100).toFixed(1)}%` : 'Recorded';
      mappedResults.push({
        id: group.id,
        title: group.title,
        linkedEducationId: '',
        marksOrGrade: group.totalMax > 0 ? `${group.totalObtained}/${group.totalMax}` : '',
        percentageOrCgpa: semPct,
        numericScore: group.totalMax > 0 ? (group.totalObtained / group.totalMax) * 100 : 0,
        subjectNotes: group.items.join(', '),
      });
    });
  }

  const dobFormatted = s.dateOfBirth ? String(s.dateOfBirth).slice(0, 10) : null;
  const resolvedBackendId = s.id || s._id || fallbackId || prevProfile.backendId;

  const existingDocs = Array.isArray(prevProfile?.documents)
    ? prevProfile.documents
    : DEFAULT_PROFILE_DATA.documents;

  const DOC_OBJECT_KEY_MAP = {
    doc_10th: { urlKey: 'tenthMarksheetUrl', statusKey: 'tenthMarksheetStatus' },
    doc_12th: { urlKey: 'twelfthMarksheetUrl', statusKey: 'twelfthMarksheetStatus' },
    doc_aadhaar: { urlKey: 'aadhaarCardUrl', statusKey: 'aadhaarCardStatus' },
    doc_community: { urlKey: 'communityCertificateUrl', statusKey: 'communityCertificateStatus' },
  };

  const mergedDocs = existingDocs.map((doc) => {
    if (Array.isArray(s.documents)) {
      const match = s.documents.find(
        (bd) =>
          bd.documentType === doc.id ||
          bd.id === doc.id ||
          String(bd.label || '').toLowerCase() === doc.label.toLowerCase()
      );
     if (match) {
  return {
    ...doc,
    status: 'Uploaded',

    backendDocumentId: match.id || match._id || '',

    fileName:
      match.originalFileName ||
      match.fileName ||
      match.originalName ||
      doc.fileName ||
      'Uploaded File',

    linkedEducationId:
      match.educationRecordId ||
      doc.linkedEducationId ||
      '',
  };
}
    } else if (s.documents && typeof s.documents === 'object') {
      const mapping = DOC_OBJECT_KEY_MAP[doc.id];
      if (mapping) {
        const docStatus = s.documents[mapping.statusKey];
        const docUrl = s.documents[mapping.urlKey];
        if (docStatus === 'UPLOADED' || docStatus === 'VERIFIED' || docUrl) {
          return {
            ...doc,
            status: 'Uploaded',
            fileName: doc.fileName || (docUrl ? docUrl.split('/').pop() : 'Uploaded File'),
          };
        }
      }
    }
    return doc;
  });

  const prevAddr = prevProfile.personal?.currentAddress || {};
  const backendAddr = s.currentAddress || {};

  return {
    ...DEFAULT_PROFILE_DATA,
    ...prevProfile,
    backendId: resolvedBackendId,
    studentCode: s.studentCode || s.studentIdDisplay || s.studentId || prevProfile.studentCode || '',
    accountStatus: s.accountStatus || s.status || prevProfile.accountStatus || '',
    createdAt: s.createdAt || prevProfile.createdAt || '',
    personal: {
      ...DEFAULT_PROFILE_DATA.personal,
      ...prevProfile.personal,
      avatarUrl: cleanOrNull(s.avatarUrl || s.profileImage) ?? prevProfile.personal.avatarUrl ?? null,
      fullName: cleanOrNull(s.fullName || authUser?.fullName) ?? prevProfile.personal.fullName ?? null,
      dateOfBirth: cleanOrNull(dobFormatted) ?? prevProfile.personal.dateOfBirth ?? null,
      gender: s.gender ? normalizeGenderLabel(s.gender) : prevProfile.personal.gender ?? null,
      mobileNumber:
        cleanOrNull(
          s.mobileNumber ||
            s.studentMobileNumber ||
            s.studentMobile ||
            authUser?.mobileNumber
        ) ?? prevProfile.personal.mobileNumber ?? null,
      email: cleanOrNull(s.email || authUser?.email) ?? prevProfile.personal.email ?? null,
      community: cleanOrNull(s.community || s.casteCommunity) ?? prevProfile.personal.community ?? null,
      bloodGroup: cleanOrNull(s.bloodGroup) ?? prevProfile.personal.bloodGroup ?? null,
      motherTongue: cleanOrNull(s.motherTongue) ?? prevProfile.personal.motherTongue ?? null,
      religion: cleanOrNull(s.religion) ?? prevProfile.personal.religion ?? null,
      caste: cleanOrNull(s.caste) ?? prevProfile.personal.caste ?? null,
      parentRelationship:
        cleanOrNull(normalizeRelationshipValue(s.parentRelationship)) ??
        prevProfile.personal.parentRelationship ??
        null,
      district: cleanOrNull(s.district) ?? prevProfile.personal.district ?? null,
      state: cleanOrNull(s.state) ?? prevProfile.personal.state ?? null,
      currentAddress: {
        addressLine1:
          cleanOrNull(backendAddr.addressLine1) ?? prevAddr.addressLine1 ?? null,
        addressLine2:
          cleanOrNull(backendAddr.addressLine2) ?? prevAddr.addressLine2 ?? null,
        state:
          cleanOrNull(backendAddr.state ?? s.state) ?? prevAddr.state ?? null,
        district:
          cleanOrNull(backendAddr.district ?? s.district) ?? prevAddr.district ?? null,
        pincode: cleanOrNull(backendAddr.pincode) ?? prevAddr.pincode ?? null,
      },
    },
    academic: {
      ...DEFAULT_PROFILE_DATA.academic,
      ...acad,
    },
    educationHistory:
      mappedEducation.length > 0 ? mappedEducation : prevProfile.educationHistory || [],
    academicResults:
      mappedResults.length > 0 ? mappedResults : prevProfile.academicResults || [],
    documents: mergedDocs,
  };
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function StudentProfilePage({ wishlistCount = 0 }) {
  const navigate = useNavigate();
  const auth = useAuth();
  const authUser = auth?.user;
  const authLoading = Boolean(auth?.loading);
  const isAuthenticated = Boolean(auth?.isAuthenticated) || Boolean(authUser);
  const contextLogout = auth?.handleLogout;
  const recordMeaningfulActivity = auth?.recordMeaningfulActivity;

  const [activeSidebarTab, setActiveSidebarTab] = useState('profile');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isAvatarViewerOpen, setIsAvatarViewerOpen] = useState(false);

  const [sessionInfo, setSessionInfo] = useState(() => {
    try {
      const raw = localStorage.getItem('admizan_student_session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [applications, setApplications] = useState(() => getSavedApplications());

  const [profile, setProfile] = useState(() => {
    if (!isAuthenticated) {
      return DEFAULT_PROFILE_DATA;
    }

    let baseProfile = DEFAULT_PROFILE_DATA;
    try {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        baseProfile = {
          ...DEFAULT_PROFILE_DATA,
          ...parsed,
          personal: {
            ...DEFAULT_PROFILE_DATA.personal,
            ...(parsed.personal || {}),
            currentAddress: {
              ...DEFAULT_PROFILE_DATA.personal.currentAddress,
              ...(parsed.personal?.currentAddress || {}),
            },
          },
          academic: { ...DEFAULT_PROFILE_DATA.academic, ...(parsed.academic || {}) },
          educationHistory: Array.isArray(parsed.educationHistory) ? parsed.educationHistory : [],
          academicResults: Array.isArray(parsed.academicResults) ? parsed.academicResults : [],
          documents:
            Array.isArray(parsed.documents) && parsed.documents.length > 0
              ? parsed.documents
              : DEFAULT_PROFILE_DATA.documents,
        };
      }
    } catch {
      // Ignore parse error
    }

    try {
      const rawSession = localStorage.getItem('admizan_student_session');
      if (rawSession) {
        baseProfile = mergeSessionIntoProfile(baseProfile, JSON.parse(rawSession));
      }
    } catch {
      // Ignore parse error
    }

    return baseProfile;
  });

  const [activeEditSection, setActiveEditSection] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const [viewingApp, setViewingApp] = useState(null);
  const [appEditForm, setAppEditForm] = useState({
    collegeName: '',
    courseName: '',
    status: 'Under Review',
    statusNote: '',
    notes: '',
  });

  const [draftPersonal, setDraftPersonal] = useState(profile.personal);
  const [isChangingMobile, setIsChangingMobile] = useState(false);
  const [newMobileInput, setNewMobileInput] = useState('');
  const [mobileOtpInput, setMobileOtpInput] = useState('');
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileChangeToken, setMobileChangeToken] = useState('');
  const [mobileOtpLoading, setMobileOtpLoading] = useState(false);
  const [mobileOtpError, setMobileOtpError] = useState('');
  const [mobileOtpInfo, setMobileOtpInfo] = useState('');
  const [eduForm, setEduForm] = useState(EMPTY_EDU_FORM);
  const [resultForm, setResultForm] = useState({
    id: '',
    title: '',
    linkedEducationId: '',
    marksOrGrade: '',
    percentageOrCgpa: '',
    subjectNotes: '',
  });
  const [newDocLabel, setNewDocLabel] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    window.clearTimeout(window.__spToastTimer);
    window.__spToastTimer = window.setTimeout(() => {
      setToastMessage('');
    }, 3000);
  }, []);

  const persistLocalProfile = useCallback(
    (nextProfile, toastText = '') => {
      setProfile(nextProfile);
      try {
        localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(nextProfile));
        const raw = localStorage.getItem('admizan_student_session');
        if (raw) {
          const parsed = JSON.parse(raw);
          const updatedSession = {
            ...parsed,
            fullName: nextProfile.personal.fullName || parsed.fullName,
            mobileNumber: nextProfile.personal.mobileNumber || parsed.mobileNumber,
            email: nextProfile.personal.email || parsed.email,
            avatarUrl: nextProfile.personal.avatarUrl ?? parsed.avatarUrl,
          };
          localStorage.setItem('admizan_student_session', JSON.stringify(updatedSession));
          setSessionInfo(updatedSession);
          window.dispatchEvent(new Event('admizan-session-updated'));
        }
      } catch {
        // Ignore storage errors
      }
      if (toastText) showToast(toastText);
    },
    [showToast]
  );
  useEffect(() => {
  if (authLoading) return;

  if (!isAuthenticated) {
    try {
      localStorage.removeItem(STORAGE_PROFILE_KEY);
      localStorage.removeItem('admizan_student_session');
    } catch {
      // Ignore storage error
    }

    setSessionInfo(null);
    setProfile(DEFAULT_PROFILE_DATA);
    setDraftPersonal(DEFAULT_PROFILE_DATA.personal);
    return;
  }

  let cancelled = false;

  async function loadStudentFromBackend() {
    try {
      const listRes = await request('/students');

      const studentsList =
        listRes?.data?.students ||
        listRes?.students ||
        listRes?.data ||
        (Array.isArray(listRes) ? listRes : []);

      const firstStudent = Array.isArray(studentsList)
        ? studentsList[0]
        : null;

      if (!firstStudent || cancelled) return;

      const targetId = firstStudent.id || firstStudent._id;
      let fullStudent = firstStudent;

      if (targetId) {
        try {
          const detailRes = await request(`/students/${targetId}`);

          fullStudent =
            detailRes?.data?.student ||
            detailRes?.student ||
            detailRes?.data ||
            firstStudent;
        } catch (err) {
          console.error('Failed to fetch student details:', err);
        }

        // Fetch documents from backend
        try {
          const documentsRes = await request(
            `/students/${targetId}/documents`
          );

          const backendDocuments =
            documentsRes?.documents ||
            documentsRes?.data?.documents ||
            [];

          fullStudent = {
            ...fullStudent,
            documents: Array.isArray(backendDocuments)
              ? backendDocuments
              : [],
          };
        } catch (err) {
          console.error('Failed to fetch student documents:', err);

          fullStudent = {
            ...fullStudent,
            documents: [],
          };
        }
      }

      if (!cancelled) {
        setProfile((prev) => {
          const merged = mapStudentFromBackend(
            fullStudent,
            targetId,
            authUser,
            prev
          );

          try {
            localStorage.setItem(
              STORAGE_PROFILE_KEY,
              JSON.stringify(merged)
            );
          } catch {
            // Ignore storage error
          }

          return merged;
        });
      }
    } catch (err) {
      console.error('Failed to fetch /api/students:', err);
    }
  }

  loadStudentFromBackend();

  return () => {
    cancelled = true;
  };
}, [authLoading, isAuthenticated, authUser]);

  const resetAllStudentViewState = useCallback(() => {
    setSessionInfo(null);
    setApplications([]);
    setProfile(DEFAULT_PROFILE_DATA);
    setDraftPersonal(DEFAULT_PROFILE_DATA.personal);
    setActiveSidebarTab('profile');
    setActiveEditSection(null);
    setIsPreviewOpen(false);
    setViewingApp(null);
    setShowDeleteConfirm(false);
    setIsAvatarViewerOpen(false);
  }, []);

  useEffect(() => {
    const syncSession = () => {
      try {
        const raw = localStorage.getItem('admizan_student_session');
        if (!raw) {
          resetAllStudentViewState();
          return;
        }
        const parsed = JSON.parse(raw);
        setSessionInfo(parsed);
        setProfile((prev) => {
          const nextProfile = mergeSessionIntoProfile(prev, parsed);
          try {
            localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(nextProfile));
          } catch {
            // Ignore storage error
          }
          return nextProfile;
        });
      } catch {
        resetAllStudentViewState();
      }
    };
    window.addEventListener('storage', syncSession);
    window.addEventListener('admizan-session-updated', syncSession);
    return () => {
      window.removeEventListener('storage', syncSession);
      window.removeEventListener('admizan-session-updated', syncSession);
    };
  }, [resetAllStudentViewState]);

  useEffect(() => {
    const syncApps = () => {
      setApplications(getSavedApplications());
    };
    syncApps();
    window.addEventListener('storage', syncApps);
    window.addEventListener('admizan-applications-updated', syncApps);
    return () => {
      window.removeEventListener('storage', syncApps);
      window.removeEventListener('admizan-applications-updated', syncApps);
    };
  }, []);

  const performLogoutAndRefresh = useCallback(async () => {
    try {
      [
        STORAGE_PROFILE_KEY,
        APPS_STORAGE_KEY,
        'admizan_student_session',
        'auth_token',
        'token',
        'user_role',
        'studentIdDisplay',
        'admizan_user',
        'admizan_last_activity_at',
      ].forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem('pendingWishlistCollege');
      window.dispatchEvent(new Event('admizan-session-updated'));
      window.dispatchEvent(new Event('admizan-applications-updated'));
    } catch {
      // Ignore storage error
    }

    resetAllStudentViewState();

    if (typeof contextLogout === 'function') {
      try {
        await contextLogout();
      } catch {
        // Ignore logout error
      }
    } else {
      try {
        await logoutSession();
      } catch {
        // Ignore network/backend logout error
      }
    }

    navigate('/', { replace: true });
  }, [contextLogout, navigate, resetAllStudentViewState]);

  const handleConfirmDeleteAccount = async () => {
    await performLogoutAndRefresh();
  };

  const handleOpenViewApplication = (app) => {
    setViewingApp(app);
    setAppEditForm({
      collegeName: app.collegeName || '',
      courseName: app.courseName || '',
      status: app.status || 'Under Review',
      statusNote: app.statusNote || 'Application is being verified',
      notes: app.notes || '',
    });
  };

  const handleSaveApplicationDetails = (e) => {
    e.preventDefault();
    if (!viewingApp) return;

    const updatedList = applications.map((item) =>
      item.id === viewingApp.id
        ? {
            ...item,
            collegeName: appEditForm.collegeName.trim() || item.collegeName,
            courseName: appEditForm.courseName.trim() || item.courseName,
            status: appEditForm.status,
            statusNote: appEditForm.statusNote.trim() || item.statusNote,
            notes: appEditForm.notes,
          }
        : item
    );

    setApplications(updatedList);
    try {
      localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(updatedList));
      window.dispatchEvent(new Event('admizan-applications-updated'));
    } catch {
      // Ignore storage error
    }
    setViewingApp(null);
    showToast('Application details updated.');
  };

  const isPersonalComplete = useMemo(() => {
    const p = profile.personal || {};
    return Boolean(
      p.fullName?.trim() &&
        p.dateOfBirth?.trim() &&
        p.gender?.trim() &&
        p.mobileNumber?.trim() &&
        p.email?.trim()
    );
  }, [profile.personal]);

  const isEducationComplete = useMemo(() => {
    return Array.isArray(profile.educationHistory) && profile.educationHistory.length > 0;
  }, [profile.educationHistory]);

  const isResultsComplete = useMemo(() => {
    return Array.isArray(profile.academicResults) && profile.academicResults.length > 0;
  }, [profile.academicResults]);

  const uploadedDocsCount = useMemo(() => {
    return (profile.documents || []).filter((d) => d.status === 'Uploaded').length;
  }, [profile.documents]);

  const isDocumentsComplete = uploadedDocsCount > 0;

  const completionPercent = useMemo(() => {
    let score = 0;
    if (isPersonalComplete) score += 25;
    if (isEducationComplete) score += 25;
    if (isResultsComplete) score += 25;
    if (isDocumentsComplete) score += 25;
    return score;
  }, [isPersonalComplete, isEducationComplete, isResultsComplete, isDocumentsComplete]);

  const resetMobileChangeFlow = useCallback(() => {
    setIsChangingMobile(false);
    setNewMobileInput('');
    setMobileOtpInput('');
    setMobileOtpSent(false);
    setMobileChangeToken('');
    setMobileOtpLoading(false);
    setMobileOtpError('');
    setMobileOtpInfo('');
  }, []);

  const handleOpenEdit = (sectionKey = 'personal') => {
    recordMeaningfulActivity?.();
    if (sectionKey === 'personal') {
      resetMobileChangeFlow();
      setDraftPersonal({
        ...DEFAULT_PROFILE_DATA.personal,
        ...profile.personal,
        currentAddress: {
          ...DEFAULT_PROFILE_DATA.personal.currentAddress,
          ...(profile.personal?.currentAddress || {}),
        },
      });
    }
    setActiveEditSection(sectionKey);
  };

  const handleRequestMobileChangeOtp = async () => {
    setMobileOtpError('');
    setMobileOtpInfo('');
    const digitsOnly = String(newMobileInput || '').replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      setMobileOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setMobileOtpLoading(true);
    try {
      await request('/auth/mobile-change/request', {
        method: 'POST',
        body: { newMobileNumber: digitsOnly, mobileNumber: digitsOnly },
      });
      setMobileOtpSent(true);
      setMobileOtpInfo('6-digit OTP sent to your new mobile number.');
    } catch (err) {
      setMobileOtpError(err?.message || 'Failed to send OTP.');
    } finally {
      setMobileOtpLoading(false);
    }
  };

  const handleVerifyAndConfirmMobileChange = async () => {
    setMobileOtpError('');
    setMobileOtpInfo('');
    const digitsOnly = String(newMobileInput || '').replace(/\D/g, '');
    const otpDigits = String(mobileOtpInput || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(otpDigits)) {
      setMobileOtpError('Please enter the 6-digit OTP.');
      return;
    }

    setMobileOtpLoading(true);
    try {
      const verifyRes = await request('/auth/mobile-change/verify', {
        method: 'POST',
        body: {
          newMobileNumber: digitsOnly,
          mobileNumber: digitsOnly,
          otp: otpDigits,
        },
      });
      const token =
        verifyRes?.verificationToken ||
        verifyRes?.data?.verificationToken ||
        mobileChangeToken ||
        '';

      await request('/auth/mobile-change/confirm', {
        method: 'POST',
        body: {
          newMobileNumber: digitsOnly,
          mobileNumber: digitsOnly,
          ...(token ? { verificationToken: token } : {}),
        },
      });

      const updatedPersonal = {
        ...draftPersonal,
        mobileNumber: digitsOnly,
      };
      setDraftPersonal(updatedPersonal);
      persistLocalProfile(
        { ...profile, personal: updatedPersonal },
        'Mobile number verified and updated.'
      );
      resetMobileChangeFlow();
    } catch (err) {
      setMobileOtpError(err?.message || 'OTP verification failed.');
    } finally {
      setMobileOtpLoading(false);
    }
  };

  const handleContinueSetup = () => {
    if (!isPersonalComplete) return handleOpenEdit('personal');
    if (!isEducationComplete) return handleOpenEdit('education');
    if (!isResultsComplete) return handleOpenEdit('results');
    if (!isDocumentsComplete) return handleOpenEdit('documents');
    handleOpenEdit('personal');
  };

  // 1. Personal Profile Handler -> PATCH /api/students/:studentId
  const handleSavePersonal = async (e) => {
    e.preventDefault();
    const nextProfile = { ...profile, personal: draftPersonal, isSubmitted: false };

    if (profile.backendId) {
      try {
        const normalizedRel = normalizeRelationshipValue(draftPersonal.parentRelationship);
        const body = {
          fullName: draftPersonal.fullName?.trim(),
          email: draftPersonal.email?.trim(),
          dateOfBirth: draftPersonal.dateOfBirth || undefined,
          gender: String(draftPersonal.gender || 'male').toLowerCase(),
          community: draftPersonal.community || undefined,
          religion: draftPersonal.religion?.trim() || undefined,
          caste: draftPersonal.caste?.trim() || undefined,
          motherTongue: draftPersonal.motherTongue?.trim() || undefined,
          bloodGroup: draftPersonal.bloodGroup || undefined,
          ...(normalizedRel ? { parentRelationship: normalizedRel } : {}),
        };

        await request(`/students/${profile.backendId}`, {
          method: 'PATCH',
          body,
        });
      } catch (err) {
        showToast(err?.message || 'Failed to update personal profile on server.');
        return;
      }
    }

    persistLocalProfile(nextProfile, 'Personal profile updated.');
    setActiveEditSection(null);
  };

  // 2. Education History Handlers
  const handleAddOrUpdateEducation = async (e) => {
    e.preventDefault();
    if (!eduForm.institution.trim() || !eduForm.yearOfPassing.trim()) return;

    const isExisting = Boolean(eduForm.id);
    let savedId = eduForm.id || `edu_${Date.now()}`;

    if (profile.backendId) {
      try {
        if (isExisting && !String(eduForm.id).startsWith('edu_')) {
          const res = await updateStudentEducation(
            profile.backendId,
            eduForm.id,
            eduForm
          );
          savedId =
            res?.education?.id ||
            res?.education?._id ||
            res?.data?.id ||
            res?.data?._id ||
            eduForm.id;
        } else {
          const res = await createStudentEducation(profile.backendId, eduForm);
          savedId =
            res?.education?.id ||
            res?.education?._id ||
            res?.data?.id ||
            res?.data?._id ||
            savedId;
        }
      } catch (err) {
        showToast(err?.message || 'Failed to save education record on server.');
        return;
      }
    }

    const totalMarksLabel =
      eduForm.totalMarksObtained !== '' && eduForm.maximumTotalMarks !== ''
        ? `Total: ${eduForm.totalMarksObtained}/${eduForm.maximumTotalMarks}`
        : '';
    const arrearLabel =
      eduForm.hasCurrentArrear || Number(eduForm.currentArrearCount) > 0
        ? `Current Arrears: ${eduForm.currentArrearCount || 1}`
        : '';

    const entry = {
      ...eduForm,
      id: savedId,
      detailSummary: [totalMarksLabel, arrearLabel, eduForm.detailSummary]
        .filter(Boolean)
        .join(' • '),
    };

    const existsInList = profile.educationHistory.some(
      (item) => item.id === entry.id || (isExisting && item.id === eduForm.id)
    );
    const nextList = existsInList
      ? profile.educationHistory.map((item) =>
          item.id === entry.id || (isExisting && item.id === eduForm.id) ? entry : item
        )
      : [...profile.educationHistory, entry];

    persistLocalProfile(
      { ...profile, educationHistory: nextList, isSubmitted: false },
      isExisting ? 'Education record updated.' : 'Education record added.'
    );

    setEduForm(EMPTY_EDU_FORM);
  };

  const handleDeleteEducation = async (eduId) => {
    if (profile.backendId && !String(eduId).startsWith('edu_')) {
      try {
        await deleteStudentEducation(profile.backendId, eduId);
      } catch (err) {
        showToast(err?.message || 'Failed to delete education record on server.');
        return;
      }
    }

    const nextList = profile.educationHistory.filter((item) => item.id !== eduId);
    const nextDocs = profile.documents.map((doc) =>
      doc.linkedEducationId === eduId ? { ...doc, linkedEducationId: '' } : doc
    );
    const nextResults = profile.academicResults.map((res) =>
      res.linkedEducationId === eduId ? { ...res, linkedEducationId: '' } : res
    );

    persistLocalProfile(
      {
        ...profile,
        educationHistory: nextList,
        documents: nextDocs,
        academicResults: nextResults,
        isSubmitted: false,
      },
      'Education record removed.'
    );
  };

  // 3. Academic Results Handlers
  const handleAddOrUpdateResult = (e) => {
    e.preventDefault();
    if (!resultForm.title.trim() || !resultForm.percentageOrCgpa.trim()) return;

    const entry = {
      ...resultForm,
      id: resultForm.id || `res_${Date.now()}`,
    };

    const exists = profile.academicResults.some((item) => item.id === entry.id);
    const nextList = exists
      ? profile.academicResults.map((item) => (item.id === entry.id ? entry : item))
      : [...profile.academicResults, entry];

    persistLocalProfile(
      { ...profile, academicResults: nextList, isSubmitted: false },
      exists ? 'Academic result updated.' : 'Academic result added.'
    );

    setResultForm({
      id: '',
      title: '',
      linkedEducationId: '',
      marksOrGrade: '',
      percentageOrCgpa: '',
      subjectNotes: '',
    });
  };

  const handleDeleteResult = (resId) => {
    const nextList = profile.academicResults.filter((item) => item.id !== resId);
    persistLocalProfile(
      { ...profile, academicResults: nextList, isSubmitted: false },
      'Academic result removed.'
    );
  };

  // 4. Documents Handlers
const handleDocumentFileChange = async (docId, e) => {
  const file = e.target.files?.[0];

  if (!file) return;

  // Backend student ID check
  if (!profile.backendId) {
    showToast('Student ID not found. Please login again.');
    e.target.value = '';
    return;
  }

  try {
    const formData = new FormData();

    formData.append('document', file);
    formData.append('documentType', docId);

    const targetDoc = profile.documents.find(
      (doc) => doc.id === docId
    );

    if (
      targetDoc?.linkedEducationId &&
      /^[a-f\d]{24}$/i.test(String(targetDoc.linkedEducationId))
    ) {
      formData.append(
        'educationRecordId',
        String(targetDoc.linkedEducationId)
      );
    }

    // Upload document to backend
    const uploadRes = await request(
      `/students/${profile.backendId}/documents`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const uploadedDocument =
      uploadRes?.document ||
      uploadRes?.data?.document ||
      null;

    // Update document details
    const nextDocs = profile.documents.map((doc) => {
      if (doc.id !== docId) return doc;
return {
  ...doc,
  status: 'Uploaded',
  fileName:
    uploadedDocument?.originalFileName ||
    file.name,
  backendDocumentId:
    uploadedDocument?.id ||
    uploadedDocument?._id ||
    '',
};
      
    });

    // Save updated profile
    persistLocalProfile(
      {
        ...profile,
        documents: nextDocs,
        isSubmitted: false,
      },
      uploadRes?.message || 'Document uploaded successfully.'
    );

  } catch (err) {
    console.error('Document upload error:', err);

    showToast(
      err?.message || 'Document upload failed.'
    );
  } finally {
    e.target.value = '';
  }
};

  const handleDocumentLinkChange = (docId, linkedEducationId) => {
    const nextDocs = profile.documents.map((doc) =>
      doc.id === docId ? { ...doc, linkedEducationId } : doc
    );
    persistLocalProfile({ ...profile, documents: nextDocs, isSubmitted: false });
  };

  const handleAddCustomDocument = (e) => {
    e.preventDefault();
    if (!newDocLabel.trim()) return;
    const newDoc = {
      id: `doc_${Date.now()}`,
      label: newDocLabel.trim(),
      status: 'Not Uploaded',
      fileName: '',
      linkedEducationId: '',
    };
    persistLocalProfile(
      { ...profile, documents: [...profile.documents, newDoc], isSubmitted: false },
      'Document slot added.'
    );
    setNewDocLabel('');
  };

 const handleRemoveDocument = async (docId) => {
  if (!profile.backendId) {
    showToast('Student ID not found. Please login again.');
    return;
  }

  const targetDoc = profile.documents.find(
    (doc) => doc.id === docId
  );

  if (!targetDoc) {
    showToast('Document not found.');
    return;
  }

  if (!targetDoc.backendDocumentId) {
    showToast('Backend document ID not found.');
    return;
  }

  try {
    // Delete document from backend, MongoDB and AWS S3
    const deleteRes = await request(
      `/students/${profile.backendId}/documents/${targetDoc.backendDocumentId}`,
      {
        method: 'DELETE',
      }
    );

    if (deleteRes?.success !== true) {
      throw new Error(
        deleteRes?.message || 'Document deletion failed.'
      );
    }

    // Update frontend after successful backend deletion
    const nextDocs = profile.documents.map((doc) =>
      doc.id === docId
        ? {
            ...doc,
            status: 'Not Uploaded',
            fileName: '',
            backendDocumentId: '',
          }
        : doc
    );

    persistLocalProfile(
      {
        ...profile,
        documents: nextDocs,
        isSubmitted: false,
      },
      'Document removed successfully.'
    );

  } catch (err) {
    console.error('Document remove error:', err);

    showToast(
      err?.message || 'Document removal failed.'
    );
  }
};
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WEBP).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        persistLocalProfile(
          {
            ...profile,
            personal: { ...profile.personal, avatarUrl: reader.result },
          },
          'Profile photo uploaded.'
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getEducationLabelById = (id) => {
    if (!id) return '';
    const found = profile.educationHistory.find((e) => e.id === id);
    return found ? `${found.level} (${found.institution})` : '';
  };

  const displayName =
    profile.personal.fullName?.trim() ||
    sessionInfo?.fullName?.trim() ||
    authUser?.fullName?.trim() ||
    'Student';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const isSchoolSelection =
    ['school', 'School (10th / SSLC)', 'School (12th / HSC)', 'School (10th)', 'School (12th)'].includes(
      eduForm.level
    ) || eduForm.educationLevel === 'school';

  return (
    <div className="sp-page-shell">
      {toastMessage && <div className="sp-toast-banner">{toastMessage}</div>}

      <div className="sp-main-container">
        {/* LEFT SIDEBAR */}
        <aside className="sp-left-sidebar">
          <div className="sp-identity-card">
            <div className="sp-avatar-wrap">
              {profile.personal.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setIsAvatarViewerOpen(true)}
                  title="View full-size profile photo"
                  style={{
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    display: 'block',
                  }}
                >
                  <img
                    src={profile.personal.avatarUrl}
                    alt={displayName}
                    className="sp-avatar-img"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAvatarViewerOpen(true)}
                  title="View full-size profile photo"
                  className="sp-avatar-placeholder"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  {initials || 'ST'}
                </button>
              )}
              <label className="sp-avatar-camera-btn" title="Upload Profile Photo">
                📷
                <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
              </label>
            </div>

            <h2 className="sp-sidebar-name">{displayName}</h2>
          </div>

          <nav className="sp-side-nav" aria-label="Profile Navigation">
            <button
              type="button"
              className={`sp-side-nav-btn ${activeSidebarTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveSidebarTab('profile')}
            >
              <span className="sp-nav-icon">👤</span>
              <span>My Profile</span>
            </button>

            <button
              type="button"
              className={`sp-side-nav-btn ${activeSidebarTab === 'applications' ? 'active' : ''}`}
              onClick={() => setActiveSidebarTab('applications')}
            >
              <span className="sp-nav-icon">📄</span>
              <span>My Applications</span>
              <span className="sp-nav-count">{applications.length}</span>
            </button>

            <Link to="/wishlist" className="sp-side-nav-btn sp-side-nav-link">
              <span className="sp-nav-icon">♡</span>
              <span>Wishlist</span>
              {wishlistCount > 0 && <span className="sp-nav-count">{wishlistCount}</span>}
            </Link>
          </nav>

          <div className="sp-help-card">
            <div className="sp-help-icon">🎧</div>
            <h3 className="sp-help-title">Need Help?</h3>
            <p className="sp-help-desc">Get support for your admission journey.</p>
            <Link to="/contact" className="sp-help-btn">
              Contact Support
            </Link>
          </div>

          <button
            type="button"
            className="sp-delete-account-btn"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <span>🗑️</span>
            <span>Delete Account</span>
          </button>
        </aside>

        {/* RIGHT MAIN CONTENT */}
        <main className="sp-right-content">
          {activeSidebarTab === 'applications' ? (
            <section className="sp-detail-card sp-applications-panel">
              <div className="sp-section-header-row">
                <div>
                  <h1 className="sp-page-title">My Applications</h1>
                  <p className="sp-page-subtitle">
                    Track and manage all your college applications in one place.
                  </p>
                </div>
              </div>

              <div className="sp-app-toolbar">
                <div className="sp-app-filter-tabs">
                  <span className="sp-app-filter-btn active">
                    All Applications ({applications.length})
                  </span>
                </div>
              </div>

              {applications.length === 0 ? (
                <div className="sp-apps-empty">
                  <div className="sp-apps-empty-icon">📋</div>
                  <h3>No Applications Submitted Yet</h3>
                  <p>
                    Click <strong>Apply Now</strong> on any college card to submit an application
                    and track it here.
                  </p>
                  <Link
                    to="/colleges"
                    className="btn-sp-edit-primary"
                    style={{ textDecoration: 'none' }}
                  >
                    Browse Colleges →
                  </Link>
                </div>
              ) : (
                <div className="sp-apps-list">
                  {applications.map((app, index) => {
                    const status = app.status || 'Under Review';
                    const defaultNote =
                      status === 'Approved'
                        ? 'Admission Confirmed'
                        : status === 'Rejected'
                        ? 'Does not meet the eligibility criteria'
                        : 'Application is being verified';

                    return (
                      <div key={app.id || index} className="sp-app-item-row">
                        <img
                          src={app.imageUrl || DEFAULT_COLLEGE_THUMB}
                          alt={app.collegeName}
                          className="sp-app-thumb"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_COLLEGE_THUMB;
                          }}
                        />

                        <div className="sp-app-item-main">
                          <h3 className="sp-app-college">{app.collegeName}</h3>
                          <div className="sp-app-course-line">🎓 {app.courseName}</div>
                          <div className="sp-app-date-line">
                            📅 Applied on {app.appliedDate || app.appliedAt || 'Recently'}
                          </div>
                        </div>

                        <div className="sp-app-item-status">
                          <div className="sp-app-status-note">
                            {app.statusNote || defaultNote}
                          </div>
                        </div>

                        <div className="sp-app-item-actions">
                          <button
                            type="button"
                            className="sp-app-view-btn"
                            onClick={() => handleOpenViewApplication(app)}
                          >
                            👁️ View Application
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              <section className="sp-completion-card">
                <div className="sp-completion-top">
                  <div className="sp-ring-and-copy">
                    <div
                      className="sp-progress-ring"
                      style={{
                        background: `conic-gradient(#10b981 ${completionPercent * 3.6}deg, #e2e8f0 0deg)`,
                      }}
                    >
                      <div className="sp-progress-ring-inner">{completionPercent}%</div>
                    </div>

                    <div>
                      <h2 className="sp-completion-title">Profile Completion</h2>
                      <p className="sp-completion-desc">
                        Complete your personal profile, education history, academic results, and
                        documents to apply for colleges.
                      </p>
                    </div>
                  </div>

                  {completionPercent < 100 ? (
                    <button
                      type="button"
                      className="btn-sp-continue"
                      onClick={handleContinueSetup}
                    >
                      <span>Continue Setup</span>
                      <span>→</span>
                    </button>
                  ) : (
                    <span className="sp-status-pill pill-green">✓ Profile Complete</span>
                  )}
                </div>

                <div className="sp-steps-4-grid">
                  <button
                    type="button"
                    className={`sp-step-card ${isPersonalComplete ? 'is-complete' : 'is-incomplete'}`}
                    onClick={() => handleOpenEdit('personal')}
                  >
                    <span className={`sp-step-circle ${isPersonalComplete ? 'done' : 'danger'}`}>
                      {isPersonalComplete ? '✓' : '1'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Personal Profile</span>
                      <span className={`sp-step-tag ${isPersonalComplete ? 'tag-green' : 'tag-red'}`}>
                        {isPersonalComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`sp-step-card ${isEducationComplete ? 'is-complete' : 'is-incomplete'}`}
                    onClick={() => handleOpenEdit('education')}
                  >
                    <span className={`sp-step-circle ${isEducationComplete ? 'done' : 'danger'}`}>
                      {isEducationComplete ? '✓' : '2'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Education History</span>
                      <span className={`sp-step-tag ${isEducationComplete ? 'tag-green' : 'tag-red'}`}>
                        {isEducationComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`sp-step-card ${isResultsComplete ? 'is-complete' : 'is-incomplete'}`}
                    onClick={() => handleOpenEdit('results')}
                  >
                    <span className={`sp-step-circle ${isResultsComplete ? 'done' : 'danger'}`}>
                      {isResultsComplete ? '✓' : '3'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Academic Results</span>
                      <span className={`sp-step-tag ${isResultsComplete ? 'tag-green' : 'tag-red'}`}>
                        {isResultsComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`sp-step-card ${isDocumentsComplete ? 'is-complete' : 'is-incomplete'}`}
                    onClick={() => handleOpenEdit('documents')}
                  >
                    <span className={`sp-step-circle ${isDocumentsComplete ? 'done' : 'danger'}`}>
                      {isDocumentsComplete ? '✓' : '4'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Documents</span>
                      <span className={`sp-step-tag ${isDocumentsComplete ? 'tag-green' : 'tag-red'}`}>
                        {isDocumentsComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>
                </div>
              </section>

              <div className="sp-section-header-row">
                <div>
                  <h1 className="sp-page-title">My Profile</h1>
                  <p className="sp-page-subtitle">
                    Manage your personal profile, education history, academic results, and documents.
                  </p>
                </div>
                <div className="sp-header-actions">
                  <button type="button" className="btn-sp-preview" onClick={() => setIsPreviewOpen(true)}>
                    <span>Preview Profile</span>
                  </button>
                  <button type="button" className="btn-sp-edit-primary" onClick={() => handleOpenEdit('personal')}>
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>

              <PersonalProfileSection
                profile={profile}
                isPersonalComplete={isPersonalComplete}
                formatDisplayDate={formatDisplayDate}
                onOpenEdit={handleOpenEdit}
              />

              <EducationHistorySection
                profile={profile}
                isEducationComplete={isEducationComplete}
                onOpenEdit={handleOpenEdit}
              />

              <AcademicResultsSection
                academicResults={profile.academicResults}
                isResultsComplete={isResultsComplete}
                onOpenEdit={handleOpenEdit}
              />

              <DocumentsSection
                documents={profile.documents}
                uploadedDocsCount={uploadedDocsCount}
                isDocumentsComplete={isDocumentsComplete}
                getEducationLabelById={getEducationLabelById}
                onOpenEdit={handleOpenEdit}
              />

              {/* REVIEW & SUBMIT */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={handleReviewAndSubmit}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleReviewAndSubmit()}
                >
                  <div className="sp-card-title-group">
                    <div>
                      <h3 className="sp-card-title">Review & Submit</h3>
                      <p className="sp-card-sub">
                        {profile.isSubmitted
                          ? `Verified and submitted on ${profile.submittedAt}.`
                          : 'Verify all 4 sections before applying.'}
                      </p>
                    </div>
                  </div>
                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${profile.isSubmitted ? 'pill-green' : 'pill-gray'}`}>
                      {profile.isSubmitted ? '✓ Submitted' : '! Not Started'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* VIEW / EDIT APPLICATION MODAL */}
      {viewingApp && (
        <div
          className="sp-modal-overlay"
          onClick={() => setViewingApp(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">Application Details</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setViewingApp(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveApplicationDetails} className="sp-modal-form">
              <div className="sp-app-modal-meta">
                <div>
                  <strong>Location:</strong>{' '}
                  {[viewingApp.city, viewingApp.state].filter(Boolean).join(', ') || ''} |{' '}
                  <strong>Annual Fee:</strong> {viewingApp.annualFee || ''}
                </div>
                <div>
                  <strong>Applicant:</strong> {displayName}
                </div>
              </div>

              <div className="sp-form-grid-2">
                <div>
                  <label className="sp-input-label">College Name</label>
                  <input
                    type="text"
                    className="sp-input"
                    value={appEditForm.collegeName ?? ''}
                    onChange={(e) => setAppEditForm({ ...appEditForm, collegeName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="sp-input-label">Course / Program</label>
                  <input
                    type="text"
                    className="sp-input"
                    value={appEditForm.courseName ?? ''}
                    onChange={(e) => setAppEditForm({ ...appEditForm, courseName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="sp-input-label">Status</label>
                  <select
                    className="sp-input"
                    value={appEditForm.status ?? 'Under Review'}
                    onChange={(e) => setAppEditForm({ ...appEditForm, status: e.target.value })}
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="sp-input-label">Applied Date</label>
                  <input
                    type="text"
                    className="sp-input"
                    disabled
                    value={viewingApp.appliedDate || viewingApp.appliedAt || ''}
                  />
                </div>
              </div>

              <div style={{ marginTop: '12px' }}>
                <label className="sp-input-label">Application Notes / Remarks</label>
                <input
                  type="text"
                  className="sp-input"
                  value={appEditForm.statusNote ?? ''}
                  onChange={(e) => setAppEditForm({ ...appEditForm, statusNote: e.target.value })}
                  placeholder="Application status remark..."
                />
              </div>

              <div className="sp-modal-footer">
                <button
                  type="button"
                  className="btn-sp-cancel"
                  onClick={() => setViewingApp(null)}
                >
                  Close
                </button>
                <button type="submit" className="btn-sp-save">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SECTION EDITOR MODAL */}
      {activeEditSection && (
        <div
          className="sp-modal-overlay"
          onClick={() => setActiveEditSection(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <div className="sp-modal-tabs">
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'personal' ? 'active' : ''}`}
                  onClick={() => handleOpenEdit('personal')}
                >
                  1. Personal Profile
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'education' ? 'active' : ''}`}
                  onClick={() => handleOpenEdit('education')}
                >
                  2. Education History
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'results' ? 'active' : ''}`}
                  onClick={() => handleOpenEdit('results')}
                >
                  3. Academic Results
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'documents' ? 'active' : ''}`}
                  onClick={() => handleOpenEdit('documents')}
                >
                  4. Documents
                </button>
              </div>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setActiveEditSection(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {activeEditSection === 'personal' && (
              <form onSubmit={handleSavePersonal} className="sp-modal-form">
                <div className="sp-form-grid-2">
                  <div>
                    <label className="sp-input-label">Full Name *</label>
                    <input
                      type="text"
                      required
                      className="sp-input"
                      value={draftPersonal.fullName ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, fullName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Email Address *</label>
                    <input
                      type="email"
                      required
                      className="sp-input"
                      placeholder="student@example.com"
                      value={draftPersonal.email ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, email: e.target.value })}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="sp-input-label">Mobile Number *</label>
                    {profile.personal?.mobileNumber ? (
                      <>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input
                            type="tel"
                            className="sp-input"
                            disabled
                            value={draftPersonal.mobileNumber ?? ''}
                          />
                          <button
                            type="button"
                            className="btn-sp-cancel"
                            style={{ whiteSpace: 'nowrap' }}
                            onClick={() => {
                              if (isChangingMobile) {
                                resetMobileChangeFlow();
                              } else {
                                setIsChangingMobile(true);
                                setMobileOtpError('');
                                setMobileOtpInfo('');
                              }
                            }}
                          >
                            {isChangingMobile ? 'Cancel Change' : 'Change Mobile'}
                          </button>
                        </div>

                        {isChangingMobile && (
                          <div className="sp-sub-form-box" style={{ marginTop: '10px', marginBottom: 0 }}>
                            <label className="sp-input-label">New 10-Digit Mobile Number *</label>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <input
                                type="tel"
                                maxLength={10}
                                className="sp-input"
                                disabled={mobileOtpSent || mobileOtpLoading}
                                placeholder="Enter new 10-digit mobile number"
                                value={newMobileInput}
                                onChange={(e) =>
                                  setNewMobileInput(e.target.value.replace(/\D/g, ''))
                                }
                              />
                              <button
                                type="button"
                                className="btn-sp-save"
                                style={{ whiteSpace: 'nowrap' }}
                                disabled={mobileOtpLoading}
                                onClick={handleRequestMobileChangeOtp}
                              >
                                {mobileOtpLoading && !mobileOtpSent
                                  ? 'Sending...'
                                  : mobileOtpSent
                                  ? 'Resend OTP'
                                  : 'Send OTP'}
                              </button>
                            </div>

                            {mobileOtpSent && (
                              <div style={{ marginTop: '10px' }}>
                                <label className="sp-input-label">Enter 6-Digit OTP *</label>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    className="sp-input"
                                    disabled={mobileOtpLoading}
                                    placeholder="Enter 6-digit OTP"
                                    value={mobileOtpInput}
                                    onChange={(e) =>
                                      setMobileOtpInput(e.target.value.replace(/\D/g, ''))
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="btn-sp-save"
                                    style={{ whiteSpace: 'nowrap' }}
                                    disabled={mobileOtpLoading}
                                    onClick={handleVerifyAndConfirmMobileChange}
                                  >
                                    {mobileOtpLoading ? 'Verifying...' : 'Verify & Update'}
                                  </button>
                                </div>
                              </div>
                            )}

                            {mobileOtpError && (
                              <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '6px', marginBottom: 0 }}>
                                {mobileOtpError}
                              </p>
                            )}
                            {mobileOtpInfo && (
                              <p style={{ color: '#15803d', fontSize: '12px', marginTop: '6px', marginBottom: 0 }}>
                                {mobileOtpInfo}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <input
                        type="tel"
                        maxLength={10}
                        className="sp-input"
                        placeholder="Enter 10-digit mobile number"
                        value={draftPersonal.mobileNumber ?? ''}
                        onChange={(e) =>
                          setDraftPersonal({
                            ...draftPersonal,
                            mobileNumber: e.target.value.replace(/\D/g, ''),
                          })
                        }
                      />
                    )}
                  </div>

                  <div>
                    <label className="sp-input-label">Parent / Guardian Relationship</label>
                    <select
                      className="sp-input"
                      value={normalizeRelationshipValue(draftPersonal.parentRelationship)}
                      onChange={(e) =>
                        setDraftPersonal({ ...draftPersonal, parentRelationship: e.target.value })
                      }
                    >
                      <option value="">Select</option>
                      <option value="father">Father</option>
                      <option value="mother">Mother</option>
                      <option value="guardian">Guardian</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      className="sp-input"
                      value={draftPersonal.dateOfBirth ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, dateOfBirth: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Gender *</label>
                    <select
                      className="sp-input"
                      value={draftPersonal.gender ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, gender: e.target.value })}
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">Community</label>
                    <select
                      className="sp-input"
                      value={draftPersonal.community ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, community: e.target.value })}
                    >
                      <option value="">Select</option>
                      <option value="OC">OC</option>
                      <option value="BC">BC</option>
                      <option value="BCM">BCM</option>
                      <option value="MBC">MBC</option>
                      <option value="SC">SC</option>
                      <option value="SCA">SCA</option>
                      <option value="ST">ST</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">Blood Group</label>
                    <select
                      className="sp-input"
                      value={draftPersonal.bloodGroup ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, bloodGroup: e.target.value })}
                    >
                      <option value="">Select</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">Mother Tongue</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.motherTongue ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, motherTongue: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Religion</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.religion ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, religion: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Caste</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.caste ?? ''}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, caste: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Current Address Line 1</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.currentAddress?.addressLine1 ?? ''}
                      onChange={(e) =>
                        setDraftPersonal({
                          ...draftPersonal,
                          currentAddress: {
                            ...(draftPersonal.currentAddress || {}),
                            addressLine1: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">State</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.currentAddress?.state ?? draftPersonal.state ?? ''}
                      onChange={(e) =>
                        setDraftPersonal({
                          ...draftPersonal,
                          state: e.target.value,
                          currentAddress: {
                            ...(draftPersonal.currentAddress || {}),
                            state: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">District</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.currentAddress?.district ?? draftPersonal.district ?? ''}
                      onChange={(e) =>
                        setDraftPersonal({
                          ...draftPersonal,
                          district: e.target.value,
                          currentAddress: {
                            ...(draftPersonal.currentAddress || {}),
                            district: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Pincode</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.currentAddress?.pincode ?? ''}
                      onChange={(e) =>
                        setDraftPersonal({
                          ...draftPersonal,
                          currentAddress: {
                            ...(draftPersonal.currentAddress || {}),
                            pincode: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-cancel" onClick={() => setActiveEditSection(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-sp-save">
                    Save Personal Profile
                  </button>
                </div>
              </form>
            )}

            {activeEditSection === 'education' && (
              <div className="sp-modal-form">
                <form onSubmit={handleAddOrUpdateEducation} className="sp-sub-form-box">
                  <div className="sp-form-grid-2">
                    <div>
                      <label className="sp-input-label">Education Level *</label>
                      <select
                        className="sp-input"
                        value={eduForm.level ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextIsSchool = [
                            'school',
                            'School (10th / SSLC)',
                            'School (12th / HSC)',
                            'School (10th)',
                            'School (12th)',
                          ].includes(val);
                          setEduForm({
                            ...eduForm,
                            level: val,
                            educationLevel: nextIsSchool ? 'school' : val.toLowerCase(),
                            schoolClass: nextIsSchool ? eduForm.schoolClass || '12th' : '',
                            resultStructure: nextIsSchool ? '' : eduForm.resultStructure || 'semester',
                          });
                        }}
                      >
                        <option value="School (10th / SSLC)">School (10th / SSLC)</option>
                        <option value="School (12th / HSC)">School (12th / HSC)</option>
                        <option value="school">school</option>
                        <option value="Diploma">Diploma</option>
                        <option value="diploma">diploma</option>
                        <option value="ITI">ITI</option>
                        <option value="Undergraduate (UG)">Undergraduate (UG)</option>
                        <option value="Postgraduate (PG)">Postgraduate (PG)</option>
                      </select>
                    </div>

                    {isSchoolSelection ? (
                      <div>
                        <label className="sp-input-label">School Class *</label>
                        <select
                          className="sp-input"
                          value={eduForm.schoolClass ?? ''}
                          onChange={(e) => setEduForm({ ...eduForm, schoolClass: e.target.value })}
                        >
                          <option value="below9th">below9th</option>
                          <option value="9th">9th</option>
                          <option value="10th">10th</option>
                          <option value="11th">11th</option>
                          <option value="12th">12th</option>
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="sp-input-label">Result Structure</label>
                        <select
                          className="sp-input"
                          value={eduForm.resultStructure ?? ''}
                          onChange={(e) => setEduForm({ ...eduForm, resultStructure: e.target.value })}
                        >
                          <option value="">None</option>
                          <option value="semester">semester</option>
                          <option value="year">year</option>
                          <option value="professionalPhase">professionalPhase</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="sp-input-label">Status *</label>
                      <select
                        className="sp-input"
                        value={eduForm.status ?? 'completed'}
                        onChange={(e) => setEduForm({ ...eduForm, status: e.target.value })}
                      >
                        <option value="completed">completed</option>
                        <option value="currentlyStudying">currentlyStudying</option>
                        <option value="discontinued">discontinued</option>
                      </select>
                    </div>

                    <div>
                      <label className="sp-input-label">School / College Name *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. Govt Higher Secondary School"
                        value={eduForm.institution ?? ''}
                        onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Board / University</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. State Board / CBSE / Anna University"
                        value={eduForm.boardOrUniversity ?? ''}
                        onChange={(e) => setEduForm({ ...eduForm, boardOrUniversity: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Stream / Course / Trade</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. Computer Engineering / Mechanical"
                        value={eduForm.streamOrCourse ?? ''}
                        onChange={(e) => setEduForm({ ...eduForm, streamOrCourse: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Year of Passing / Completion *</label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        className="sp-input"
                        placeholder="e.g. 2025"
                        value={eduForm.yearOfPassing ?? ''}
                        onChange={(e) =>
                          setEduForm({ ...eduForm, yearOfPassing: e.target.value.replace(/\D/g, '') })
                        }
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Total Marks Obtained</label>
                      <input
                        type="number"
                        min="0"
                        className="sp-input"
                        placeholder="e.g. 450"
                        value={eduForm.totalMarksObtained ?? ''}
                        onChange={(e) =>
                          setEduForm({ ...eduForm, totalMarksObtained: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Maximum Total Marks</label>
                      <input
                        type="number"
                        min="1"
                        className="sp-input"
                        placeholder="e.g. 500"
                        value={eduForm.maximumTotalMarks ?? ''}
                        onChange={(e) =>
                          setEduForm({ ...eduForm, maximumTotalMarks: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Current Arrear Count</label>
                      <input
                        type="number"
                        min="0"
                        className="sp-input"
                        placeholder="e.g. 0"
                        value={eduForm.currentArrearCount ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const count = Number(raw);
                          setEduForm({
                            ...eduForm,
                            currentArrearCount: raw,
                            hasCurrentArrear: raw !== '' && count > 0,
                          });
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                      <button type="submit" className="btn-sp-save" style={{ width: '100%' }}>
                        {eduForm.id ? 'Update Record' : '+ Add Education Record'}
                      </button>
                    </div>
                  </div>
                </form>

                {profile.educationHistory.length > 0 && (
                  <div className="sp-modal-list">
                    {profile.educationHistory.map((edu) => (
                      <div key={edu.id} className="sp-doc-upload-row">
                        <div>
                          <div className="sp-doc-upload-title">
                            {edu.level} — {edu.institution}
                          </div>
                          <div className="sp-doc-upload-sub">
                            {[
                              edu.schoolClass ? `Class: ${edu.schoolClass}` : '',
                              edu.status ? `Status: ${edu.status}` : '',
                              edu.boardOrUniversity,
                              edu.streamOrCourse,
                              edu.yearOfPassing,
                              edu.detailSummary,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </div>
                        </div>
                        <div className="sp-doc-upload-actions">
                          <button
                            type="button"
                            className="btn-sp-cancel"
                            onClick={() => setEduForm({ ...EMPTY_EDU_FORM, ...edu })}
                          >
                            Edit
                          </button>
                          <button type="button" className="btn-sp-remove-doc" onClick={() => handleDeleteEducation(edu.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}

            {activeEditSection === 'results' && (
              <div className="sp-modal-form">
                <form onSubmit={handleAddOrUpdateResult} className="sp-sub-form-box">
                  <div className="sp-form-grid-2">
                    <div>
                      <label className="sp-input-label">Exam / Subject / Semester Title *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. Mathematics or Semester 1"
                        value={resultForm.title ?? ''}
                        onChange={(e) => setResultForm({ ...resultForm, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Link to Education Record</label>
                      <select
                        className="sp-input"
                        value={resultForm.linkedEducationId ?? ''}
                        onChange={(e) => setResultForm({ ...resultForm, linkedEducationId: e.target.value })}
                      >
                        <option value="">Select Education Record (Optional)</option>
                        {profile.educationHistory.map((edu) => (
                          <option key={edu.id} value={edu.id}>
                            {edu.level} — {edu.institution}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="sp-input-label">Marks Obtained / Total Marks</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. 90 / 100 or Grade A+"
                        value={resultForm.marksOrGrade ?? ''}
                        onChange={(e) => setResultForm({ ...resultForm, marksOrGrade: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Percentage / CGPA *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. 90% or 8.35 CGPA"
                        value={resultForm.percentageOrCgpa ?? ''}
                        onChange={(e) => setResultForm({ ...resultForm, percentageOrCgpa: e.target.value })}
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label className="sp-input-label">Subject Marks / Totals / Notes</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. Total: 263/300 • Semester 1 subjects"
                        value={resultForm.subjectNotes ?? ''}
                        onChange={(e) => setResultForm({ ...resultForm, subjectNotes: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px', textAlign: 'right' }}>
                    <button type="submit" className="btn-sp-save">
                      {resultForm.id ? 'Update Result' : '+ Add Academic Result'}
                    </button>
                  </div>
                </form>

                {profile.academicResults.length > 0 && (
                  <div className="sp-modal-list">
                    {profile.academicResults.map((res) => (
                      <div key={res.id} className="sp-doc-upload-row">
                        <div>
                          <div className="sp-doc-upload-title">
                            {res.title} ({res.percentageOrCgpa})
                          </div>
                          <div className="sp-doc-upload-sub">
                            {[res.marksOrGrade, res.subjectNotes].filter(Boolean).join(' • ')}
                          </div>
                        </div>
                        <div className="sp-doc-upload-actions">
                          <button type="button" className="btn-sp-cancel" onClick={() => setResultForm(res)}>
                            Edit
                          </button>
                          <button type="button" className="btn-sp-remove-doc" onClick={() => handleDeleteResult(res.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}

            {activeEditSection === 'documents' && (
              <div className="sp-modal-form">
                <div className="sp-doc-upload-list">
                  {profile.documents.map((doc) => {
                    const isUploaded = doc.status === 'Uploaded';
                    return (
                      <div key={doc.id} className="sp-doc-upload-row sp-doc-upload-row-wrap">
                        <div style={{ flex: 1, minWidth: '210px' }}>
                          <div className="sp-doc-upload-title">{doc.label}</div>
                          <div className="sp-doc-upload-sub">
                            {isUploaded
                              ? `Uploaded: ${doc.fileName || 'Document attached'}`
                              : 'PDF, JPG, or PNG (Max 5MB)'}
                          </div>
                          <select
                            className="sp-input sp-doc-link-select"
                            value={doc.linkedEducationId ?? ''}
                            onChange={(e) => handleDocumentLinkChange(doc.id, e.target.value)}
                          >
                            <option value="">Link to Education Record (Optional)</option>
                            {profile.educationHistory.map((edu) => (
                              <option key={edu.id} value={edu.id}>
                                {edu.level} — {edu.institution}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sp-doc-upload-actions">
                          <label className="btn-sp-upload-file">
                            {isUploaded ? 'Replace' : 'Upload File'}
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              hidden
                              onChange={(e) => handleDocumentFileChange(doc.id, e)}
                            />
                          </label>
                          {isUploaded && (
                            <button type="button" className="btn-sp-remove-doc" onClick={() => handleRemoveDocument(doc.id)}>
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddCustomDocument} className="sp-add-doc-row">
                  <input
                    type="text"
                    className="sp-input"
                    placeholder="Add another certificate (e.g. Diploma Provisional, Transfer Certificate)"
                    value={newDocLabel ?? ''}
                    onChange={(e) => setNewDocLabel(e.target.value)}
                  />
                  <button type="submit" className="btn-sp-cancel">
                    + Add Document
                  </button>
                </form>

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {isPreviewOpen && (
        <div
          className="sp-modal-overlay"
          onClick={() => setIsPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box sp-preview-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">
                Student Profile Summary {profile.studentCode ? `— ${profile.studentCode}` : ''}
              </h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setIsPreviewOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="sp-preview-body">
              <div className="sp-preview-block">
                <h4>1. Personal Profile</h4>
                <p><strong>Name:</strong> {profile.personal.fullName ?? ''}</p>
                <p><strong>Email:</strong> {profile.personal.email ?? ''}</p>
                <p><strong>Mobile Number:</strong> {profile.personal.mobileNumber ?? ''}</p>
                <p><strong>Parent / Guardian Relationship:</strong> {profile.personal.parentRelationship ?? ''}</p>
                <p><strong>DOB:</strong> {formatDisplayDate(profile.personal.dateOfBirth)}</p>
                <p><strong>Gender:</strong> {profile.personal.gender ?? ''}</p>
                <p><strong>Community:</strong> {profile.personal.community ?? ''}</p>
                <p><strong>Blood Group:</strong> {profile.personal.bloodGroup ?? ''}</p>
                <p><strong>Mother Tongue:</strong> {profile.personal.motherTongue ?? ''}</p>
                <p><strong>Religion:</strong> {profile.personal.religion ?? ''}</p>
                <p><strong>Caste:</strong> {profile.personal.caste ?? ''}</p>
                <p><strong>Current Address Line 1:</strong> {profile.personal.currentAddress?.addressLine1 ?? ''}</p>
                <p><strong>State:</strong> {profile.personal.currentAddress?.state ?? profile.personal.state ?? ''}</p>
                <p><strong>District:</strong> {profile.personal.currentAddress?.district ?? profile.personal.district ?? ''}</p>
                <p><strong>Pincode:</strong> {profile.personal.currentAddress?.pincode ?? ''}</p>
              </div>

              <div className="sp-preview-block">
                <h4>2. Education History ({profile.educationHistory.length})</h4>
                {profile.educationHistory.length === 0 ? (
                  <p className="sp-muted-text" />
                ) : (
                  profile.educationHistory.map((edu) => (
                    <p key={edu.id}>
                      • <strong>{edu.level}</strong> — {edu.institution}{' '}
                      {[
                        edu.schoolClass ? `Class: ${edu.schoolClass}` : '',
                        edu.status ? `Status: ${edu.status}` : '',
                        edu.boardOrUniversity,
                        edu.streamOrCourse,
                        edu.yearOfPassing,
                        edu.detailSummary,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  ))
                )}
              </div>

              <div className="sp-preview-block">
                <h4>3. Academic Results ({profile.academicResults.length})</h4>
                {profile.academicResults.length === 0 ? (
                  <p className="sp-muted-text" />
                ) : (
                  profile.academicResults.map((res) => (
                    <p key={res.id}>
                      • <strong>{res.title}:</strong> {res.percentageOrCgpa}{' '}
                      {res.marksOrGrade ? `(${res.marksOrGrade})` : ''}{' '}
                      {res.subjectNotes ? `— ${res.subjectNotes}` : ''}
                    </p>
                  ))
                )}
              </div>

              <div className="sp-preview-block">
                <h4>4. Documents ({uploadedDocsCount}/{profile.documents.length} Uploaded)</h4>
                {profile.documents.map((doc) => (
                  <p key={doc.id}>
                    • <strong>{doc.label}:</strong> {doc.status}
                    {doc.fileName ? ` (${doc.fileName})` : ''}
                  </p>
                ))}
              </div>
            </div>

            <div className="sp-modal-footer">
              <button type="button" className="btn-sp-save" onClick={() => setIsPreviewOpen(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div
          className="sp-modal-overlay"
          onClick={() => setShowDeleteConfirm(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box sp-confirm-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="sp-confirm-title">Delete Account?</h3>
            <p className="sp-confirm-desc">
              This will clear your local student profile session and sign you out. Are you sure you
              want to continue?
            </p>
            <div className="sp-modal-footer">
              <button
                type="button"
                className="btn-sp-cancel"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-sp-danger"
                onClick={handleConfirmDeleteAccount}
              >
                Yes, Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SIZE PROFILE PHOTO VIEWER MODAL */}
      {isAvatarViewerOpen && (
        <div
          className="sp-modal-overlay"
          onClick={() => setIsAvatarViewerOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="sp-modal-box sp-confirm-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '520px', textAlign: 'center' }}
          >
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">{displayName}</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setIsAvatarViewerOpen(false)}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 16px' }}>
              {profile.personal.avatarUrl ? (
                <img
                  src={profile.personal.avatarUrl}
                  alt={displayName}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '65vh',
                    borderRadius: '12px',
                    objectFit: 'contain',
                  }}
                />
              ) : (
                <div
                  className="sp-avatar-placeholder"
                  style={{ width: '140px', height: '140px', fontSize: '44px' }}
                >
                  {initials || 'ST'}
                </div>
              )}
            </div>

            <div className="sp-modal-footer" style={{ justifyContent: 'space-between' }}>
              <label className="btn-sp-upload-file" style={{ margin: 0 }}>
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    handleAvatarChange(e);
                  }}
                />
              </label>
              <button
                type="button"
                className="btn-sp-cancel"
                onClick={() => setIsAvatarViewerOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}