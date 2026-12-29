import React, { useEffect, useMemo, useState } from 'react';
import './StudentLeadDetails.css';
import { request, documentsApi } from '../../services/apiClient';

const DEFAULT_DOCUMENT_SLOTS = [
  {
    key: 'tenthMarksheet',
    title: '10th Marksheet',
    sub: 'SSLC Original / Scanned Copy',
  },
  {
    key: 'twelfthMarksheet',
    title: '12th Marksheet',
    sub: 'HSC Original / Scanned Copy',
  },
  {
    key: 'aadhaarCard',
    title: 'Aadhaar Card',
    sub: 'Government ID Proof',
  },
  {
    key: 'communityCertificate',
    title: 'Community Certificate',
    sub: 'Category / Caste Proof',
  },
  {
    key: 'transferCertificate',
    title: 'Transfer Certificate (TC)',
    sub: 'Last Attended Institution',
  },
];

function normalizeRoleKey(role) {
  return String(role || '')
    .replace(/[\s_-]+/g, '')
    .toLowerCase();
}

function isAllowedLeadViewer(role) {
  const key = normalizeRoleKey(role);
  return [
    'superadmin',
    'manageradmin',
    'manager',
    'telecaller',
    'collegeadmin',
    'collegestaff',
    'consultationadmin',
    'consultationstaff',
  ].includes(key);
}

function canonicalDocKey(str = '') {
  return String(str).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isImageDoc(doc) {
  const mime = String(doc?.originalMimeType || doc?.mimeType || '').toLowerCase();
  const name = String(doc?.originalFileName || doc?.fileName || '').toLowerCase();
  return mime.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/.test(name);
}

export default function StudentLeadDetailsPage({
  student,
  familyDetails: externalFamily,
  currentUserRole = 'Super Admin',
  onBack,
}) {
  const [familyData, setFamilyData] = useState(externalFamily || null);
  const [loadingFamily, setLoadingFamily] = useState(false);

  const [backendDocuments, setBackendDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docActionKey, setDocActionKey] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [isScreenBlurred, setIsScreenBlurred] = useState(false);

  const studentId = student?.id || student?._id || student?.studentId;

  const closePreview = () => {
    setPreviewDoc((prev) => {
      if (prev?.isObjectUrl && prev?.url) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  };

  useEffect(() => {
    if (externalFamily) {
      setFamilyData(externalFamily);
      return;
    }

    if (student?.family) {
      setFamilyData(student.family);
      return;
    }

    if (!studentId) return;

    let active = true;
    setLoadingFamily(true);

    request(`/students/${studentId}/family`)
      .then((result) => {
        if (!active || !result) return;
        const doc = result?.family || result?.data || result || null;
        if (
          doc &&
          (doc.father ||
            doc.mother ||
            doc.guardian ||
            doc.siblings ||
            doc.residentialAddress)
        ) {
          setFamilyData(doc);
        }
      })
      .catch((err) => {
        if (err?.status !== 404 && err?.status !== 401) {
          // Fallback to student.family or empty fields when endpoint is not yet connected
        }
      })
      .finally(() => {
        if (active) setLoadingFamily(false);
      });

    return () => {
      active = false;
    };
  }, [studentId, externalFamily, student]);

  useEffect(() => {
    if (!studentId) {
      setBackendDocuments([]);
      return;
    }

    let active = true;
    setLoadingDocs(true);

    documentsApi
      .listDocuments(studentId)
      .then((list) => {
        if (!active) return;
        setBackendDocuments(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!active) return;
        setBackendDocuments([]);
      })
      .finally(() => {
        if (active) setLoadingDocs(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  // Deterrent protections active only while preview modal is open
  useEffect(() => {
    if (!previewDoc) {
      setIsScreenBlurred(false);
      return;
    }

    const handleKeyDown = (e) => {
      const key = String(e.key || '').toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (e.key === 'PrintScreen') {
        e.preventDefault();
        setIsScreenBlurred(true);
        try {
          navigator.clipboard?.writeText('');
        } catch {
          // Ignore clipboard errors
        }
        setTimeout(() => setIsScreenBlurred(false), 1500);
        return;
      }

      if (ctrlOrMeta && ['s', 'p', 'c', 'u', 'x'].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleBlur = () => setIsScreenBlurred(true);
    const handleFocus = () => setIsScreenBlurred(false);
    const handleVisibilityChange = () => {
      setIsScreenBlurred(document.hidden);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [previewDoc]);

  const documentSlots = useMemo(() => {
    const defaultByKey = new Map(
      DEFAULT_DOCUMENT_SLOTS.map((s) => [canonicalDocKey(s.title), s])
    );

    const slotMap = new Map(
      DEFAULT_DOCUMENT_SLOTS.map((s) => [
        s.key,
        { ...s, isCustom: false, doc: null },
      ])
    );
    const customDocs = [];

    const ordered = [...backendDocuments].reverse();
    for (const doc of ordered) {
      const docId = doc?.id || doc?._id;
      const canonicalType = canonicalDocKey(doc?.documentType || doc?.title || '');
      const matchedDefault = defaultByKey.get(canonicalType);

      if (matchedDefault) {
        slotMap.set(matchedDefault.key, {
          ...matchedDefault,
          isCustom: false,
          doc: { ...doc, id: docId },
        });
      } else {
        const existingIdx = customDocs.findIndex(
          (item) =>
            (item.doc?.id && item.doc.id === docId) ||
            canonicalDocKey(item.title) === canonicalType
        );
        const mapped = {
          key: `custom_${docId || customDocs.length}`,
          title: doc?.documentType || 'Additional Certificate',
          sub: 'Additional / Extra-Curricular Certificate',
          isCustom: true,
          doc: { ...doc, id: docId },
        };
        if (existingIdx >= 0) {
          customDocs[existingIdx] = mapped;
        } else {
          customDocs.push(mapped);
        }
      }
    }

    return [...Array.from(slotMap.values()), ...customDocs];
  }, [backendDocuments]);

  const handlePreviewDoc = async (slot) => {
    const doc = slot?.doc;
    const docId = doc?.id || doc?._id;
    if (!doc || !studentId || !docId) return;

    const actionId = `view_${docId}`;
    setDocActionKey(actionId);
    try {
      const result = await documentsApi.getViewBlobUrl(studentId, docId);
      if (!result?.url) {
        window.alert(
          result?.status === 403
            ? 'You do not have permission to view this document.'
            : 'Document preview is not available right now.'
        );
        return;
      }

      const resolvedMime =
        result.mimeType || doc.originalMimeType || doc.mimeType || '';
      setPreviewDoc({
        title: slot.title,
        fileName: doc.originalFileName || doc.fileName || slot.title,
        mimeType: resolvedMime,
        url: result.url,
        isObjectUrl: Boolean(result.isObjectUrl),
        isImage:
          String(resolvedMime).toLowerCase().startsWith('image/') ||
          isImageDoc(doc),
        doc,
      });
    } catch (err) {
      window.alert(err?.message || 'Unable to load document preview.');
    } finally {
      setDocActionKey('');
    }
  };

  if (!isAllowedLeadViewer(currentUserRole)) {
    return (
      <div className="sld-restricted-card">
        <h2 className="sld-restricted-title">Access Restricted</h2>
        <p className="sld-restricted-desc">
          Full Student &amp; Parent details are available only for authorized admin and staff roles.
        </p>
        {onBack && (
          <div className="sld-bottom-bar">
            <button type="button" onClick={onBack} className="sld-action-btn">
              ← Back to All Leads
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!student) {
    return (
      <div className="sld-card">
        <p className="sld-muted-text">No student lead selected.</p>
        {onBack && (
          <div className="sld-bottom-bar">
            <button type="button" onClick={onBack} className="sld-action-btn">
              ← Back to All Leads
            </button>
          </div>
        )}
      </div>
    );
  }

  const academic = student.academic || {};
  const educationHistory = Array.isArray(student.educationHistory)
    ? student.educationHistory
    : [];
  const family = familyData || {};
  const father = family.father || {};
  const mother = family.mother || {};
  const guardian = family.guardian || {};
  const siblings = Array.isArray(family.siblings) ? family.siblings : [];

  const formatDate = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const uploadedDocsCount = documentSlots.filter((s) => Boolean(s.doc)).length;
  const watermarkText = `${currentUserRole} • VIEW ONLY • ${student.studentId || student.id || ''}`;
  const pdfViewerUrl = previewDoc?.url
    ? `${previewDoc.url}${previewDoc.url.includes('#') ? '&' : '#'}toolbar=0&navpanes=0&scrollbar=0`
    : '';

  return (
    <div className="sld-page">
      {/* Top Bar */}
      <div className="sld-top-bar">
        <div>
          <h1 className="sld-title">
            {student.fullName || 'Student Details'} ({student.studentId || student.id})
          </h1>
          <p className="sld-subtitle">
            Complete Student &amp; Parent / Family Profile ({currentUserRole} View)
          </p>
        </div>

        <div className="sld-badges-row">
          <span className="sld-badge-college">
            College: {student.selectedCollege || academic.courseName || 'Not Specified'}
          </span>
          <span className="sld-badge-status">
            Status: {student.status || 'active'}
          </span>
        </div>
      </div>

      {/* 1. STUDENT BASIC & SELECTED COLLEGE/COURSE INFO */}
      <div className="sld-card">
        <h2 className="sld-card-title">Student Profile &amp; Admission Preference</h2>
        <div className="sld-grid-3">
          <div>
            <p className="sld-label">Full Name</p>
            <p className="sld-value">{student.fullName || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Student ID</p>
            <p className="sld-value">{student.studentId || student.id || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Email ID</p>
            <p className="sld-value">{student.email || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Selected College</p>
            <p className="sld-value">{student.selectedCollege || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Selected Course</p>
            <p className="sld-value">{student.selectedCourse || academic.courseName || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Parent Relationship</p>
            <p className="sld-value">{student.parentRelationship || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Date of Birth</p>
            <p className="sld-value">{formatDate(student.dateOfBirth)}</p>
          </div>
          <div>
            <p className="sld-label">Gender / Religion / Community</p>
            <p className="sld-value">
              {[student.gender, student.religion, student.community].filter(Boolean).join(' • ') ||
                '—'}
            </p>
          </div>
          <div>
            <p className="sld-label">Registered At</p>
            <p className="sld-value">{formatDate(student.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* 2. ACADEMIC DETAILS */}
      <div className="sld-card">
        <h2 className="sld-card-title">Academic Summary</h2>
        <div className="sld-grid-3 sld-academic-top">
          <div>
            <p className="sld-label">Board</p>
            <p className="sld-value">{academic.board || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Current Education Level</p>
            <p className="sld-value">{academic.currentEducationLevel || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Course Name &amp; Duration</p>
            <p className="sld-value">
              {[academic.courseName, academic.courseDuration].filter(Boolean).join(' • ') || '—'}
            </p>
          </div>
          <div>
            <p className="sld-label">Stream / Group</p>
            <p className="sld-value">{academic.streamOrGroup || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Higher Education Path</p>
            <p className="sld-value">{academic.higherEducationPath || '—'}</p>
          </div>
        </div>

        {Array.isArray(academic.marksDetails) && academic.marksDetails.length > 0 && (
          <div>
            <p className="sld-label">Subject Marks Details</p>
            <div className="sld-marks-wrap">
              {academic.marksDetails.map((m, idx) => (
                <span key={idx} className="sld-mark-chip">
                  {m.subjectName}: {m.marksObtained}/{m.maximumMarks}
                  {m.percentage !== undefined ? ` (${m.percentage}%)` : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. EDUCATION HISTORY */}
      <div className="sld-card">
        <h2 className="sld-card-title">
          Education History ({educationHistory.length})
        </h2>
        {educationHistory.length === 0 ? (
          <p className="sld-muted-text">No education history records found.</p>
        ) : (
          <div className="sld-edu-list">
            {educationHistory.map((edu, idx) => (
              <div key={edu._id || idx} className="sld-edu-item">
                <div className="sld-edu-head">
                  <strong className="sld-edu-title">
                    {edu.qualificationName || edu.educationLevel}
                    {edu.schoolClass ? ` (${edu.schoolClass})` : ''}
                    {edu.courseName ? ` — ${edu.courseName}` : ''}
                  </strong>
                  <span className="sld-edu-pill">{edu.status || 'record'}</span>
                </div>
                <p className="sld-edu-meta">
                  Institution: <strong>{edu.institutionName || '—'}</strong>
                  {edu.boardOrUniversity ? ` • Board/Univ: ${edu.boardOrUniversity}` : ''}
                  {edu.totalMarksObtained !== undefined
                    ? ` • Marks: ${edu.totalMarksObtained}/${edu.maximumTotalMarks || ''}`
                    : ''}
                  {edu.hasCurrentArrear ? ` • Arrears: ${edu.currentArrearCount}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. PARENT & FAMILY DETAILS */}
      <div className="sld-card">
        <h2 className="sld-card-title">Parent &amp; Family Details</h2>

        {loadingFamily ? (
          <p className="sld-muted-text">Loading family details...</p>
        ) : (
          <div className="sld-family-stack">
            <div className="sld-grid-3">
              <div className="sld-person-card">
                <p className="sld-label">Father Details</p>
                <p className="sld-value">{father.fullName || '—'}</p>
                <p className="sld-person-line">
                  Mobile: <strong>{father.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{father.occupation || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Education: <strong>{father.education || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Annual Income:{' '}
                  <strong>
                    {father.annualIncome !== undefined ? `₹${father.annualIncome}` : '—'}
                  </strong>
                </p>
              </div>

              <div className="sld-person-card">
                <p className="sld-label">Mother Details</p>
                <p className="sld-value">{mother.fullName || '—'}</p>
                <p className="sld-person-line">
                  Mobile: <strong>{mother.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{mother.occupation || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Education: <strong>{mother.education || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Annual Income:{' '}
                  <strong>
                    {mother.annualIncome !== undefined ? `₹${mother.annualIncome}` : '—'}
                  </strong>
                </p>
              </div>

              <div className="sld-person-card">
                <p className="sld-label">Guardian Details</p>
                <p className="sld-value">{guardian.fullName || '—'}</p>
                <p className="sld-person-line">
                  Relationship: <strong>{guardian.relationship || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Mobile: <strong>{guardian.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{guardian.occupation || '—'}</strong>
                </p>
              </div>
            </div>

            <div className="sld-grid-3">
              <div>
                <p className="sld-label">Annual Family Income</p>
                <p className="sld-value">
                  {family.annualFamilyIncome !== undefined
                    ? `₹${family.annualFamilyIncome}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="sld-label">Total Family Members</p>
                <p className="sld-value">{family.totalFamilyMembers ?? '—'}</p>
              </div>
              <div>
                <p className="sld-label">District / State / Pincode</p>
                <p className="sld-value">
                  {[family.district, family.state, family.pincode].filter(Boolean).join(', ') ||
                    '—'}
                </p>
              </div>
              <div className="sld-span-full">
                <p className="sld-label">Residential Address</p>
                <p className="sld-value">{family.residentialAddress || '—'}</p>
              </div>
            </div>

            {siblings.length > 0 && (
              <div>
                <p className="sld-label">Siblings ({siblings.length})</p>
                <div className="sld-siblings-wrap">
                  {siblings.map((sib, idx) => (
                    <div key={idx} className="sld-sibling-chip">
                      <strong>{sib.fullName}</strong>
                      {sib.age !== undefined ? ` • Age: ${sib.age}` : ''}
                      {sib.education ? ` • ${sib.education}` : ''}
                      {sib.occupation ? ` • ${sib.occupation}` : ''}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. DOCUMENTS (VIEW-ONLY DESKTOP GRID) */}
      <div className="sld-card">
        <div className="sld-docs-header">
          <div>
            <h2 className="sld-card-title" style={{ marginBottom: 2 }}>
              Documents ({uploadedDocsCount} / {documentSlots.length} Uploaded)
            </h2>
            <p className="sld-subtitle">
              View-only mode — downloads and saving are disabled for uploaded student documents.
            </p>
          </div>
        </div>

        {loadingDocs ? (
          <p className="sld-muted-text">Loading documents...</p>
        ) : (
          <div className="sld-docs-grid">
            {documentSlots.map((slot) => {
              const doc = slot.doc;
              const isViewing = docActionKey === `view_${doc?.id || slot.key}`;

              return (
                <div key={slot.key} className="sld-doc-card">
                  <div className="sld-doc-top">
                    <div>
                      <p className="sld-doc-title">{slot.title}</p>
                      <p className="sld-doc-sub">
                        {doc?.originalFileName || doc?.fileName || slot.sub}
                      </p>
                    </div>
                    <span
                      className={`sld-doc-badge ${doc ? 'uploaded' : 'pending'}`}
                    >
                      {doc ? 'Uploaded' : 'Pending'}
                    </span>
                  </div>

                  {doc?.createdAt && (
                    <p className="sld-doc-meta">
                      Uploaded: {formatDate(doc.createdAt)}
                      {doc.originalFormat ? ` • ${String(doc.originalFormat).toUpperCase()}` : ''}
                    </p>
                  )}

                  {doc ? (
                    <div className="sld-doc-actions">
                      <button
                        type="button"
                        className="sld-doc-btn"
                        disabled={isViewing}
                        onClick={() => handlePreviewDoc(slot)}
                      >
                        {isViewing ? 'Opening...' : 'View Document'}
                      </button>
                    </div>
                  ) : (
                    <p className="sld-doc-meta">Not uploaded yet</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Protected View-Only Preview Modal */}
      {previewDoc && (
        <div
          className="sld-preview-backdrop sld-no-capture"
          onClick={closePreview}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <div
            className="sld-preview-modal"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="sld-preview-head">
              <div>
                <h3 className="sld-preview-title">
                  {previewDoc.title} (View Only)
                </h3>
                <p className="sld-doc-sub">{previewDoc.fileName}</p>
              </div>
              <button
                type="button"
                className="sld-preview-close"
                onClick={closePreview}
              >
                ✕
              </button>
            </div>

            <div
              className={`sld-preview-body sld-protected-surface ${
                isScreenBlurred ? 'sld-blurred' : ''
              }`}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
            >
              {previewDoc.isImage && previewDoc.url ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="sld-preview-img"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : previewDoc.url ? (
               <iframe
  src={pdfViewerUrl}
  title={previewDoc.title}
  className="sld-preview-iframe"
/>
              ) : (
                <div className="sld-preview-fallback">
                  <p className="sld-value">{previewDoc.fileName}</p>
                  <p className="sld-doc-sub">Preview is unavailable.</p>
                </div>
              )}

              {/* Watermark deterrent overlay */}
              <div className="sld-watermark-overlay" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span key={i} className="sld-watermark-text">
                    {watermarkText}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Right Back Button */}
      {onBack && (
        <div className="sld-bottom-bar">
          <button type="button" onClick={onBack} className="sld-back-btn">
            ← Back to All Leads
          </button>
        </div>
      )}
    </div>
  );
}