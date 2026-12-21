import { apiRequest } from './mobileApiClient';

export const STREAM_CATEGORIES = [
  { id: 'Engineering', label: 'Engineering', icon: 'cog-outline', color: '#1D4ED8' },
  { id: 'Arts & Science', label: 'Arts & Science', icon: 'flask-outline', color: '#7C3AED' },
  { id: 'Diploma', label: 'Diploma', icon: 'construct-outline', color: '#0F766E' },
  { id: 'ITI', label: 'ITI', icon: 'build-outline', color: '#D97706' },
  { id: 'Paramedical', label: 'Paramedical', icon: 'medkit-outline', color: '#DC2626' },
  { id: 'Polytechnic', label: 'Polytechnic', icon: 'school-outline', color: '#0369A1' },
];

export function normalizeCollege(raw = {}) {
  const collegeId = raw._id || raw.collegeId || raw.id;
  const fees = Array.isArray(raw.coursesOffered)
    ? raw.coursesOffered
        .map((c) => Number(c?.courseFees || 0))
        .filter((n) => n > 0)
    : [];

  return {
    ...raw,
    _id: collegeId,
    collegeId,
    collegeName: raw.collegeName || '',
    collegeType: raw.category || raw.collegeType || '',
    category: raw.category || '',
    city: raw.district || raw.city || '',
    district: raw.district || '',
    state: raw.state || 'Tamil Nadu',
    thumbnailImage: raw.thumbnailImageUrl || raw.coverImageUrl || null,
    coverImage: raw.coverImageUrl || raw.thumbnailImageUrl || null,
    feeRange:
      fees.length > 0
        ? { minFee: Math.min(...fees), maxFee: Math.max(...fees) }
        : null,
  };
}

export async function getHomeFeedColleges({ category, district } = {}) {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (district) params.append('district', district);
  const qs = params.toString();

  const res = await apiRequest(`/colleges${qs ? `?${qs}` : ''}`);
  const list = Array.isArray(res?.data) ? res.data : [];
  return list.map(normalizeCollege);
}

export async function getCollegeDetails(collegeId) {
  if (!collegeId) return null;
  const res = await apiRequest(`/colleges/${collegeId}`);
  return res?.data ? normalizeCollege(res.data) : null;
}

export async function getCoursesList(collegeId = null, category = '') {
  if (collegeId) {
    const college = await getCollegeDetails(collegeId);
    const offered = Array.isArray(college?.coursesOffered)
      ? college.coursesOffered
      : [];
    return offered
      .filter((entry) => entry?.course && entry.status !== 'inactive')
      .map((entry) => ({
        courseId: entry.course._id || entry.course.id,
        collegeId: college.collegeId,
        collegeName: college.collegeName,
        courseName: entry.course.courseName || '',
        courseCode: entry.course.courseCode || '',
        stream: entry.course.category || college.category || '',
        courseLevel: entry.course.category || '',
        duration: entry.course.duration ? `${entry.course.duration} Years` : '—',
        annualFee: entry.courseFees || 0,
        seatsAvailable: entry.availableSeats || 0,
        eligibility: entry.eligibility || entry.course.description || 'Check college details',
      }));
  }

  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  const res = await apiRequest(`/courses${qs}`);
  const courses = Array.isArray(res?.courses) ? res.courses : [];
  return courses.map((crs) => ({
    courseId: crs._id || crs.id,
    collegeId: null,
    collegeName: crs.category || '',
    courseName: crs.courseName || '',
    courseCode: crs.courseCode || '',
    stream: crs.category || '',
    courseLevel: crs.category || '',
    duration: crs.duration ? `${crs.duration} Years` : '—',
    annualFee: null,
    seatsAvailable: null,
    eligibility: crs.description || 'Available across affiliated colleges',
  }));
}

export async function submitContactInquiry(payload) {
  return apiRequest('/contact', {
    method: 'POST',
    body: payload,
  });
}