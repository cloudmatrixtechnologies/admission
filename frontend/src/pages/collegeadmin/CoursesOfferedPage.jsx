import React, { useState, useRef, useEffect } from 'react';
import './CoursesOfferedPage.css';
import { courseApi } from '../../services/courseApi';

const DEFAULT_COURSE_DESCRIPTION =
  'Core syllabus covering fundamentals, laboratory practicals, hands-on projects, and industry-oriented curriculum.';

const INITIAL_ACADEMIC_YEARS = [
  {
    year: '2025-2026',
    placementRate: '92%',
    highestPackage: '44 LPA',
    averagePackage: '6.8 LPA',
    studentsPlaced: '442',
    jobRequirements: [
      {
        id: 'jr-2526',
        company: 'TCS',
        role: 'Software Engineer',
        packageLpa: '6.5 LPA',
        openings: 25,
        eligibility: 'B.E / B.Tech CSE, IT, ECE with 60%',
      },
    ],
    placedStudents: [
      {
        id: 'ps-2526-1',
        name: 'Arun Kumar',
        rollNo: '22CSE014',
        department: 'CSE',
        company: 'TCS',
        packageLpa: '6.5 LPA',
      },
    ],
  },
  {
    year: '2024-2025',
    placementRate: '89%',
    highestPackage: '38 LPA',
    averagePackage: '6.2 LPA',
    studentsPlaced: '418',
    jobRequirements: [],
    placedStudents: [
      {
        id: 'ps-2425-1',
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
    jobRequirements: [],
    placedStudents: [
      {
        id: 'ps-2324-1',
        name: 'Divya Bharathi',
        rollNo: '20CSE055',
        department: 'CSE',
        company: 'Zoho',
        packageLpa: '8.4 LPA',
      },
    ],
  },
];

const DEPARTMENT_PRESETS = {
  'B.E': {
    degree: 'B.E',
    courseName: 'Computer Science and Engineering',
    duration: '4 Years',
    seats: '60',
    courseDescription:
      'Core computer science, algorithms, software engineering, system design, operating systems, and modern lab curriculum.',
    groupDetails:
      'B.E Computer Science & Engineering (CSE) — Core software systems, algorithms & full-stack labs.',
    groupBenefits:
      'Broadest software engineering, product development, SDE, and full-stack career opportunities.',
    eligibilityCriteria:
      '10+2 with Physics, Chemistry & Mathematics (minimum 50% marks).',
    totalCourseFee: '56500',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'B.E — Computer Science and Engineering',
      placedCount: '58',
      totalBatch: '60',
      placementNote: 'Placed in Zoho, TCS, Infosys & Product/IT roles (Previous batch: 58/60)',
    },
  },
  'B.Tech': {
    degree: 'B.Tech',
    courseName: 'Information Technology',
    duration: '4 Years',
    seats: '60',
    courseDescription:
      'Focuses on cloud computing, networks, full-stack systems, enterprise IT, and hands-on laboratory training.',
    groupDetails:
      'B.Tech Information Technology (IT) — Cloud infrastructure, DevOps & enterprise software.',
    groupBenefits:
      'Strong placement support in IT services, cloud operations, and software development.',
    eligibilityCriteria:
      '10+2 with Mathematics & Science (minimum 50% aggregate).',
    totalCourseFee: '55000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'B.Tech — Information Technology',
      placedCount: '55',
      totalBatch: '60',
      placementNote: 'Placed in Accenture, Wipro, Cognizant & Cloud teams (Previous batch: 55/60)',
    },
  },
  'M.E': {
    degree: 'M.E',
    courseName: 'Computer Science and Engineering (PG)',
    duration: '2 Years',
    seats: '30',
    courseDescription:
      'Advanced postgraduate program covering distributed systems, machine learning, research methodology, and cloud architecture.',
    groupDetails:
      'M.E CSE — Advanced research labs, thesis work & specialized computing electives.',
    groupBenefits:
      'Opens R&D engineer, senior developer, and academic/teaching career opportunities.',
    eligibilityCriteria:
      'B.E / B.Tech in relevant branch with valid GATE / TANCET score.',
    totalCourseFee: '75000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'M.E — Computer Science and Engineering (PG)',
      placedCount: '27',
      totalBatch: '30',
      placementNote: 'Placed in R&D, software engineering & teaching roles (Previous batch: 27/30)',
    },
  },
  'M.Tech': {
    degree: 'M.Tech',
    courseName: 'Artificial Intelligence and Data Science',
    duration: '2 Years',
    seats: '30',
    courseDescription:
      'Postgraduate specialization in deep learning, NLP, big data engineering, and applied AI research.',
    groupDetails:
      'M.Tech AI & DS — GPU computing labs, data pipelines & industry capstone projects.',
    groupBenefits:
      'High-demand AI Architect, ML Engineer, and Data Scientist roles.',
    eligibilityCriteria:
      'B.E / B.Tech in CSE, IT, ECE, or equivalent with valid entrance score.',
    totalCourseFee: '80000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'M.Tech — Artificial Intelligence and Data Science',
      placedCount: '28',
      totalBatch: '30',
      placementNote: 'Placed in Data Science, ML & Analytics teams (Previous batch: 28/30)',
    },
  },
  MBA: {
    degree: 'MBA',
    courseName: 'Master of Business Administration',
    duration: '2 Years',
    seats: '120',
    courseDescription:
      'Management program covering finance, marketing, operations, HR, and business analytics with case-study workshops.',
    groupDetails:
      'MBA — Finance, Marketing, HR, Operations & Business Analytics specialization.',
    groupBenefits:
      'Opens management trainee, business analyst, marketing, and corporate operations roles.',
    eligibilityCriteria:
      'Any UG degree (3-year or 4-year) with valid entrance/merit score.',
    totalCourseFee: '120000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'MBA — Master of Business Administration',
      placedCount: '108',
      totalBatch: '120',
      placementNote: 'Placed in Banking, Finance, Sales & Operations (Previous batch: 108/120)',
    },
  },
  MCA: {
    degree: 'MCA',
    courseName: 'Master of Computer Applications',
    duration: '2 Years',
    seats: '60',
    courseDescription:
      'Postgraduate software application program covering Java, Python, full-stack web, cloud, and mobile app development.',
    groupDetails:
      'MCA — Software engineering labs, database systems & enterprise app development.',
    groupBenefits:
      'Strong placement scope in software development, QA, and IT consulting.',
    eligibilityCriteria:
      'BCA / B.Sc (CS/IT) or any degree with Mathematics at 10+2 or UG level.',
    totalCourseFee: '70000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'MCA — Master of Computer Applications',
      placedCount: '54',
      totalBatch: '60',
      placementNote: 'Placed in Software Developer, QA & IT roles (Previous batch: 54/60)',
    },
  },
  'B.Sc': {
    degree: 'B.Sc',
    courseName: 'Computer Science',
    duration: '3 Years',
    seats: '60',
    courseDescription:
      'Undergraduate science degree covering programming fundamentals, data structures, web tech, and database management.',
    groupDetails:
      'B.Sc CS — Core programming labs, software basics & analytical problem solving.',
    groupBenefits:
      'Prepares students for IT support, junior developer roles, and MCA/M.Sc higher studies.',
    eligibilityCriteria:
      '10+2 pass with Mathematics / Computer Science.',
    totalCourseFee: '35000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'B.Sc — Computer Science',
      placedCount: '48',
      totalBatch: '60',
      placementNote: 'Placed in IT support, trainee & junior dev roles (Previous batch: 48/60)',
    },
  },
  'M.Sc': {
    degree: 'M.Sc',
    courseName: 'Data Analytics & Computer Science',
    duration: '2 Years',
    seats: '30',
    courseDescription:
      'Postgraduate science curriculum focused on statistical modeling, Python analytics, and software systems.',
    groupDetails:
      'M.Sc — Research projects, data visualization & advanced computing labs.',
    groupBenefits:
      'Great pathway for data analyst, research assistant, and IT specialist roles.',
    eligibilityCriteria:
      'B.Sc in Computer Science, IT, Mathematics, or related discipline.',
    totalCourseFee: '45000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'M.Sc — Data Analytics & Computer Science',
      placedCount: '26',
      totalBatch: '30',
      placementNote: 'Placed in Data Analytics & IT roles (Previous batch: 26/30)',
    },
  },
  BCA: {
    degree: 'BCA',
    courseName: 'Bachelor of Computer Applications',
    duration: '3 Years',
    seats: '60',
    courseDescription:
      'Application-oriented degree covering C, C++, Java, Web Development, DBMS, and software project labs.',
    groupDetails:
      'BCA — Practical coding labs, mini-projects & IT industry readiness.',
    groupBenefits:
      'Direct entry into software testing, web development, and IT services.',
    eligibilityCriteria:
      '10+2 pass in any stream (Mathematics preferred).',
    totalCourseFee: '40000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'BCA — Bachelor of Computer Applications',
      placedCount: '50',
      totalBatch: '60',
      placementNote: 'Placed in Web Dev, Testing & IT drives (Previous batch: 50/60)',
    },
  },
  BBA: {
    degree: 'BBA',
    courseName: 'Bachelor of Business Administration',
    duration: '3 Years',
    seats: '60',
    courseDescription:
      'Undergraduate management program covering accounting, business law, marketing, and organizational behavior.',
    groupDetails:
      'BBA — Management case studies, communication workshops & corporate exposure.',
    groupBenefits:
      'Ideal foundation for MBA and entry-level business/sales executive roles.',
    eligibilityCriteria:
      '10+2 pass in Commerce, Arts, or Science stream.',
    totalCourseFee: '38000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'BBA — Bachelor of Business Administration',
      placedCount: '46',
      totalBatch: '60',
      placementNote: 'Placed in Business Ops, Sales & Admin roles (Previous batch: 46/60)',
    },
  },
  'B.Com': {
    degree: 'B.Com',
    courseName: 'Commerce & Computer Applications',
    duration: '3 Years',
    seats: '120',
    courseDescription:
      'Covers financial accounting, corporate taxation, banking, tally, and business computing.',
    groupDetails:
      'B.Com — Accounting labs, GST/taxation modules & financial analysis.',
    groupBenefits:
      'Opportunities in banking, auditing, finance, and corporate accounts.',
    eligibilityCriteria:
      '10+2 pass with Commerce / Accountancy.',
    totalCourseFee: '32000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'B.Com — Commerce & Computer Applications',
      placedCount: '96',
      totalBatch: '120',
      placementNote: 'Placed in Banking, Accounts & Finance roles (Previous batch: 96/120)',
    },
  },
  'B.A': {
    degree: 'B.A',
    courseName: 'English Literature',
    duration: '3 Years',
    seats: '60',
    courseDescription:
      'Undergraduate humanities program covering British, Indian, and world literature, linguistics, and communication.',
    groupDetails:
      'B.A English — Language lab, creative writing & media communication.',
    groupBenefits:
      'Careers in teaching, content writing, journalism, and civil service preparation.',
    eligibilityCriteria:
      '10+2 pass in any stream.',
    totalCourseFee: '25000',
    feeFrequency: 'Per Year',
    placement: {
      groupName: 'B.A — English Literature',
      placedCount: '42',
      totalBatch: '60',
      placementNote: 'Placed in Content, Media & Communication roles (Previous batch: 42/60)',
    },
  },
};

const INITIAL_COURSES = [
  {
    id: 1,
    degree: 'B.E',
    courseName: 'Computer Science and Engineering',
    duration: '4 Years',
    seats: 60,
    courseDescription:
      'Core computer science, algorithms, software engineering, and system design curriculum.',
    groupDetails:
      'B.E Computer Science & Engineering (CSE) — Core software systems & full-stack development.',
    courseBenefits:
      'Broadest software engineering, product development, and full-stack career opportunities.',
    eligibilityCriteria: '10+2 with Physics, Chemistry & Mathematics (minimum 50% marks).',
    totalCourseFee: '56500',
    feeFrequency: 'Per Year',
  },
  {
    id: 2,
    degree: 'B.Tech',
    courseName: 'Information Technology',
    duration: '4 Years',
    seats: 60,
    courseDescription:
      'Focuses on cloud computing, networks, full-stack systems, and enterprise IT.',
    groupDetails:
      'B.Tech Information Technology (IT) — Cloud infrastructure, DevOps & enterprise software.',
    courseBenefits:
      'Strong placement support in IT services, cloud operations, and software development.',
    eligibilityCriteria: '10+2 with Mathematics & Science (minimum 50% aggregate).',
    totalCourseFee: '55000',
    feeFrequency: 'Per Year',
  },
  {
    id: 3,
    degree: 'MBA',
    courseName: 'Master of Business Administration',
    duration: '2 Years',
    seats: 120,
    courseDescription:
      'Management program covering finance, marketing, operations, and analytics.',
    groupDetails:
      'MBA — Finance, Marketing, HR, Operations & Business Analytics specialization.',
    courseBenefits:
      'Opens management trainee, business analyst, marketing, and corporate operations roles.',
    eligibilityCriteria: 'Any UG degree (3-year or 4-year) with valid entrance/merit score.',
    totalCourseFee: '120000',
    feeFrequency: 'Per Year',
  },
];

const INITIAL_GROUP_BENEFITS_LIST = [
  {
    id: 'gb-1',
    groupName: 'AI & Data Science (AIDS)',
    details:
      'Specialized curriculum in AI, ML, Python, Data Science & analytics labs.',
    benefits:
      'High-demand AI/ML & Data Scientist roles, product & tech placements, analytics career scope.',
  },
  {
    id: 'gb-2',
    groupName: 'Computer Science (CSE)',
    details:
      'Core CS fundamentals, algorithms, software engineering, DBMS & web/cloud systems.',
    benefits:
      'Wide software developer, SDE, and full-stack opportunities across top recruiters.',
  },
];

const INITIAL_OVERALL_PLACEMENTS = [
  {
    id: 'op-1',
    groupName: 'AI & Data Science (AIDS)',
    placedCount: '56',
    totalBatch: '60',
    placementNote: 'Placed in Zoho, TCS, Infosys & Analytics roles',
  },
  {
    id: 'op-2',
    groupName: 'Computer Science (CSE)',
    placedCount: '58',
    totalBatch: '60',
    placementNote: 'Placed across product & IT service recruiters',
  },
  {
    id: 'op-3',
    groupName: 'Information Technology (IT)',
    placedCount: '55',
    totalBatch: '60',
    placementNote: 'Placed in IT & cloud infrastructure teams',
  },
];

export default function CoursesOfferedPage({
  courses: externalCourses,
  onCoursesChange,
  placementData,
  onPlacementChange,
  academicYears: externalAcademicYears,
  onBack,
  onPrevious,
  onNext,
}) {
  const [internalCourses, setInternalCourses] = useState(INITIAL_COURSES);
  const coursesList = Array.isArray(externalCourses) ? externalCourses : internalCourses;

  const updateCourses = (nextList) => {
    if (typeof onCoursesChange === 'function') {
      onCoursesChange(nextList);
    } else {
      setInternalCourses(nextList);
    }
  };

  // Backend courses state
  const [backendCourses, setBackendCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');

  useEffect(() => {
    let mounted = true;
    courseApi
      .getActiveCourses()
      .then((res) => {
        if (!mounted) return;
        setBackendCourses(Array.isArray(res?.courses) ? res.courses : []);
      })
      .catch(() => {
        if (mounted) setBackendCourses([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectBackendCourse = (courseId) => {
    setSelectedCourseId(courseId);
    const found = backendCourses.find((c) => c._id === courseId);
    if (!found) return;

    setDegree(found.category || degree);
    setCourseName(found.courseName || '');
    if (found.duration) setDuration(`${found.duration} Years`);
    if (found.description) setCourseDescription(found.description);
  };

  // Top 4 inputs for Add New Course box
  const [degree, setDegree] = useState('');
  const [courseName, setCourseName] = useState('');
  const [duration, setDuration] = useState('');
  const [seats, setSeats] = useState('');

  // Sub-tabs: 'description' | 'benefits' | 'placements' | 'eligibility' | 'fees'
  const [activeSubTab, setActiveSubTab] = useState('description');

  // Course Description tab state (with default details + click-to-edit)
  const [courseDescription, setCourseDescription] = useState(DEFAULT_COURSE_DESCRIPTION);
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  // Separate Course Benefits box state + list
  const [benefitGroupName, setBenefitGroupName] = useState('');
  const [groupDetailsText, setGroupDetailsText] = useState('');
  const [groupBenefitsText, setGroupBenefitsText] = useState('');
  const [groupBenefitsList, setGroupBenefitsList] = useState(
    INITIAL_GROUP_BENEFITS_LIST
  );

  // Separate Overall College Group Placements box state + list
  const [placedGroupName, setPlacedGroupName] = useState('');
  const [placedStudentsCount, setPlacedStudentsCount] = useState('');
  const [totalStudentsCount, setTotalStudentsCount] = useState('');
  const [placementRemarks, setPlacementRemarks] = useState('');
  const [selectedDeptPlacementSummary, setSelectedDeptPlacementSummary] = useState(null);
  const [overallPlacements, setOverallPlacements] = useState(
    INITIAL_OVERALL_PLACEMENTS
  );

  // Eligibility & Fees state
  const [eligibilityCriteria, setEligibilityCriteria] = useState('');
  const [totalCourseFee, setTotalCourseFee] = useState('');
  const [feeFrequency, setFeeFrequency] = useState('Per Year');

  const [editingId, setEditingId] = useState(null);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [statusBanner, setStatusBanner] = useState('');

  // Academic Years (synced with Placement Support + local fallback)
  const [localAcademicYears, setLocalAcademicYears] = useState(INITIAL_ACADEMIC_YEARS);

  const placementAcademicYears =
    Array.isArray(externalAcademicYears) && externalAcademicYears.length > 0
      ? externalAcademicYears
      : Array.isArray(placementData?.academicYears) && placementData.academicYears.length > 0
      ? placementData.academicYears
      : localAcademicYears;

  const [selectedPlacementYear, setSelectedPlacementYear] = useState(
    placementData?.selectedYear || '2025-2026'
  );

  useEffect(() => {
    if (placementData?.selectedYear) {
      setSelectedPlacementYear(placementData.selectedYear);
    } else if (placementAcademicYears.length > 0 && !selectedPlacementYear) {
      setSelectedPlacementYear(placementAcademicYears[0].year);
    }
  }, [placementData?.selectedYear, placementAcademicYears, selectedPlacementYear]);

  const activePlacementYear =
    placementAcademicYears.find((y) => y.year === selectedPlacementYear) ||
    placementAcademicYears[0] ||
    null;

  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [newYearDraft, setNewYearDraft] = useState({
    year: '',
    placementRate: '90%',
    highestPackage: '40 LPA',
    averagePackage: '6.5 LPA',
    studentsPlaced: '430',
    company: 'Infosys',
    role: 'Systems Engineer',
    packageLpa: '6.5 LPA',
    openings: '20',
    eligibility: 'B.E / B.Tech CSE, IT, ECE',
    studentName: '',
    studentRollNo: '',
    studentDept: 'CSE',
  });

  const handleSaveNewAcademicYear = (e) => {
    e.preventDefault();
    const cleanYear = newYearDraft.year.trim();
    if (!cleanYear) return;

    const newStudentRow = newYearDraft.studentName.trim()
      ? [
          {
            id: `ps-${Date.now()}`,
            name: newYearDraft.studentName.trim(),
            rollNo: newYearDraft.studentRollNo.trim() || '-',
            department: newYearDraft.studentDept || 'CSE',
            company: newYearDraft.company.trim() || '-',
            packageLpa: newYearDraft.packageLpa.trim() || '-',
          },
        ]
      : [];

    const newRecord = {
      year: cleanYear,
      placementRate: newYearDraft.placementRate.trim() || '-',
      highestPackage: newYearDraft.highestPackage.trim() || '-',
      averagePackage: newYearDraft.averagePackage.trim() || '-',
      studentsPlaced: newYearDraft.studentsPlaced.trim() || '-',
      jobRequirements: newYearDraft.company.trim()
        ? [
            {
              id: `jr-${Date.now()}`,
              company: newYearDraft.company.trim(),
              role: newYearDraft.role.trim() || '-',
              packageLpa: newYearDraft.packageLpa.trim() || '-',
              openings: Number(newYearDraft.openings) || 0,
              eligibility: newYearDraft.eligibility.trim() || '-',
            },
          ]
        : [],
      placedStudents: newStudentRow,
    };

    const existingIdx = placementAcademicYears.findIndex((y) => y.year === cleanYear);
    const updatedYears =
      existingIdx >= 0
        ? placementAcademicYears.map((item, idx) =>
            idx === existingIdx
              ? {
                  ...newRecord,
                  placedStudents: [
                    ...newStudentRow,
                    ...(item.placedStudents || []),
                  ],
                }
              : item
          )
        : [newRecord, ...placementAcademicYears];

    setLocalAcademicYears(updatedYears);
    setSelectedPlacementYear(cleanYear);
    setShowAddYearModal(false);
    setStatusBanner(`Added Academic Year ${cleanYear}`);

    if (typeof onPlacementChange === 'function') {
      onPlacementChange({
        ...(placementData || {}),
        academicYears: updatedYears,
        selectedYear: cleanYear,
      });
    }
  };

  const addNewCourseBoxRef = useRef(null);
  const degreeInputRef = useRef(null);
  const descriptionInputRef = useRef(null);

  const focusAddNewCourseBox = () => {
    setEditingId(null);
    setActiveSubTab('description');
    if (addNewCourseBoxRef.current) {
      addNewCourseBoxRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
    setTimeout(() => {
      degreeInputRef.current?.focus();
    }, 140);
  };

  const handleClickDescriptionBox = () => {
    setIsEditingDescription(true);
    setTimeout(() => {
      descriptionInputRef.current?.focus();
    }, 0);
  };

  const handleDegreeChange = (selectedDegree) => {
    setDegree(selectedDegree);
    const preset = DEPARTMENT_PRESETS[selectedDegree];
    if (!preset) {
      setSelectedDeptPlacementSummary(null);
      return;
    }

    setCourseName(preset.courseName);
    setDuration(preset.duration);
    setSeats(preset.seats);
    setCourseDescription(preset.courseDescription);
    setBenefitGroupName(preset.courseName);
    setGroupDetailsText(preset.groupDetails);
    setGroupBenefitsText(preset.groupBenefits);
    setEligibilityCriteria(preset.eligibilityCriteria);
    setTotalCourseFee(preset.totalCourseFee);
    setFeeFrequency(preset.feeFrequency);

    setPlacedGroupName(preset.placement.groupName);
    setPlacedStudentsCount(preset.placement.placedCount);
    setTotalStudentsCount(preset.placement.totalBatch);
    setPlacementRemarks(preset.placement.placementNote);
    setSelectedDeptPlacementSummary(preset.placement);

    setStatusBanner(
      `Auto-filled ${selectedDegree} (${preset.courseName}) • ${preset.placement.placedCount}/${preset.placement.totalBatch} placed`
    );
  };

  const handleClearForm = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedCourseId('');
    setDegree('');
    setCourseName('');
    setDuration('');
    setSeats('');
    setCourseDescription(DEFAULT_COURSE_DESCRIPTION);
    setIsEditingDescription(false);
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
    setSelectedDeptPlacementSummary(null);
    setEligibilityCriteria('');
    setTotalCourseFee('');
    setFeeFrequency('Per Year');
    setEditingId(null);
    setActiveSubTab('description');
  };

  const handleAddCourseClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!degree || !courseName.trim() || !duration || !seats) {
      setStatusBanner('Select Degree / Program, Course Name, Duration, and Seats.');
      focusAddNewCourseBox();
      return;
    }

    const cleanCourseTitle = courseName.trim();
    const feeVal = totalCourseFee
      ? String(totalCourseFee).replace(/[^\d]/g, '')
      : '56500';

    const matchedBenefit = groupBenefitsList.find(
      (b) => b.groupName.toLowerCase() === cleanCourseTitle.toLowerCase()
    );

    if (placedStudentsCount.trim()) {
      const placementLabel = `${degree} — ${cleanCourseTitle}`;
      setOverallPlacements((prev) => {
        const existsIndex = prev.findIndex(
          (row) => row.groupName.toLowerCase() === placementLabel.toLowerCase()
        );
        const updatedRow = {
          id: existsIndex >= 0 ? prev[existsIndex].id : `op-${Date.now()}`,
          groupName: placementLabel,
          placedCount: placedStudentsCount.trim(),
          totalBatch: totalStudentsCount.trim() || seats,
          placementNote:
            placementRemarks.trim() || 'Placed in campus recruitment drive',
        };
        if (existsIndex >= 0) {
          return prev.map((r, i) => (i === existsIndex ? updatedRow : r));
        }
        return [updatedRow, ...prev];
      });
    }

    if (editingId !== null) {
      const updated = coursesList.map((item) =>
        item.id === editingId
          ? {
              ...item,
              courseId: selectedCourseId || item.courseId || '',
              degree,
              courseName: cleanCourseTitle,
              duration,
              seats: Number(seats),
              courseDescription: courseDescription.trim() || item.courseDescription,
              groupDetails: groupDetailsText.trim() || item.groupDetails,
              courseBenefits:
                groupBenefitsText.trim() ||
                matchedBenefit?.benefits ||
                item.courseBenefits,
              eligibilityCriteria:
                eligibilityCriteria.trim() || item.eligibilityCriteria,
              totalCourseFee: feeVal,
              feeFrequency,
            }
          : item
      );
      updateCourses(updated);
      setStatusBanner(`Updated "${cleanCourseTitle}" — Add New Course box ready.`);
    } else {
      const newCourse = {
        id: Date.now(),
        courseId: selectedCourseId,
        degree,
        courseName: cleanCourseTitle,
        duration,
        seats: Number(seats),
        courseDescription:
          courseDescription.trim() || DEFAULT_COURSE_DESCRIPTION,
        groupDetails:
          groupDetailsText.trim() || `${cleanCourseTitle} curriculum & labs.`,
        courseBenefits:
          groupBenefitsText.trim() ||
          matchedBenefit?.benefits ||
          'Strong career scope & placement opportunities.',
        eligibilityCriteria:
          eligibilityCriteria.trim() || 'As per university & admission norms.',
        totalCourseFee: feeVal,
        feeFrequency,
      };

      updateCourses([...coursesList, newCourse]);
      setStatusBanner(`Added "${cleanCourseTitle}" — Add New Course box ready.`);
    }

    setSelectedCourseId('');
    setDegree('');
    setCourseName('');
    setDuration('');
    setSeats('');
    setCourseDescription(DEFAULT_COURSE_DESCRIPTION);
    setIsEditingDescription(false);
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
    setSelectedDeptPlacementSummary(null);
    setEligibilityCriteria('');
    setTotalCourseFee('');
    setFeeFrequency('Per Year');
    focusAddNewCourseBox();
  };

  const handleAddGroupBenefit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const gName = (benefitGroupName || courseName || '').trim();
    if (!gName || !groupBenefitsText.trim()) {
      alert('Please enter Group Name and Benefits.');
      return;
    }

    const newEntry = {
      id: `gb-${Date.now()}`,
      groupName: gName,
      details:
        groupDetailsText.trim() ||
        courseDescription.trim() ||
        `${gName} academic & lab details.`,
      benefits: groupBenefitsText.trim(),
    };

    setGroupBenefitsList((prev) => [newEntry, ...prev]);
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
  };

  const handleDeleteGroupBenefit = (id) => {
    setGroupBenefitsList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddOverallPlacement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const gName = (placedGroupName || courseName || '').trim();
    if (!gName || !placedStudentsCount.trim()) {
      alert('Please enter Group Name and Placed Students count.');
      return;
    }

    const newPlacementRow = {
      id: `op-${Date.now()}`,
      groupName: gName,
      placedCount: placedStudentsCount.trim(),
      totalBatch: totalStudentsCount.trim() || seats || '-',
      placementNote:
        placementRemarks.trim() || 'Placed in campus recruitment drive',
    };

    setOverallPlacements((prev) => [newPlacementRow, ...prev]);
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
  };

  const handleDeleteOverallPlacement = (id) => {
    setOverallPlacements((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePreviousClick = () => {
    if (typeof onPrevious === 'function') {
      onPrevious();
    } else if (typeof onBack === 'function') {
      onBack();
    }
  };

  const handleEditCourse = (item) => {
    setEditingId(item.id);
    setSelectedCourseId(item.courseId || '');
    setStatusBanner(`Editing "${item.courseName}"`);
    setDegree(item.degree || '');
    setCourseName(item.courseName || '');
    setDuration(item.duration || '');
    setSeats(String(item.seats ?? ''));
    setCourseDescription(item.courseDescription || DEFAULT_COURSE_DESCRIPTION);
    setBenefitGroupName(item.courseName || '');
    setGroupDetailsText(item.groupDetails || '');
    setGroupBenefitsText(item.courseBenefits || '');
    setEligibilityCriteria(item.eligibilityCriteria || '');
    setTotalCourseFee(item.totalCourseFee || '');
    setFeeFrequency(item.feeFrequency || 'Per Year');
    setActiveSubTab('description');
    addNewCourseBoxRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleDeleteCourse = (id) => {
    const filtered = coursesList.filter((item) => item.id !== id);
    updateCourses(filtered);
    if (editingId === id) {
      handleClearForm();
    }
    if (viewingCourse?.id === id) {
      setViewingCourse(null);
    }
  };

  const formatFeeDisplay = (item) => {
    const numericFee = Number(
      String(item.totalCourseFee || '').replace(/[^\d]/g, '')
    );
    const formatted = numericFee
      ? `₹${numericFee.toLocaleString('en-IN')}`
      : '₹56,500';
    const freqLabel = item.feeFrequency === 'Per Semester' ? 'Semester' : 'Year';
    return `${formatted} / ${freqLabel}`;
  };

  return (
    <div className="co-container">
      {/* Section Header */}
      <div className="co-section-intro">
        <div className="co-section-icon">🎓</div>
        <div>
          <h2 className="co-section-title">Courses Offered</h2>
          <p className="co-section-sub">
            Add all the programs and courses offered by this college.
          </p>
        </div>
      </div>

      {/* Academic Year Pills + Add Academic Year */}
      <div className="co-year-bar">
        <div className="co-year-pills-group">
          {placementAcademicYears.map((item) => {
            const isActive = activePlacementYear?.year === item.year;
            return (
              <button
                key={item.year}
                type="button"
                onClick={() => setSelectedPlacementYear(item.year)}
                className={`co-year-pill ${isActive ? 'active' : ''}`}
              >
                {item.year}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAddYearModal(true)}
          className="co-add-year-dark-btn"
        >
          + Add Academic Year
        </button>
      </div>

      {/* Add New Course Box */}
      <div ref={addNewCourseBoxRef} className="co-add-card">
        <div className="co-add-card-head-row">
          <div className="co-add-card-head">
            <span className="co-plus-badge">+</span>
            <h3 className="co-add-card-title">
              {editingId !== null ? 'Edit Course' : 'Add New Course'}
            </h3>
          </div>

          {statusBanner && (
            <span className="co-added-toast">{statusBanner}</span>
          )}
        </div>

        {/* Select Course from Backend */}
        <div className="co-field" style={{ marginBottom: '12px' }}>
          <label className="co-label">
            Select Course (from Backend) <span className="co-req">*</span>
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => handleSelectBackendCourse(e.target.value)}
            className="co-select"
          >
            <option value="">
              {backendCourses.length === 0
                ? 'No active courses found in backend'
                : '-- Select a backend course --'}
            </option>
            {backendCourses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.courseName} ({c.category})
              </option>
            ))}
          </select>
        </div>

        {/* 4-Column Top Row */}
        <div className="co-top-grid-4">
          <div className="co-field">
            <label className="co-label">
              Degree / Program <span className="co-req">*</span>
            </label>
            <select
              ref={degreeInputRef}
              value={degree}
              onChange={(e) => handleDegreeChange(e.target.value)}
              className="co-select"
            >
              <option value="">Select Degree</option>
              <option value="B.E">B.E</option>
              <option value="B.Tech">B.Tech</option>
              <option value="M.E">M.E</option>
              <option value="M.Tech">M.Tech</option>
              <option value="MBA">MBA</option>
              <option value="MCA">MCA</option>
              <option value="B.Sc">B.Sc</option>
              <option value="M.Sc">M.Sc</option>
              <option value="BCA">BCA</option>
              <option value="BBA">BBA</option>
              <option value="B.Com">B.Com</option>
              <option value="B.A">B.A</option>
            </select>
          </div>

          <div className="co-field">
            <label className="co-label">
              Course Name <span className="co-req">*</span>
            </label>
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="e.g. Computer Science and Engineering"
              className="co-input"
            />
          </div>

          <div className="co-field">
            <label className="co-label">
              Duration <span className="co-req">*</span>
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="co-select"
            >
              <option value="">Select Duration</option>
              <option value="2 Years">2 Years</option>
              <option value="3 Years">3 Years</option>
              <option value="4 Years">4 Years</option>
            </select>
          </div>

          <div className="co-field">
            <label className="co-label">
              Seats <span className="co-req">*</span>
            </label>
            <select
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="co-select"
            >
              <option value="">Select Seats</option>
              <option value="30">30</option>
              <option value="60">60</option>
              <option value="120">120</option>
              <option value="180">180</option>
            </select>
          </div>
        </div>

        {/* Sub-Tabs Row */}
        <div className="co-subtabs-bar">
          <button
            type="button"
            onClick={() => setActiveSubTab('description')}
            className={`co-subtab-btn ${activeSubTab === 'description' ? 'active' : ''}`}
          >
            <span>📄</span>
            <span>Course Description</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('benefits')}
            className={`co-subtab-btn ${activeSubTab === 'benefits' ? 'active' : ''}`}
          >
            <span>✨</span>
            <span>Course Benefits</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('placements')}
            className={`co-subtab-btn ${activeSubTab === 'placements' ? 'active' : ''}`}
          >
            <span>📊</span>
            <span>Group Placement Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('eligibility')}
            className={`co-subtab-btn ${activeSubTab === 'eligibility' ? 'active' : ''}`}
          >
            <span>🎓</span>
            <span>Eligibility Criteria</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('fees')}
            className={`co-subtab-btn ${activeSubTab === 'fees' ? 'active' : ''}`}
          >
            <span>💰</span>
            <span>Fees Structure</span>
          </button>
        </div>

        {/* 1. COURSE DESCRIPTION */}
        {activeSubTab === 'description' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">📄</span>
              <div>
                <h4 className="co-subpanel-title">Course Description</h4>
                <p className="co-subpanel-sub">
                  Add syllabus overview, lab facilities, and curriculum details.
                </p>
              </div>
            </div>

            <div className="co-field" onClick={handleClickDescriptionBox}>
              <label className="co-label">
                Course Description <span className="co-req">*</span>
              </label>
              <textarea
                ref={descriptionInputRef}
                rows={3}
                value={courseDescription}
                onClick={handleClickDescriptionBox}
                onFocus={() => setIsEditingDescription(true)}
                onBlur={() => setIsEditingDescription(false)}
                onChange={(e) => {
                  setIsEditingDescription(true);
                  setCourseDescription(e.target.value);
                }}
                placeholder="Enter course overview, lab facilities, and curriculum details..."
                className={`co-textarea ${isEditingDescription ? 'editing' : ''}`}
              />
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. COURSE BENEFITS & GROUP DETAILS */}
        {activeSubTab === 'benefits' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">✨</span>
              <div>
                <h4 className="co-subpanel-title">Course Benefits &amp; Group Details</h4>
                <p className="co-subpanel-sub">
                  Add group details and benefits of studying each group (e.g. AIDS, CSE, IT).
                </p>
              </div>
            </div>

            <div className="co-box-form-grid">
              <div className="co-field">
                <label className="co-label">Group Name *</label>
                <input
                  type="text"
                  value={benefitGroupName}
                  onChange={(e) => setBenefitGroupName(e.target.value)}
                  placeholder="e.g. AI & Data Science (AIDS)"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Group Details *</label>
                <input
                  type="text"
                  value={groupDetailsText}
                  onChange={(e) => setGroupDetailsText(e.target.value)}
                  placeholder="e.g. Curriculum, labs & subjects covered in this group"
                  className="co-input"
                />
              </div>
            </div>

            <div className="co-field co-mt-10">
              <label className="co-label">Benefits of Studying This Group *</label>
              <textarea
                rows={2}
                value={groupBenefitsText}
                onChange={(e) => setGroupBenefitsText(e.target.value)}
                placeholder="e.g. AIDS padicha AI/ML, Data Science roles & career scope..."
                className="co-textarea"
              />
            </div>

            <div className="co-box-add-action">
              <button
                type="button"
                onClick={handleAddGroupBenefit}
                className="co-submit-course-btn"
              >
                + Add Group Benefits
              </button>
            </div>

            <div className="co-benefit-cards-grid">
              {groupBenefitsList.map((item) => (
                <div key={item.id} className="co-benefit-card">
                  <div className="co-benefit-card-top">
                    <strong className="co-benefit-group-title">{item.groupName}</strong>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroupBenefit(item.id)}
                      className="co-mini-del-btn"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="co-benefit-details-txt">
                    <strong>Details:</strong> {item.details}
                  </p>
                  <p className="co-benefit-main-txt">
                    <strong>Benefits:</strong> {item.benefits}
                  </p>
                </div>
              ))}
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. OVERALL COLLEGE GROUP PLACEMENT DETAILS */}
        {activeSubTab === 'placements' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">📊</span>
              <div>
                <h4 className="co-subpanel-title">
                  Overall College — Group Wise Placed Students
                </h4>
                <p className="co-subpanel-sub">
                  Previous placement records and placed student counts for the selected department.
                </p>
              </div>
            </div>

            {selectedDeptPlacementSummary && (
              <div className="co-benefit-card" style={{ marginBottom: '12px' }}>
                <div className="co-benefit-card-top">
                  <strong className="co-benefit-group-title">
                    {selectedDeptPlacementSummary.groupName}
                  </strong>
                  <span className="co-placed-badge">
                    {selectedDeptPlacementSummary.placedCount} /{' '}
                    {selectedDeptPlacementSummary.totalBatch} Placed
                  </span>
                </div>
                <p className="co-benefit-details-txt">
                  <strong>Previous Placement Record:</strong>{' '}
                  {selectedDeptPlacementSummary.placementNote}
                </p>
              </div>
            )}

            <div className="co-placement-form-grid">
              <div className="co-field">
                <label className="co-label">Group Name *</label>
                <input
                  type="text"
                  value={placedGroupName}
                  onChange={(e) => setPlacedGroupName(e.target.value)}
                  placeholder="e.g. AI & Data Science (AIDS)"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Placed Students *</label>
                <input
                  type="text"
                  value={placedStudentsCount}
                  onChange={(e) => setPlacedStudentsCount(e.target.value)}
                  placeholder="e.g. 56"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Total Batch</label>
                <input
                  type="text"
                  value={totalStudentsCount}
                  onChange={(e) => setTotalStudentsCount(e.target.value)}
                  placeholder="e.g. 60"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Placement Details</label>
                <input
                  type="text"
                  value={placementRemarks}
                  onChange={(e) => setPlacementRemarks(e.target.value)}
                  placeholder="e.g. Placed in Zoho, TCS, Infosys"
                  className="co-input"
                />
              </div>
            </div>

            <div className="co-box-add-action">
              <button
                type="button"
                onClick={handleAddOverallPlacement}
                className="co-submit-course-btn"
              >
                + Add Placed Group
              </button>
            </div>

            <div className="co-table-scroll co-mt-12">
              <table className="co-inner-data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Group</th>
                    <th>Placed Students</th>
                    <th>Total Batch</th>
                    <th>Placement Details</th>
                    <th className="co-th-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {overallPlacements.map((row, idx) => (
                    <tr key={row.id}>
                      <td>{idx + 1}</td>
                      <td className="co-td-bold">{row.groupName}</td>
                      <td>
                        <span className="co-placed-badge">{row.placedCount} Placed</span>
                      </td>
                      <td>{row.totalBatch}</td>
                      <td>{row.placementNote}</td>
                      <td className="co-td-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteOverallPlacement(row.id)}
                          className="co-mini-del-btn"
                          title="Delete"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. ELIGIBILITY CRITERIA */}
        {activeSubTab === 'eligibility' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">🎓</span>
              <div>
                <h4 className="co-subpanel-title">Eligibility Criteria</h4>
                <p className="co-subpanel-sub">
                  Specify academic qualification and entrance criteria.
                </p>
              </div>
            </div>

            <div className="co-field">
              <label className="co-label">Eligibility Requirements</label>
              <textarea
                rows={3}
                value={eligibilityCriteria}
                onChange={(e) => setEligibilityCriteria(e.target.value)}
                placeholder="e.g. 10+2 with PCM / minimum marks / entrance exam..."
                className="co-textarea"
              />
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. FEES STRUCTURE */}
        {activeSubTab === 'fees' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">💰</span>
              <div>
                <h4 className="co-subpanel-title">Fees Structure</h4>
                <p className="co-subpanel-sub">
                  Enter the overall course fee for this course.
                </p>
              </div>
            </div>

            <div className="co-fees-grid">
              <div className="co-field">
                <label className="co-label">
                  Total Course Fee <span className="co-req">*</span>
                </label>
                <div className="co-rupee-input-wrap">
                  <span className="co-rupee-prefix">₹</span>
                  <input
                    type="text"
                    value={totalCourseFee}
                    onChange={(e) => setTotalCourseFee(e.target.value)}
                    placeholder="e.g. 2,00,000"
                    className="co-input co-rupee-input"
                  />
                </div>
              </div>

              <div className="co-field">
                <label className="co-label">
                  Fee Frequency <span className="co-req">*</span>
                </label>
                <select
                  value={feeFrequency}
                  onChange={(e) => setFeeFrequency(e.target.value)}
                  className="co-select"
                >
                  <option value="Per Year">Per Year</option>
                  <option value="Per Semester">Per Semester</option>
                </select>
              </div>

              <div className="co-fee-note-box">
                <span className="co-note-info-icon">i</span>
                <p className="co-note-text">
                  <strong>Note:</strong> Enter the total fee for the entire course or
                  select a fee frequency (Per Year / Per Semester).
                </p>
              </div>
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Placement Academic Year Details */}
      <div className="co-table-card co-py-card">
        <div className="co-table-header co-py-header">
          <div className="co-py-title-wrap">
            <span className="co-table-icon">📊</span>
            <div>
              <h3 className="co-table-title">Academic Year Placement Details</h3>
              <p className="co-subpanel-sub">
                Select a year to view stats, job requirements &amp; placed students.
              </p>
            </div>
          </div>

          <div className="co-py-pills">
            {placementAcademicYears.map((item) => {
              const isActive = activePlacementYear?.year === item.year;
              return (
                <button
                  key={item.year}
                  type="button"
                  onClick={() => setSelectedPlacementYear(item.year)}
                  className={`co-py-pill ${isActive ? 'active' : ''}`}
                >
                  {item.year}
                </button>
              );
            })}
          </div>
        </div>

        {activePlacementYear && (
          <div className="co-py-body">
            <div className="co-py-metrics-grid">
              <div className="co-py-metric-box">
                <span className="co-py-metric-label">Placement Rate</span>
                <strong className="co-py-metric-value">
                  {activePlacementYear.placementRate || '-'}
                </strong>
              </div>
              <div className="co-py-metric-box">
                <span className="co-py-metric-label">Highest Package</span>
                <strong className="co-py-metric-value">
                  {activePlacementYear.highestPackage || '-'}
                </strong>
              </div>
              <div className="co-py-metric-box">
                <span className="co-py-metric-label">Average Package</span>
                <strong className="co-py-metric-value">
                  {activePlacementYear.averagePackage || '-'}
                </strong>
              </div>
              <div className="co-py-metric-box">
                <span className="co-py-metric-label">Students Placed</span>
                <strong className="co-py-metric-value">
                  {activePlacementYear.studentsPlaced || '-'}
                </strong>
              </div>
            </div>

            {Array.isArray(activePlacementYear.jobRequirements) &&
              activePlacementYear.jobRequirements.length > 0 && (
                <div className="co-py-section">
                  <h4 className="co-py-subtitle">
                    Job Requirements ({activePlacementYear.jobRequirements.length})
                  </h4>
                  <div className="co-benefit-cards-grid">
                    {activePlacementYear.jobRequirements.map((job, idx) => (
                      <div key={job.id || idx} className="co-benefit-card">
                        <div className="co-benefit-card-top">
                          <strong className="co-benefit-group-title">
                            {job.company || '-'}
                          </strong>
                          <span className="co-placed-badge">
                            {job.packageLpa || '-'}
                          </span>
                        </div>
                        <p className="co-benefit-main-txt">
                          <strong>Role:</strong> {job.role || '-'}
                        </p>
                        <p className="co-benefit-details-txt">
                          <strong>Openings:</strong> {job.openings ?? 0} •{' '}
                          {job.eligibility || '-'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {Array.isArray(activePlacementYear.placedStudents) &&
              activePlacementYear.placedStudents.length > 0 && (
                <div className="co-py-section">
                  <h4 className="co-py-subtitle">
                    Placed Students — {activePlacementYear.year} (
                    {activePlacementYear.placedStudents.length})
                  </h4>
                  <div className="co-table-scroll">
                    <table className="co-inner-data-table">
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
                        {activePlacementYear.placedStudents.map((stu, idx) => (
                          <tr key={stu.id || idx}>
                            <td>{idx + 1}</td>
                            <td className="co-td-bold">{stu.name || '-'}</td>
                            <td>{stu.rollNo || '-'}</td>
                            <td>{stu.department || '-'}</td>
                            <td>{stu.company || '-'}</td>
                            <td>
                              <span className="co-placed-badge">
                                {stu.packageLpa || '-'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
          </div>
        )}
      </div>

      {/* Added Courses Table Card */}
      <div className="co-table-card">
        <div className="co-table-header">
          <span className="co-table-icon">📘</span>
          <h3 className="co-table-title">Added Courses ({coursesList.length})</h3>
        </div>

        <div className="co-table-scroll">
          <table className="co-table">
            <thead>
              <tr>
                <th className="co-th-num">#</th>
                <th>Degree / Program</th>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Seats</th>
                <th>Eligibility</th>
                <th>Course Fee</th>
                <th className="co-th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coursesList.map((item, idx) => (
                <tr key={item.id} className="co-tr">
                  <td className="co-td co-td-num">{idx + 1}</td>
                  <td className="co-td co-td-degree">{item.degree}</td>
                  <td className="co-td co-td-name">{item.courseName}</td>
                  <td className="co-td co-td-muted">{item.duration}</td>
                  <td className="co-td co-td-seats">{item.seats}</td>
                  <td className="co-td">
                    <button
                      type="button"
                      onClick={() => setViewingCourse(item)}
                      className="co-eligibility-view-btn"
                    >
                      <span>🎓</span>
                      <span>View</span>
                    </button>
                  </td>
                  <td className="co-td co-td-fee">{formatFeeDisplay(item)}</td>
                  <td className="co-td co-td-actions">
                    <button
                      type="button"
                      onClick={() => setViewingCourse(item)}
                      title="View Course Details"
                      aria-label={`View ${item.courseName}`}
                      className="co-icon-btn view"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditCourse(item)}
                      title="Edit Course"
                      aria-label={`Edit ${item.courseName}`}
                      className="co-icon-btn edit"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(item.id)}
                      title="Delete Course"
                      aria-label={`Delete ${item.courseName}`}
                      className="co-icon-btn delete"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="co-footer-nav">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : null)}
          className="co-btn-back"
        >
          <span>← Back</span>
        </button>

        <div className="co-footer-right">
          <button
            type="button"
            onClick={handlePreviousClick}
            className="co-btn-previous"
          >
            <span>← Previous</span>
          </button>

          <button
            type="button"
            onClick={() => (onNext ? onNext() : null)}
            className="co-btn-next"
          >
            <span>Next</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Add Academic Year Modal */}
      {showAddYearModal && (
        <div className="co-modal-backdrop" onClick={() => setShowAddYearModal(false)}>
          <div className="co-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="co-modal-header">
              <h4 className="co-modal-title">Add Academic Year &amp; Placed Student</h4>
              <button
                type="button"
                onClick={() => setShowAddYearModal(false)}
                className="co-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewAcademicYear} className="co-modal-body">
              <div className="co-field">
                <label className="co-label">Academic Year *</label>
                <input
                  type="text"
                  required
                  value={newYearDraft.year}
                  onChange={(e) => setNewYearDraft({ ...newYearDraft, year: e.target.value })}
                  placeholder="e.g. 2026-2027"
                  className="co-input"
                />
              </div>

              <div className="co-box-form-grid">
                <div className="co-field">
                  <label className="co-label">Placement Rate</label>
                  <input
                    type="text"
                    value={newYearDraft.placementRate}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, placementRate: e.target.value })
                    }
                    className="co-input"
                  />
                </div>
                <div className="co-field">
                  <label className="co-label">Students Placed</label>
                  <input
                    type="text"
                    value={newYearDraft.studentsPlaced}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, studentsPlaced: e.target.value })
                    }
                    className="co-input"
                  />
                </div>
              </div>

              <div className="co-box-form-grid">
                <div className="co-field">
                  <label className="co-label">Company Name</label>
                  <input
                    type="text"
                    value={newYearDraft.company}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, company: e.target.value })
                    }
                    className="co-input"
                  />
                </div>
                <div className="co-field">
                  <label className="co-label">Package / CTC</label>
                  <input
                    type="text"
                    value={newYearDraft.packageLpa}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, packageLpa: e.target.value })
                    }
                    className="co-input"
                  />
                </div>
              </div>

              <div className="co-box-form-grid">
                <div className="co-field">
                  <label className="co-label">Placed Student Name (Optional)</label>
                  <input
                    type="text"
                    value={newYearDraft.studentName}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, studentName: e.target.value })
                    }
                    placeholder="e.g. Meena Devi"
                    className="co-input"
                  />
                </div>
                <div className="co-field">
                  <label className="co-label">Roll No / Dept</label>
                  <input
                    type="text"
                    value={newYearDraft.studentRollNo}
                    onChange={(e) =>
                      setNewYearDraft({ ...newYearDraft, studentRollNo: e.target.value })
                    }
                    placeholder="e.g. 23CSE019"
                    className="co-input"
                  />
                </div>
              </div>

              <div className="co-modal-footer" style={{ gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowAddYearModal(false)}
                  className="co-clear-btn"
                >
                  Cancel
                </button>
                <button type="submit" className="co-submit-course-btn">
                  Save Academic Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Details Modal */}
      {viewingCourse && (
        <div className="co-modal-backdrop" onClick={() => setViewingCourse(null)}>
          <div className="co-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="co-modal-header">
              <h4 className="co-modal-title">
                {viewingCourse.degree} — {viewingCourse.courseName}
              </h4>
              <button
                type="button"
                onClick={() => setViewingCourse(null)}
                className="co-modal-close"
              >
                ✕
              </button>
            </div>

            <div className="co-modal-body">
              <p className="co-modal-line">
                <strong>Duration:</strong> {viewingCourse.duration} •{' '}
                <strong>Seats:</strong> {viewingCourse.seats}
              </p>
              <p className="co-modal-line">
                <strong>Course Fee:</strong> {formatFeeDisplay(viewingCourse)}
              </p>
              <p className="co-modal-line">
                <strong>Group Details:</strong>{' '}
                {viewingCourse.groupDetails || 'N/A'}
              </p>
              <p className="co-modal-line">
                <strong>Course Benefits:</strong>{' '}
                {viewingCourse.courseBenefits || 'N/A'}
              </p>
              <p className="co-modal-line">
                <strong>Eligibility Criteria:</strong>{' '}
                {viewingCourse.eligibilityCriteria || 'As per university norms.'}
              </p>
              <p className="co-modal-line">
                <strong>Course Description:</strong>{' '}
                {viewingCourse.courseDescription || 'Core academic curriculum.'}
              </p>
            </div>

            <div className="co-modal-footer">
              <button
                type="button"
                onClick={() => setViewingCourse(null)}
                className="co-submit-course-btn"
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