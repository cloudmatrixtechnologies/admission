import React, { useEffect, useMemo, useState } from 'react';
import './StudentFullDetailsPage.css';
import { documentsApi } from '../../services/apiClient';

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

function canonicalDocKey(str = '') {
  return String(str).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isImageDoc(doc) {
  const mime = String(doc?.originalMimeType || doc?.mimeType || '').toLowerCase();
  const name = String(doc?.originalFileName || doc?.fileName || '').toLowerCase();
  return mime.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/.test(name);
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function StudentFullDetailsPage({
  student,
  admittedLeads = [],
  currentUserRole = 'College Admin',
  onBack,
  onSelectStudent,
}) {
  const [showAdmittedTable, setShowAdmittedTable] = useState(false);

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
    if (!studentId || showAdmittedTable) {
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
  }, [studentId, showAdmittedTable]);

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

  if (!student) return null;

  const uploadedDocsCount = documentSlots.filter((s) => Boolean(s.doc)).length;
  const watermarkText = `${currentUserRole} • VIEW ONLY • ${student.studentId || student.id || ''}`;
  const pdfViewerUrl = previewDoc?.url
    ? `${previewDoc.url}${previewDoc.url.includes('#') ? '&' : '#'}toolbar=0&navpanes=0&scrollbar=0`
    : '';

  // View after Accept: Admitted Leads Table
  if (showAdmittedTable) {
    return (
      <div className="sfd-container">
        <div className="sfd-top-bar">
          <button
            type="button"
            onClick={() => setShowAdmittedTable(false)}
            className="sfd-back-btn"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Student Full Details</span>
          </button>

          <button type="button" onClick={onBack} className="sfd-back-btn">
            <span>← All Leads</span>
          </button>
        </div>

        <div className="clp-table-card">
          <div
            style={{
              padding: '16px 22px',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Admitted Leads
              </h2>
              <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                Accepted applications marked as Admitted
              </p>
            </div>
            <span className="sfd-accepted-pill">
              {admittedLeads.length} Admitted
            </span>
          </div>

          <div className="clp-table-scroll">
            <table className="clp-table">
              <thead>
                <tr>
                  <th className="first">#</th>
                  <th>Student ID</th>
                  <th>10th Marks</th>
                  <th>12th Marks</th>
                  <th>Interested Courses</th>
                  <th className="center">Status</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admittedLeads.map((row, index) => (
                  <tr key={row.studentId}>
                    <td className="first">{index + 1}</td>
                    <td className="id-cell">{row.studentId}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.total10}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>({row.percentage10}%)</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.total12}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>({row.percentage12}%)</div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#334155' }}>
                      {(row.allInterestedCourses || []).join(', ')}
                    </td>
                    <td className="center">
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '5px 14px',
                          borderRadius: '8px',
                          backgroundColor: '#16a34a',
                          color: '#ffffff',
                          fontSize: '11.5px',
                          fontWeight: 700,
                        }}
                      >
                        Admitted
                      </span>
                    </td>
                    <td className="right">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAdmittedTable(false);
                          if (onSelectStudent) onSelectStudent(row);
                        }}
                        className="clp-btn-view"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sfd-container">
      {/* Top Bar with Back & Admitted Leads View */}
      <div className="sfd-top-bar">
        <button type="button" onClick={onBack} className="sfd-back-btn">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Leads</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowAdmittedTable(true)}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            View Admitted Leads ({admittedLeads.length}) →
          </button>

          <span className="sfd-accepted-pill">Admitted</span>
        </div>
      </div>

      {/* Full Student Details Card */}
      <div className="sfd-card">
        <div className="sfd-card-header">
          <div className="sfd-header-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div>
            <h2 className="sfd-header-title">Student Details</h2>
            <p className="sfd-header-sub">Complete information about the student application</p>
          </div>
        </div>

        <div className="sfd-body">
          {/* Student Profile & Contact Info Box */}
          <div className="sfd-profile-box">
            <div className="sfd-profile-top">
              <div className="sfd-identity">
                <div className="sfd-initials">{student.initials}</div>
                <div>
                  <h3 className="sfd-name">{student.name}</h3>
                  <p className="sfd-id">
                    Student ID: <strong>{student.studentId}</strong>
                  </p>
                </div>
              </div>

              <div className="sfd-date-badge">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" x2="16" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="2" y2="6" />
                  <line x1="3" x2="21" y1="10" y2="10" />
                </svg>
                <div>
                  <p className="sfd-date-lbl">Application Date</p>
                  <p className="sfd-date-val">{student.applicationDate}</p>
                </div>
              </div>
            </div>

            <div className="sfd-contact-grid">
              <div className="sfd-contact-item">
                <div>
                  <p className="sfd-contact-lbl">Mobile Number</p>
                  <p className="sfd-contact-val">{student.mobile}</p>
                </div>
              </div>

              <div className="sfd-contact-item">
                <div>
                  <p className="sfd-contact-lbl">Email ID</p>
                  <p className="sfd-contact-val">{student.email}</p>
                </div>
              </div>

              <div className="sfd-contact-item">
                <div>
                  <p className="sfd-contact-lbl">Date of Birth</p>
                  <p className="sfd-contact-val">{student.dob}</p>
                </div>
              </div>

              <div className="sfd-contact-item">
                <div>
                  <p className="sfd-contact-lbl">Gender</p>
                  <p className="sfd-contact-val">{student.gender}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 10th & 12th Standard Marks Side-by-Side */}
          <div className="sfd-marks-grid">
            <div className="sfd-mark-card">
              <div className="sfd-mark-top">
                <h4 className="sfd-mark-title">10th Standard Marks</h4>
                <span className="sfd-mark-total">
                  Total: {student.total10} ({student.percentage10}%)
                </span>
              </div>
              <table className="sfd-mark-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Subject</th>
                    <th style={{ textAlign: 'right' }}>Marks (Out of 100)</th>
                  </tr>
                </thead>
                <tbody>
                  {(student.marks10 || []).map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.subject}</td>
                      <td className="score">
                        {m.marks} / {m.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sfd-mark-card">
              <div className="sfd-mark-top">
                <h4 className="sfd-mark-title">12th Standard Marks</h4>
                <span className="sfd-mark-total">
                  Total: {student.total12} ({student.percentage12}%)
                </span>
              </div>
              <table className="sfd-mark-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Subject</th>
                    <th style={{ textAlign: 'right' }}>Marks (Out of 100)</th>
                  </tr>
                </thead>
                <tbody>
                  {(student.marks12 || []).map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.subject}</td>
                      <td className="score">
                        {m.marks} / {m.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interested Courses */}
          <div className="sfd-box">
            <div className="sfd-box-header">
              <h4 className="sfd-box-title">Interested Courses</h4>
            </div>
            <div className="sfd-chips">
              {(student.allInterestedCourses || []).map((c, idx) => (
                <span key={idx} className={`sfd-chip ${idx === 0 ? 'primary' : ''}`}>
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Other Certificates */}
          <div className="sfd-box">
            <div className="sfd-box-header">
              <h4 className="sfd-box-title">Other Certificates</h4>
              <span className="sfd-cert-badge">
                {(student.certificates || []).length} Certificates
              </span>
            </div>

            {(student.certificates || []).length > 0 ? (
              <div className="sfd-certs-grid">
                {student.certificates.map((cert, idx) => (
                  <div key={idx} className="sfd-cert-card">
                    <div className="sfd-cert-thumb">CERTIFICATE</div>
                    <div>
                      <h5 className="sfd-cert-name">
                        {cert.badge} {cert.title}
                      </h5>
                      <p className="sfd-cert-sub">{cert.subtitle}</p>
                      <p className="sfd-cert-meta">Issued by: {cert.issuedBy}</p>
                      <p className="sfd-cert-meta">Date: {cert.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                No additional certificates uploaded.
              </p>
            )}
          </div>

          {/* Uploaded Documents (View-Only Desktop Grid) */}
          <div className="sfd-box">
            <div className="sfd-box-header">
              <div>
                <h4 className="sfd-box-title" style={{ marginBottom: '2px' }}>
                  Documents ({uploadedDocsCount} / {documentSlots.length} Uploaded)
                </h4>
                <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                  View-only mode — downloads and saving are disabled.
                </p>
              </div>
            </div>

            {loadingDocs ? (
              <p style={{ fontSize: '12.5px', color: '#64748b', margin: 0 }}>
                Loading documents...
              </p>
            ) : (
              <div className="sfd-docs-grid">
                {documentSlots.map((slot) => {
                  const doc = slot.doc;
                  const isViewing = docActionKey === `view_${doc?.id || slot.key}`;

                  return (
                    <div key={slot.key} className="sfd-doc-card">
                      <div className="sfd-doc-top">
                        <div>
                          <p className="sfd-doc-title">{slot.title}</p>
                          <p className="sfd-doc-sub">
                            {doc?.originalFileName || doc?.fileName || slot.sub}
                          </p>
                        </div>
                        <span
                          className={`sfd-doc-badge ${doc ? 'uploaded' : 'pending'}`}
                        >
                          {doc ? 'Uploaded' : 'Pending'}
                        </span>
                      </div>

                      {doc?.createdAt && (
                        <p className="sfd-doc-meta">
                          Uploaded: {formatDate(doc.createdAt)}
                          {doc.originalFormat
                            ? ` • ${String(doc.originalFormat).toUpperCase()}`
                            : ''}
                        </p>
                      )}

                      {doc ? (
                        <button
                          type="button"
                          className="sfd-doc-btn"
                          disabled={isViewing}
                          onClick={() => handlePreviewDoc(slot)}
                        >
                          {isViewing ? 'Opening...' : 'View Document'}
                        </button>
                      ) : (
                        <p className="sfd-doc-meta">Not uploaded yet</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Protected View-Only Preview Modal */}
      {previewDoc && (
        <div
          className="sfd-preview-backdrop sfd-no-capture"
          onClick={closePreview}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <div
            className="sfd-preview-modal"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="sfd-preview-head">
              <div>
                <h3 className="sfd-preview-title">
                  {previewDoc.title} (View Only)
                </h3>
                <p className="sfd-doc-sub">{previewDoc.fileName}</p>
              </div>
              <button
                type="button"
                className="sfd-preview-close"
                onClick={closePreview}
              >
                ✕
              </button>
            </div>

            <div
              className={`sfd-preview-body sfd-protected-surface ${
                isScreenBlurred ? 'sfd-blurred' : ''
              }`}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
            >
              {previewDoc.isImage && previewDoc.url ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="sfd-preview-img"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : previewDoc.url ? (
                <iframe
                  src={pdfViewerUrl}
                  title={previewDoc.title}
                  className="sfd-preview-iframe"
                />
              ) : (
                <div className="sfd-preview-fallback">
                  <p className="sfd-doc-title">{previewDoc.fileName}</p>
                  <p className="sfd-doc-sub">Preview is unavailable.</p>
                </div>
              )}

              <div className="sfd-watermark-overlay" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span key={i} className="sfd-watermark-text">
                    {watermarkText}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}