import React from 'react';
import './DocumentsSection.css';

export default function DocumentsSection({
  documents = [],
  uploadedDocsCount = 0,
  isDocumentsComplete,
  getEducationLabelById,
  onOpenEdit,
}) {
  const handleHeaderKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenEdit('documents');
    }
  };

  return (
    <section className="sp-detail-card sp-documents-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('documents')}
        role="button"
        tabIndex={0}
        onKeyDown={handleHeaderKeyDown}
      >
        <div className="sp-card-title-group">
          <div>
            <h3 className="sp-card-title">4. Documents</h3>
            <p className="sp-card-sub">
              Upload original certificates and marksheets and link them to education records.
            </p>
          </div>
        </div>
        <div className="sp-card-status-right">
          <span className={`sp-status-pill ${isDocumentsComplete ? 'pill-green' : 'pill-red'}`}>
            {isDocumentsComplete ? `✓ ${uploadedDocsCount} Uploaded` : '! Incomplete'}
          </span>
          <span className="sp-chevron">›</span>
        </div>
      </div>

      <div className="sp-docs-grid-4">
        {documents.map((doc) => {
          const isUploaded = doc.status === 'Uploaded';
          const linkedLabel = getEducationLabelById?.(doc.linkedEducationId);
          return (
            <div
              key={doc.id}
              className="sp-doc-item"
              onClick={() => onOpenEdit('documents')}
            >
              <div className="sp-doc-info">
                <div className="sp-doc-name">{doc.label}</div>
                <span className={`sp-doc-badge ${isUploaded ? 'badge-up' : 'badge-miss'}`}>
                  {doc.status}
                </span>
                {linkedLabel && (
                  <div className="sp-doc-linked-tag">Linked: {linkedLabel}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}