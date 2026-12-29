import React, { useState } from 'react';
import './PlacementSupportPage.css';

const TRAINING_OPTIONS = [
  { key: 'aptitudeTraining', label: 'Aptitude Training' },
  { key: 'technicalTraining', label: 'Technical Training' },
  { key: 'softSkills', label: 'Soft Skills' },
  { key: 'interviewPreparation', label: 'Interview Preparation' },
  { key: 'resumeBuilding', label: 'Resume Building' },
  { key: 'careerCounseling', label: 'Career Counseling' },
  { key: 'otherSpecify', label: 'Other (Specify)' },
];

const POPULAR_COMPANIES = [
  { id: 'tcs', name: 'TCS', tag: 'tcs' },
  { id: 'infosys', name: 'Infosys', tag: 'infosys' },
  { id: 'wipro', name: 'Wipro', tag: 'wipro' },
  { id: 'accenture', name: 'Accenture', tag: 'accenture' },
  { id: 'hcl', name: 'HCL', tag: 'hcl' },
  { id: 'cognizant', name: 'Cognizant', tag: 'cognizant' },
  { id: 'zoho', name: 'Zoho', tag: 'zoho' },
  { id: 'microsoft', name: 'Microsoft', tag: 'microsoft' },
  { id: 'amazon', name: 'Amazon', tag: 'amazon' },
  { id: 'ibm', name: 'IBM', tag: 'ibm' },
];

const INITIAL_RECRUITERS = [
  { id: 'tcs', name: 'TCS', tag: 'tcs' },
  { id: 'infosys', name: 'Infosys', tag: 'infosys' },
  { id: 'wipro', name: 'Wipro', tag: 'wipro' },
  { id: 'accenture', name: 'Accenture', tag: 'accenture' },
  { id: 'hcl', name: 'HCL', tag: 'hcl' },
  { id: 'cognizant', name: 'Cognizant', tag: 'cognizant' },
];

const INITIAL_STATS = [
  {
    id: 1,
    academicYear: '2025-2026',
    studentsRegistered: 480,
    studentsPlaced: 442,
    placementRate: '92%',
    highestPackage: '44 LPA',
    averagePackage: '6.8 LPA',
  },
  {
    id: 2,
    academicYear: '2024-2025',
    studentsRegistered: 460,
    studentsPlaced: 403,
    placementRate: '87.6%',
    highestPackage: '36 LPA',
    averagePackage: '5.9 LPA',
  },
];

const DEFAULT_PLACEMENT_VALUES = {
  placementRate: '92',
  highestPackage: '44',
  averagePackage: '6.8',
  studentsPlacedLastYear: '442',
  hasPlacementCell: true,
  cellDescription:
    'Dedicated Training & Placement Cell conducting aptitude drills, coding bootcamps, mock interviews, and campus recruitment drives.',
};

const DEFAULT_YEAR_DRAFT = {
  year: '2025-2026',
  placementRate: '92%',
  highestPackage: '44 LPA',
  averagePackage: '6.8 LPA',
  studentsPlaced: '442',
  company: 'TCS',
  role: 'Software Engineer',
  packageLpa: '6.5 LPA',
  openings: '25',
  eligibility: 'B.E / B.Tech CSE, IT, ECE with 60% and no standing arrears',
};

const INITIAL_ACADEMIC_YEARS = [
  {
    year: '2025-2026',
    placementRate: '92%',
    highestPackage: '44 LPA',
    averagePackage: '6.8 LPA',
    studentsPlaced: '442',
    modifiedKeys: {},
    jobRequirements: [
      {
        id: 'jr-2526-1',
        company: 'TCS',
        role: 'Software Engineer',
        packageLpa: '6.5 LPA',
        openings: 25,
        eligibility: 'B.E / B.Tech CSE, IT, ECE with 60% and no standing arrears',
        modifiedKeys: {},
      },
    ],
    placedStudents: [
      {
        id: 'stu-2526-1',
        name: 'Arun Kumar',
        rollNo: '22CSE014',
        department: 'CSE',
        company: 'TCS',
        packageLpa: '6.5 LPA',
      },
      {
        id: 'stu-2526-2',
        name: 'Priya Dharshini',
        rollNo: '22ECE042',
        department: 'ECE',
        company: 'Infosys',
        packageLpa: '7.0 LPA',
      },
    ],
  },
  {
    year: '2024-2025',
    placementRate: '89%',
    highestPackage: '38 LPA',
    averagePackage: '6.2 LPA',
    studentsPlaced: '418',
    modifiedKeys: {},
    jobRequirements: [],
    placedStudents: [
      {
        id: 'stu-2425-1',
        name: 'Karthik Raja',
        rollNo: '21IT028',
        department: 'IT',
        company: 'Wipro',
        packageLpa: '6.0 LPA',
      },
    ],
  },
  {
    year: '2023-2024',
    placementRate: '87.6%',
    highestPackage: '36 LPA',
    averagePackage: '5.9 LPA',
    studentsPlaced: '403',
    modifiedKeys: {},
    jobRequirements: [],
    placedStudents: [
      {
        id: 'stu-2324-1',
        name: 'Divya Bharathi',
        rollNo: '20CSE055',
        department: 'CSE',
        company: 'Zoho',
        packageLpa: '8.4 LPA',
      },
    ],
  },
];

const CHANGED_FIELD_STYLE = {
  backgroundColor: '#eff6ff',
  borderColor: '#2563eb',
  color: '#1d4ed8',
  fontWeight: 700,
};

function renderCompanyCardLogo(companyName) {
  const key = (companyName || '').trim().toLowerCase();

  if (key === 'tcs') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="46" height="22" viewBox="0 0 60 28" fill="none">
          <defs>
            <linearGradient id="modalTcsGrad" x1="0" y1="0" x2="60" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f97316" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <text
            x="3"
            y="21"
            fill="url(#modalTcsGrad)"
            fontSize="21"
            fontWeight="900"
            fontFamily="Arial, sans-serif"
            letterSpacing="-1"
          >
            tcs
          </text>
        </svg>
        <span className="ps-card-logo-sub">TCS</span>
      </div>
    );
  }

  if (key === 'infosys') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="58" height="20" viewBox="0 0 84 26" fill="none">
          <text
            x="4"
            y="19"
            fill="#0284c7"
            fontSize="17"
            fontWeight="800"
            fontFamily="Arial, sans-serif"
            letterSpacing="-0.5"
          >
            Infosys
          </text>
        </svg>
        <span className="ps-card-logo-sub">Infosys</span>
      </div>
    );
  }

  if (key === 'wipro') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="54" height="28" viewBox="0 0 76 36" fill="none">
          <ellipse cx="38" cy="18" rx="34" ry="15" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M16 20c5-7 16-8 22-1.5 6 6.5 16 5.5 22-1.5" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 15.5c5.5-5 14.5-5 20 1.5 5.5 6.5 14.5 6.5 20 0" stroke="#2563eb" strokeWidth="1.8" strokeLinecap="round" />
          <text x="19" y="21.5" fill="#9d174d" fontSize="12" fontWeight="800" fontFamily="Arial, sans-serif">
            wipro
          </text>
        </svg>
      </div>
    );
  }

  if (key === 'accenture') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <path d="M6 5L23 14L6 23V18.2L15 14L6 9.8V5Z" fill="#a100ff" />
        </svg>
        <span className="ps-card-logo-brand-dark">accenture</span>
      </div>
    );
  }

  if (key === 'hcl') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <span className="ps-modal-hcl-pill">HCL</span>
      </div>
    );
  }

  if (key === 'cognizant') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <path d="M14 3L23.5 8.5V19.5L14 25L4.5 19.5V8.5L14 3Z" fill="#0033a0" />
          <path d="M18.5 10A5.5 5.5 0 1 0 18.5 18" stroke="#00b0ff" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="ps-card-logo-brand-dark">cognizant</span>
      </div>
    );
  }

  if (key === 'zoho') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="34" height="22" viewBox="0 0 46 28" fill="none">
          <rect x="2" y="4" width="9.5" height="20" rx="2" fill="#ef4444" />
          <rect x="13" y="4" width="9.5" height="20" rx="2" fill="#22c55e" />
          <rect x="24" y="4" width="9.5" height="20" rx="2" fill="#3b82f6" />
          <rect x="35" y="4" width="9" height="20" rx="2" fill="#f59e0b" />
        </svg>
        <span className="ps-card-logo-sub">Zoho</span>
      </div>
    );
  }

  if (key === 'microsoft') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24">
          <rect x="2" y="2" width="9" height="9" fill="#f25022" />
          <rect x="13" y="2" width="9" height="9" fill="#7fba00" />
          <rect x="2" y="13" width="9" height="9" fill="#00a4ef" />
          <rect x="13" y="13" width="9" height="9" fill="#ffb900" />
        </svg>
        <span className="ps-card-logo-brand-dark">Microsoft</span>
      </div>
    );
  }

  if (key === 'amazon') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <span className="ps-card-logo-brand-dark ps-amazon-text">amazon</span>
      </div>
    );
  }

  if (key === 'ibm') {
    return (
      <div className="ps-card-logo-wrap" aria-hidden="true">
        <span className="ps-card-logo-ibm">IBM</span>
      </div>
    );
  }

  const initial = (companyName || 'C').trim().charAt(0).toUpperCase();
  return (
    <div className="ps-card-logo-wrap" aria-hidden="true">
      <span className="ps-card-logo-fallback">{initial}</span>
      <span className="ps-card-logo-brand-dark">{companyName}</span>
    </div>
  );
}

function renderChipLogo(companyName) {
  const key = (companyName || '').trim().toLowerCase();

  if (key === 'tcs') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="24" height="15" viewBox="0 0 36 20" fill="none">
          <text x="1" y="15" fill="#db2777" fontSize="14.5" fontWeight="900" fontFamily="Arial, sans-serif">
            tcs
          </text>
        </svg>
      </span>
    );
  }

  if (key === 'infosys') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="34" height="14" viewBox="0 0 56 20" fill="none">
          <text x="0" y="15" fill="#0284c7" fontSize="13.5" fontWeight="800" fontFamily="Arial, sans-serif">
            Infosys
          </text>
        </svg>
      </span>
    );
  }

  if (key === 'wipro') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="32" height="16" viewBox="0 0 54 24" fill="none">
          <ellipse cx="27" cy="12" rx="25" ry="10.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="13" y="14.5" fill="#9d174d" fontSize="8.8" fontWeight="800" fontFamily="Arial, sans-serif">
            wipro
          </text>
        </svg>
      </span>
    );
  }

  if (key === 'accenture') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M5 4.5L19.5 12L5 19.5V15.3L12.6 12L5 8.7V4.5Z" fill="#a100ff" />
        </svg>
      </span>
    );
  }

  if (key === 'hcl') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <span className="ps-hcl-box">HCL</span>
      </span>
    );
  }

  if (key === 'cognizant') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
          <path d="M12 2.5L20.2 7.2V16.8L12 21.5L3.8 16.8V7.2L12 2.5Z" fill="#0033a0" />
          <path d="M15.8 8.6A4.6 4.6 0 1 0 15.8 15.4" stroke="#00b0ff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (key === 'zoho') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="18" height="15" viewBox="0 0 28 20" fill="none">
          <rect x="1" y="3" width="6.5" height="14" rx="1.5" fill="#ef4444" />
          <rect x="8.5" y="3" width="6.5" height="14" rx="1.5" fill="#22c55e" />
          <rect x="16" y="3" width="5.5" height="14" rx="1.5" fill="#3b82f6" />
          <rect x="22" y="3" width="5" height="14" rx="1.5" fill="#f59e0b" />
        </svg>
      </span>
    );
  }

  if (key === 'microsoft') {
    return (
      <span className="ps-mark" aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 20 20">
          <rect x="1" y="1" width="8" height="8" fill="#f25022" />
          <rect x="11" y="1" width="8" height="8" fill="#7fba00" />
          <rect x="1" y="11" width="8" height="8" fill="#00a4ef" />
          <rect x="11" y="11" width="8" height="8" fill="#ffb900" />
        </svg>
      </span>
    );
  }

  const initial = (companyName || 'C').trim().charAt(0).toUpperCase();
  return (
    <span className="ps-mark ps-mark-custom" aria-hidden="true">
      {initial}
    </span>
  );
}

export default function PlacementSupportPage({
  placementData,
  onPlacementChange,
  onSave,
  onBack,
  onNext,
}) {
  const [placementRate, setPlacementRate] = useState(
    placementData?.placementRate ?? DEFAULT_PLACEMENT_VALUES.placementRate
  );
  const [highestPackage, setHighestPackage] = useState(
    placementData?.highestPackage ?? DEFAULT_PLACEMENT_VALUES.highestPackage
  );
  const [averagePackage, setAveragePackage] = useState(
    placementData?.averagePackage ?? DEFAULT_PLACEMENT_VALUES.averagePackage
  );
  const [studentsPlacedLastYear, setStudentsPlacedLastYear] = useState(
    placementData?.studentsPlacedLastYear ??
      DEFAULT_PLACEMENT_VALUES.studentsPlacedLastYear
  );
  const [hasPlacementCell, setHasPlacementCell] = useState(
    placementData?.hasPlacementCell ?? DEFAULT_PLACEMENT_VALUES.hasPlacementCell
  );

  const [cellDescription, setCellDescription] = useState(
    placementData?.cellDescription ?? DEFAULT_PLACEMENT_VALUES.cellDescription
  );

  // Tracks ONLY fields modified & saved by the user so they show in a distinct color
  const [savedModifiedFields, setSavedModifiedFields] = useState(
    placementData?.savedModifiedFields || {}
  );

  const [training, setTraining] = useState({
    aptitudeTraining: true,
    technicalTraining: true,
    softSkills: true,
    interviewPreparation: false,
    resumeBuilding: false,
    careerCounseling: false,
    otherSpecify: false,
    ...(placementData?.training || {}),
  });

  const [recruiters, setRecruiters] = useState(
    placementData?.recruiters || INITIAL_RECRUITERS
  );

  const [showRecruiterModal, setShowRecruiterModal] = useState(false);
  const [modalTab, setModalTab] = useState('popular');
  const [companySearch, setCompanySearch] = useState('');
  const [modalSelectedCompanies, setModalSelectedCompanies] = useState([
    { id: 'tcs', name: 'TCS', tag: 'tcs' },
    { id: 'infosys', name: 'Infosys', tag: 'infosys' },
  ]);
  const [customCompanyName, setCustomCompanyName] = useState('');

  const [statsList, setStatsList] = useState(
    placementData?.placementStats || INITIAL_STATS
  );
  const [showYearForm, setShowYearForm] = useState(false);
  const [editingStatId, setEditingStatId] = useState(null);
  const [statForm, setStatForm] = useState({
    academicYear: '',
    studentsRegistered: '',
    studentsPlaced: '',
    placementRate: '',
    highestPackage: '',
    averagePackage: '',
  });

  const [academicYears, setAcademicYears] = useState(
    placementData?.academicYears?.length
      ? placementData.academicYears
      : INITIAL_ACADEMIC_YEARS
  );
  const [selectedYear, setSelectedYear] = useState(
    placementData?.selectedYear || '2025-2026'
  );
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [yearDraft, setYearDraft] = useState({ ...DEFAULT_YEAR_DRAFT });
  const [savedBanner, setSavedBanner] = useState(false);

  const activeYearRecord = selectedYear
    ? academicYears.find((y) => y.year === selectedYear) || null
    : null;

  const computeModifiedFlags = () => ({
    placementRate:
      String(placementRate) !== String(DEFAULT_PLACEMENT_VALUES.placementRate),
    highestPackage:
      String(highestPackage) !== String(DEFAULT_PLACEMENT_VALUES.highestPackage),
    averagePackage:
      String(averagePackage) !== String(DEFAULT_PLACEMENT_VALUES.averagePackage),
    studentsPlacedLastYear:
      String(studentsPlacedLastYear) !==
      String(DEFAULT_PLACEMENT_VALUES.studentsPlacedLastYear),
    hasPlacementCell:
      Boolean(hasPlacementCell) !==
      Boolean(DEFAULT_PLACEMENT_VALUES.hasPlacementCell),
    cellDescription:
      String(cellDescription) !== String(DEFAULT_PLACEMENT_VALUES.cellDescription),
  });

  const buildPayload = (overrides = {}) => ({
    placementRate,
    highestPackage,
    averagePackage,
    studentsPlacedLastYear,
    hasPlacementCell,
    cellDescription,
    savedModifiedFields,
    training,
    recruiters,
    placementStats: statsList,
    academicYears,
    selectedYear,
    ...overrides,
  });

  const syncPlacementState = (overrides = {}) => {
    if (typeof onPlacementChange === 'function') {
      onPlacementChange(buildPayload(overrides));
    }
  };

  const handleSaveClick = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const nextModified = computeModifiedFlags();
    setSavedModifiedFields(nextModified);
    const payload = buildPayload({ savedModifiedFields: nextModified });
    syncPlacementState(payload);
    if (typeof onSave === 'function') {
      onSave(payload);
    }
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const openRecruiterModal = () => {
    setModalTab('popular');
    setCompanySearch('');
    setCustomCompanyName('');
    setModalSelectedCompanies(recruiters.slice(0, 2).length ? recruiters.slice(0, 2) : []);
    setShowRecruiterModal(true);
  };

  const togglePopularCompany = (company) => {
    setModalSelectedCompanies((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === company.name.toLowerCase());
      if (exists) {
        return prev.filter((c) => c.name.toLowerCase() !== company.name.toLowerCase());
      }
      return [...prev, company];
    });
  };

  const removeModalSelectedCompany = (name) => {
    setModalSelectedCompanies((prev) =>
      prev.filter((c) => c.name.toLowerCase() !== name.toLowerCase())
    );
  };

  const handleAddCustomCompanyToSelection = (e) => {
    e.preventDefault();
    const clean = customCompanyName.trim();
    if (!clean) return;
    const exists = modalSelectedCompanies.some(
      (c) => c.name.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      setModalSelectedCompanies((prev) => [
        ...prev,
        {
          id: `${clean.toLowerCase()}-${Date.now()}`,
          name: clean,
          tag: clean.toLowerCase(),
        },
      ]);
    }
    setCustomCompanyName('');
    setModalTab('popular');
  };

  const handleConfirmAddRecruiters = () => {
    if (modalSelectedCompanies.length > 0) {
      const merged = [...recruiters];
      modalSelectedCompanies.forEach((comp) => {
        const already = merged.some(
          (r) => r.name.toLowerCase() === comp.name.toLowerCase()
        );
        if (!already) {
          merged.push({
            id: comp.id || `${comp.name.toLowerCase()}-${Date.now()}`,
            name: comp.name,
            tag: comp.tag || comp.name.toLowerCase(),
          });
        }
      });
      setRecruiters(merged);
      syncPlacementState({ recruiters: merged });
    }
    setShowRecruiterModal(false);
  };

  const handleRemoveRecruiter = (id) => {
    const nextRecruiters = recruiters.filter((r) => r.id !== id);
    setRecruiters(nextRecruiters);
    syncPlacementState({ recruiters: nextRecruiters });
  };

  const filteredPopularCompanies = POPULAR_COMPANIES.filter((c) =>
    c.name.toLowerCase().includes(companySearch.trim().toLowerCase())
  );

  const handleYearPillClick = (yearStr) => {
    const nextSelected = selectedYear === yearStr ? null : yearStr;
    setSelectedYear(nextSelected);
    syncPlacementState({ selectedYear: nextSelected });
  };

  const handleOpenAddYearModal = () => {
    setYearDraft({ ...DEFAULT_YEAR_DRAFT });
    setShowAddYearModal(true);
  };

  const handleSaveAcademicYear = (e) => {
    e.preventDefault();
    const cleanYear = yearDraft.year.trim();
    if (!cleanYear) return;

    const modifiedKeys = {};
    Object.keys(DEFAULT_YEAR_DRAFT).forEach((k) => {
      if (String(yearDraft[k]) !== String(DEFAULT_YEAR_DRAFT[k])) {
        modifiedKeys[k] = true;
      }
    });

    const newJobReq =
      yearDraft.company.trim() ||
      yearDraft.role.trim() ||
      yearDraft.packageLpa.trim() ||
      yearDraft.openings ||
      yearDraft.eligibility.trim()
        ? [
            {
              id: `jr-${cleanYear}-${Date.now()}`,
              company: yearDraft.company.trim() || '-',
              role: yearDraft.role.trim() || '-',
              packageLpa: yearDraft.packageLpa.trim() || '-',
              openings: yearDraft.openings ? Number(yearDraft.openings) : 0,
              eligibility: yearDraft.eligibility.trim() || '-',
              modifiedKeys,
            },
          ]
        : [];

    const existingIdx = academicYears.findIndex((item) => item.year === cleanYear);
    const record = {
      year: cleanYear,
      placementRate: yearDraft.placementRate.trim() || '-',
      highestPackage: yearDraft.highestPackage.trim() || '-',
      averagePackage: yearDraft.averagePackage.trim() || '-',
      studentsPlaced: yearDraft.studentsPlaced.trim() || '-',
      modifiedKeys,
      jobRequirements:
        existingIdx >= 0
          ? [...newJobReq, ...academicYears[existingIdx].jobRequirements]
          : newJobReq,
      placedStudents:
        existingIdx >= 0 ? academicYears[existingIdx].placedStudents || [] : [],
    };

    const nextYears =
      existingIdx >= 0
        ? academicYears.map((item, idx) => (idx === existingIdx ? record : item))
        : [...academicYears, record];

    setAcademicYears(nextYears);
    setSelectedYear(cleanYear);
    setShowAddYearModal(false);
    setYearDraft({ ...DEFAULT_YEAR_DRAFT });
    syncPlacementState({ academicYears: nextYears, selectedYear: cleanYear });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleTrainingToggle = (key) => {
    const nextTraining = { ...training, [key]: !training[key] };
    setTraining(nextTraining);
    syncPlacementState({ training: nextTraining });
  };

  const openAddYearModal = () => {
    setEditingStatId(null);
    setStatForm({
      academicYear: '',
      studentsRegistered: '',
      studentsPlaced: '',
      placementRate: '',
      highestPackage: '',
      averagePackage: '',
    });
    setShowYearForm(true);
  };

  const handleEditStat = (row) => {
    setEditingStatId(row.id);
    setStatForm({
      academicYear: String(row.academicYear || ''),
      studentsRegistered: String(row.studentsRegistered || ''),
      studentsPlaced: String(row.studentsPlaced || ''),
      placementRate: String(row.placementRate || ''),
      highestPackage: String(row.highestPackage || ''),
      averagePackage: String(row.averagePackage || ''),
    });
    setShowYearForm(true);
  };

  const handleSaveStatRow = (e) => {
    e.preventDefault();
    if (!statForm.academicYear.trim()) return;

    const normalizedRow = {
      id: editingStatId ?? Date.now(),
      academicYear: statForm.academicYear.trim(),
      studentsRegistered: Number(statForm.studentsRegistered) || 0,
      studentsPlaced: Number(statForm.studentsPlaced) || 0,
      placementRate: statForm.placementRate.trim() || '0%',
      highestPackage: statForm.highestPackage.trim() || '-',
      averagePackage: statForm.averagePackage.trim() || '-',
    };

    const nextStats =
      editingStatId !== null
        ? statsList.map((item) => (item.id === editingStatId ? normalizedRow : item))
        : [normalizedRow, ...statsList];

    setStatsList(nextStats);
    syncPlacementState({ placementStats: nextStats });
    setShowYearForm(false);
    setEditingStatId(null);
  };

  const handleDeleteStat = (id) => {
    const nextStats = statsList.filter((item) => item.id !== id);
    setStatsList(nextStats);
    syncPlacementState({ placementStats: nextStats });
  };

  const handleNextStep = () => {
    syncPlacementState();
    if (typeof onNext === 'function') {
      onNext();
    }
  };

  return (
    <div className="ps-container">
      {/* Section Intro + Academic Year Pills */}
      <div className="ps-section-intro-bar">
        <div className="ps-section-intro">
          <div className="ps-section-icon">💼</div>
          <div>
            <h2 className="ps-section-title">Placement Support</h2>
            <p className="ps-section-sub">
              Add placement details, career support and recruitment information.
            </p>
          </div>
        </div>

        <div className="ps-year-actions">
          {academicYears.map((item) => (
            <button
              key={item.year}
              type="button"
              onClick={() => handleYearPillClick(item.year)}
              className={`ps-year-pill-btn ${selectedYear === item.year ? 'active' : ''}`}
            >
              {item.year}
            </button>
          ))}

          <button
            type="button"
            onClick={handleOpenAddYearModal}
            className="ps-short-add-year-btn"
          >
            + Add Academic Year
          </button>
        </div>
      </div>

      {/* Selected Year Placement, Job Requirements & Placed Students List */}
      {activeYearRecord && (
        <section className="ps-year-detail-card">
          <div className="ps-year-detail-head">
            <h3 className="ps-year-detail-title">
              Academic Year {activeYearRecord.year} — Placement &amp; Job Requirements
            </h3>
            <button
              type="button"
              onClick={() => setSelectedYear(null)}
              className="ps-year-close-btn"
            >
              Close
            </button>
          </div>

          <div className="ps-year-metrics-row">
            <div
              className="ps-year-metric-box"
              style={
                activeYearRecord.modifiedKeys?.placementRate
                  ? CHANGED_FIELD_STYLE
                  : undefined
              }
            >
              <span>Placement Rate</span>
              <strong>{activeYearRecord.placementRate}</strong>
            </div>
            <div
              className="ps-year-metric-box"
              style={
                activeYearRecord.modifiedKeys?.highestPackage
                  ? CHANGED_FIELD_STYLE
                  : undefined
              }
            >
              <span>Highest Package</span>
              <strong>{activeYearRecord.highestPackage}</strong>
            </div>
            <div
              className="ps-year-metric-box"
              style={
                activeYearRecord.modifiedKeys?.averagePackage
                  ? CHANGED_FIELD_STYLE
                  : undefined
              }
            >
              <span>Average Package</span>
              <strong>{activeYearRecord.averagePackage}</strong>
            </div>
            <div
              className="ps-year-metric-box"
              style={
                activeYearRecord.modifiedKeys?.studentsPlaced
                  ? CHANGED_FIELD_STYLE
                  : undefined
              }
            >
              <span>Students Placed</span>
              <strong>{activeYearRecord.studentsPlaced}</strong>
            </div>
          </div>

          {activeYearRecord.jobRequirements.length > 0 && (
            <div className="ps-jobs-grid">
              {activeYearRecord.jobRequirements.map((job) => (
                <div key={job.id} className="ps-job-card">
                  <div className="ps-job-card-top">
                    <span
                      className="ps-job-company"
                      style={
                        job.modifiedKeys?.company ? CHANGED_FIELD_STYLE : undefined
                      }
                    >
                      {job.company}
                    </span>
                    <span
                      className="ps-job-ctc"
                      style={
                        job.modifiedKeys?.packageLpa ? CHANGED_FIELD_STYLE : undefined
                      }
                    >
                      {job.packageLpa}
                    </span>
                  </div>
                  <p
                    className="ps-job-role"
                    style={
                      job.modifiedKeys?.role ? CHANGED_FIELD_STYLE : undefined
                    }
                  >
                    {job.role}
                  </p>
                  <p className="ps-job-meta">
                    Openings:{' '}
                    <strong
                      style={
                        job.modifiedKeys?.openings ? CHANGED_FIELD_STYLE : undefined
                      }
                    >
                      {job.openings}
                    </strong>{' '}
                    •{' '}
                    <span
                      style={
                        job.modifiedKeys?.eligibility
                          ? CHANGED_FIELD_STYLE
                          : undefined
                      }
                    >
                      {job.eligibility}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Placed Students List for Selected Academic Year */}
          <div style={{ marginTop: 16 }}>
            <h4 className="ps-year-detail-title" style={{ fontSize: 14, marginBottom: 8 }}>
              Placed Students — {activeYearRecord.year} (
              {(activeYearRecord.placedStudents || []).length})
            </h4>

            {(activeYearRecord.placedStudents || []).length > 0 ? (
              <div className="ps-stats-scroll">
                <table className="ps-stats-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Roll No</th>
                      <th>Department</th>
                      <th>Company</th>
                      <th>Package</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeYearRecord.placedStudents.map((stu, idx) => (
                      <tr key={stu.id || idx}>
                        <td>{idx + 1}</td>
                        <td className="ps-td-bold">{stu.name}</td>
                        <td>{stu.rollNo}</td>
                        <td>{stu.department}</td>
                        <td>{stu.company}</td>
                        <td className="ps-td-rate">{stu.packageLpa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: '#64748b', margin: 0 }}>
                No placed students added for {activeYearRecord.year} yet.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Top 2-Column Row */}
      <div className="ps-top-grid">
        <section className="ps-card">
          <h3 className="ps-card-heading">
            <span className="ps-heading-icon">📊</span>
            <span>Placement Overview</span>
          </h3>

          <div className="ps-overview-rows">
            <div className="ps-inline-field">
              <label className="ps-inline-label">
                Placement Rate <span className="ps-req">*</span>
              </label>
              <div className="ps-unit-input-wrap">
                <input
                  type="text"
                  value={placementRate}
                  onChange={(e) => setPlacementRate(e.target.value)}
                  placeholder="e.g. 92"
                  className="ps-input ps-unit-input"
                  style={
                    savedModifiedFields.placementRate
                      ? CHANGED_FIELD_STYLE
                      : undefined
                  }
                />
                <span className="ps-unit-suffix">%</span>
              </div>
            </div>

            <div className="ps-inline-field">
              <label className="ps-inline-label">
                Highest Package <span className="ps-req">*</span>
              </label>
              <div className="ps-unit-input-wrap">
                <input
                  type="text"
                  value={highestPackage}
                  onChange={(e) => setHighestPackage(e.target.value)}
                  placeholder="e.g. 44"
                  className="ps-input ps-unit-input"
                  style={
                    savedModifiedFields.highestPackage
                      ? CHANGED_FIELD_STYLE
                      : undefined
                  }
                />
                <span className="ps-unit-suffix">LPA</span>
              </div>
            </div>

            <div className="ps-inline-field">
              <label className="ps-inline-label">
                Average Package <span className="ps-req">*</span>
              </label>
              <div className="ps-unit-input-wrap">
                <input
                  type="text"
                  value={averagePackage}
                  onChange={(e) => setAveragePackage(e.target.value)}
                  placeholder="e.g. 6.5"
                  className="ps-input ps-unit-input"
                  style={
                    savedModifiedFields.averagePackage
                      ? CHANGED_FIELD_STYLE
                      : undefined
                  }
                />
                <span className="ps-unit-suffix">LPA</span>
              </div>
            </div>

            <div className="ps-inline-field">
              <label className="ps-inline-label">Students Placed (Last Year)</label>
              <input
                type="text"
                value={studentsPlacedLastYear}
                onChange={(e) => setStudentsPlacedLastYear(e.target.value)}
                placeholder="e.g. 420"
                className="ps-input"
                style={
                  savedModifiedFields.studentsPlacedLastYear
                    ? CHANGED_FIELD_STYLE
                    : undefined
                }
              />
            </div>

            <div className="ps-inline-field">
              <label className="ps-inline-label">Placement Cell</label>
              <div
                className="ps-radio-row"
                style={
                  savedModifiedFields.hasPlacementCell
                    ? CHANGED_FIELD_STYLE
                    : undefined
                }
              >
                <label className="ps-radio-label">
                  <input
                    type="radio"
                    name="placementCell"
                    checked={hasPlacementCell === true}
                    onChange={() => setHasPlacementCell(true)}
                  />
                  <span>Yes</span>
                </label>
                <label className="ps-radio-label">
                  <input
                    type="radio"
                    name="placementCell"
                    checked={hasPlacementCell === false}
                    onChange={() => setHasPlacementCell(false)}
                  />
                  <span>No</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="ps-card">
          <h3 className="ps-card-heading">
            <span className="ps-heading-icon">🎯</span>
            <span>Placement Details</span>
          </h3>

          <div className="ps-field">
            <label className="ps-label">
              Placement Cell Description <span className="ps-req">*</span>
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={cellDescription}
              onChange={(e) => setCellDescription(e.target.value)}
              placeholder="Describe your placement cell, training, and support activities..."
              className="ps-textarea"
              style={
                savedModifiedFields.cellDescription
                  ? CHANGED_FIELD_STYLE
                  : undefined
              }
            />
            <span className="ps-char-count">{cellDescription.length} / 500</span>
          </div>

          <div className="ps-training-block">
            <p className="ps-training-title">Training &amp; Skill Development</p>
            <div className="ps-training-grid">
              {TRAINING_OPTIONS.map((opt) => (
                <label key={opt.key} className="ps-check-item">
                  <input
                    type="checkbox"
                    checked={Boolean(training[opt.key])}
                    onChange={() => handleTrainingToggle(opt.key)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Row */}
      <div className="ps-bottom-grid">
        <section className="ps-card">
          <h3 className="ps-card-heading">
            <span className="ps-heading-icon">🏢</span>
            <span>Top Recruiters</span>
          </h3>

          <div className="ps-recruiter-add-row">
            <input
              type="text"
              readOnly
              onClick={openRecruiterModal}
              placeholder="Enter company name (e.g. TCS, Infosys)"
              className="ps-input ps-recruiter-trigger-input"
            />
            <button
              type="button"
              onClick={openRecruiterModal}
              className="ps-add-btn"
            >
              <span>+ Add</span>
            </button>
          </div>

          <div className="ps-recruiters-wrap">
            {recruiters.map((rec) => (
              <span key={rec.id} className="ps-recruiter-chip">
                {renderChipLogo(rec.name)}
                <span className={`ps-recruiter-brand brand-${rec.tag}`}>
                  {rec.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveRecruiter(rec.id)}
                  className="ps-chip-remove"
                  aria-label={`Remove ${rec.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>

        <section className="ps-card">
          <h3 className="ps-card-heading">
            <span className="ps-heading-icon">📈</span>
            <span>Placement Statistics (Optional)</span>
          </h3>

          <div className="ps-stats-scroll">
            <table className="ps-stats-table">
              <thead>
                <tr>
                  <th>Academic Year</th>
                  <th>Students Registered</th>
                  <th>Students Placed</th>
                  <th>Placement Rate</th>
                  <th>Highest Package</th>
                  <th>Average Package</th>
                  <th className="ps-th-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {statsList.map((row) => (
                  <tr key={row.id}>
                    <td className="ps-td-bold">{row.academicYear}</td>
                    <td>{row.studentsRegistered}</td>
                    <td>{row.studentsPlaced}</td>
                    <td className="ps-td-rate">{row.placementRate}</td>
                    <td>{row.highestPackage}</td>
                    <td>{row.averagePackage}</td>
                    <td className="ps-td-right">
                      <button
                        type="button"
                        onClick={() => handleEditStat(row)}
                        title="Edit Year Data"
                        className="ps-row-btn edit"
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStat(row.id)}
                        title="Delete Year Data"
                        className="ps-row-btn delete"
                      >
                        🗑
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ps-add-year-wrap">
            <button
              type="button"
              onClick={openAddYearModal}
              className="ps-add-year-btn"
            >
              <span>+ Add Year Data</span>
            </button>
          </div>
        </section>
      </div>

      {/* Same-Page Save Confirmation */}
      {savedBanner && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            backgroundColor: '#dcfce7',
            color: '#15803d',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Placement details saved! Staying on this page.
        </div>
      )}

      {/* Bottom Wizard Navigation: <- Back | Save, Next -> */}
      <div className="ps-footer-nav">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : null)}
          className="ps-btn-back"
        >
          <span>← Back</span>
        </button>

        <div className="ps-footer-right">
          <button
            type="button"
            onClick={handleSaveClick}
            className="ps-btn-save"
          >
            Save
          </button>

          <button
            type="button"
            onClick={handleNextStep}
            className="ps-btn-next"
          >
            <span>Next</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* ADD TOP RECRUITER MODAL */}
      {showRecruiterModal && (
        <div
          className="ps-modal-backdrop"
          onClick={() => setShowRecruiterModal(false)}
        >
          <div
            className="ps-recruiter-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ps-recruiter-modal-top">
              <div className="ps-recruiter-modal-title-wrap">
                <div className="ps-recruiter-modal-icon">💼</div>
                <div>
                  <h3 className="ps-recruiter-modal-title">Add Top Recruiter</h3>
                  <p className="ps-recruiter-modal-sub">
                    Add a company that recruits from this college.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRecruiterModal(false)}
                className="ps-modal-close"
                aria-label="Close Modal"
              >
                ✕
              </button>
            </div>

            <div className="ps-rm-tabs">
              <button
                type="button"
                onClick={() => setModalTab('popular')}
                className={`ps-rm-tab ${modalTab === 'popular' ? 'active' : ''}`}
              >
                <span>⋮⋮</span>
                <span>Select from Popular Companies</span>
              </button>

              <button
                type="button"
                onClick={() => setModalTab('custom')}
                className={`ps-rm-tab ${modalTab === 'custom' ? 'active' : ''}`}
              >
                <span>✎</span>
                <span>Add Custom Company</span>
              </button>
            </div>

            {modalTab === 'popular' ? (
              <>
                <div className="ps-rm-search-box">
                  <span className="ps-rm-search-icon">🔍</span>
                  <input
                    type="text"
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                    placeholder="Search company (e.g., TCS, Infosys, Wipro...)"
                    className="ps-rm-search-input"
                  />
                </div>

                <div className="ps-rm-companies-grid">
                  {filteredPopularCompanies.map((comp) => {
                    const isChecked = modalSelectedCompanies.some(
                      (item) => item.name.toLowerCase() === comp.name.toLowerCase()
                    );
                    return (
                      <div
                        key={comp.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => togglePopularCompany(comp)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            togglePopularCompany(comp);
                          }
                        }}
                        className={`ps-rm-company-card ${isChecked ? 'selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="ps-rm-card-checkbox"
                          aria-label={comp.name}
                        />
                        {renderCompanyCardLogo(comp.name)}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <form
                onSubmit={handleAddCustomCompanyToSelection}
                className="ps-rm-custom-form"
              >
                <label className="ps-label">Custom Company Name *</label>
                <div className="ps-rm-custom-row">
                  <input
                    type="text"
                    value={customCompanyName}
                    onChange={(e) => setCustomCompanyName(e.target.value)}
                    placeholder="Enter company name (e.g., Freshworks, Capgemini)"
                    className="ps-input"
                  />
                  <button type="submit" className="ps-add-btn">
                    + Select
                  </button>
                </div>
              </form>
            )}

            <div className="ps-rm-selected-section">
              <p className="ps-rm-selected-label">
                Selected Companies ({modalSelectedCompanies.length})
              </p>
              <div className="ps-rm-selected-chips">
                {modalSelectedCompanies.map((item) => (
                  <span key={item.name} className="ps-rm-selected-chip">
                    {renderChipLogo(item.name)}
                    <span>{item.name}</span>
                    <button
                      type="button"
                      onClick={() => removeModalSelectedCompany(item.name)}
                      className="ps-rm-chip-x"
                      aria-label={`Remove ${item.name}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="ps-rm-footer">
              <button
                type="button"
                onClick={() => setShowRecruiterModal(false)}
                className="ps-btn-cancel"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddRecruiters}
                className="ps-rm-submit-btn"
              >
                <span>+ Add Recruiter</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Year Data Modal */}
      {showYearForm && (
        <div
          className="ps-modal-backdrop"
          onClick={() => setShowYearForm(false)}
        >
          <div className="ps-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ps-modal-head">
              <h4 className="ps-modal-title">
                {editingStatId !== null ? 'Edit Year Data' : 'Add Year Data'}
              </h4>
              <button
                type="button"
                onClick={() => setShowYearForm(false)}
                className="ps-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStatRow} className="ps-modal-form">
              <div className="ps-modal-grid">
                <div className="ps-field">
                  <label className="ps-label">Academic Year *</label>
                  <input
                    type="text"
                    required
                    value={statForm.academicYear}
                    onChange={(e) =>
                      setStatForm({ ...statForm, academicYear: e.target.value })
                    }
                    placeholder="e.g. 2025-2026"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Students Registered</label>
                  <input
                    type="number"
                    value={statForm.studentsRegistered}
                    onChange={(e) =>
                      setStatForm({ ...statForm, studentsRegistered: e.target.value })
                    }
                    placeholder="e.g. 480"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Students Placed</label>
                  <input
                    type="number"
                    value={statForm.studentsPlaced}
                    onChange={(e) =>
                      setStatForm({ ...statForm, studentsPlaced: e.target.value })
                    }
                    placeholder="e.g. 442"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Placement Rate</label>
                  <input
                    type="text"
                    value={statForm.placementRate}
                    onChange={(e) =>
                      setStatForm({ ...statForm, placementRate: e.target.value })
                    }
                    placeholder="e.g. 92%"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Highest Package</label>
                  <input
                    type="text"
                    value={statForm.highestPackage}
                    onChange={(e) =>
                      setStatForm({ ...statForm, highestPackage: e.target.value })
                    }
                    placeholder="e.g. 44 LPA"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Average Package</label>
                  <input
                    type="text"
                    value={statForm.averagePackage}
                    onChange={(e) =>
                      setStatForm({ ...statForm, averagePackage: e.target.value })
                    }
                    placeholder="e.g. 6.8 LPA"
                    className="ps-input"
                  />
                </div>
              </div>

              <div className="ps-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowYearForm(false)}
                  className="ps-btn-cancel"
                >
                  Cancel
                </button>
                <button type="submit" className="ps-add-btn">
                  Save Year Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User-Filled Academic Year + Job Requirements Modal */}
      {showAddYearModal && (
        <div
          className="ps-modal-backdrop"
          onClick={() => setShowAddYearModal(false)}
        >
          <div className="ps-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ps-modal-head">
              <h4 className="ps-modal-title">Add Academic Year &amp; Job Requirements</h4>
              <button
                type="button"
                onClick={() => setShowAddYearModal(false)}
                className="ps-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAcademicYear} className="ps-modal-form">
              <div className="ps-modal-grid">
                <div className="ps-field">
                  <label className="ps-label">Academic Year (Past / Future) *</label>
                  <input
                    type="text"
                    required
                    value={yearDraft.year}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, year: e.target.value })
                    }
                    placeholder="e.g. 2023-2024 or 2026-2027"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Placement Rate</label>
                  <input
                    type="text"
                    value={yearDraft.placementRate}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, placementRate: e.target.value })
                    }
                    placeholder="Enter placement rate"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Highest Package</label>
                  <input
                    type="text"
                    value={yearDraft.highestPackage}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, highestPackage: e.target.value })
                    }
                    placeholder="Enter highest package"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Average Package</label>
                  <input
                    type="text"
                    value={yearDraft.averagePackage}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, averagePackage: e.target.value })
                    }
                    placeholder="Enter average package"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Students Placed</label>
                  <input
                    type="text"
                    value={yearDraft.studentsPlaced}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, studentsPlaced: e.target.value })
                    }
                    placeholder="Enter students placed"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Company Name</label>
                  <input
                    type="text"
                    value={yearDraft.company}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, company: e.target.value })
                    }
                    placeholder="Enter company name"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Job Role</label>
                  <input
                    type="text"
                    value={yearDraft.role}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, role: e.target.value })
                    }
                    placeholder="Enter job role"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Package / CTC</label>
                  <input
                    type="text"
                    value={yearDraft.packageLpa}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, packageLpa: e.target.value })
                    }
                    placeholder="Enter package"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Openings</label>
                  <input
                    type="number"
                    value={yearDraft.openings}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, openings: e.target.value })
                    }
                    placeholder="Enter openings count"
                    className="ps-input"
                  />
                </div>

                <div className="ps-field">
                  <label className="ps-label">Job Requirements / Eligibility</label>
                  <input
                    type="text"
                    value={yearDraft.eligibility}
                    onChange={(e) =>
                      setYearDraft({ ...yearDraft, eligibility: e.target.value })
                    }
                    placeholder="Enter skills / eligibility"
                    className="ps-input"
                  />
                </div>
              </div>

              <div className="ps-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAddYearModal(false)}
                  className="ps-btn-cancel"
                >
                  Cancel
                </button>
                <button type="submit" className="ps-add-btn">
                  Save Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}