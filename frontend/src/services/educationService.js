import { request } from "../services/apiClient";

const LEVEL_TO_ENUM = {
  "School (10th / SSLC)": "school",
  "School (12th / HSC)": "school",
  "School (10th)": "school",
  "School (12th)": "school",
  school: "school",
  diploma: "diploma",
  Diploma: "diploma",
  iti: "iti",
  ITI: "iti",
  ug: "ug",
  "Undergraduate (UG)": "ug",
  UG: "ug",
  pg: "pg",
  "Postgraduate (PG)": "pg",
  PG: "pg",
};

function toNumberOrUndefined(val, { integer = false } = {}) {
  if (val === "" || val === null || val === undefined) return undefined;
  const num = Number(val);
  if (Number.isNaN(num) || !Number.isFinite(num)) return undefined;
  return integer ? Math.trunc(num) : num;
}

function cleanText(val) {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeSubjectMarks(items) {
  if (!Array.isArray(items)) return undefined;
  const cleaned = items
    .map((item) => {
      const subjectName = cleanText(item?.subjectName);
      const marksObtained = toNumberOrUndefined(item?.marksObtained);
      const maximumMarks = toNumberOrUndefined(item?.maximumMarks);
      if (
        !subjectName ||
        marksObtained === undefined ||
        maximumMarks === undefined ||
        marksObtained > maximumMarks
      ) {
        return null;
      }
      return { subjectName, marksObtained, maximumMarks };
    })
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizePeriodResults(items, periodKey, includePhaseName = false) {
  if (!Array.isArray(items)) return undefined;
  const cleaned = items
    .map((item) => {
      const periodNumber = toNumberOrUndefined(item?.[periodKey], { integer: true });
      if (periodNumber === undefined || periodNumber < 1) return null;

      const sgpa = toNumberOrUndefined(item?.sgpa);
      const cgpa = toNumberOrUndefined(item?.cgpa);
      const maximumGradePoint = toNumberOrUndefined(item?.maximumGradePoint);
      const gradingScale = toNumberOrUndefined(item?.gradingScale);
      const marksObtained = toNumberOrUndefined(item?.marksObtained);
      const maximumMarks = toNumberOrUndefined(item?.maximumMarks);
      const percentage = toNumberOrUndefined(item?.percentage);
      const subjectMarks = sanitizeSubjectMarks(item?.subjectMarks);
      const hasArrear = typeof item?.hasArrear === "boolean" ? item.hasArrear : undefined;
      const arrearCount = toNumberOrUndefined(item?.arrearCount, { integer: true });
      const phaseName = includePhaseName ? cleanText(item?.phaseName) : undefined;

      return {
        [periodKey]: periodNumber,
        ...(phaseName !== undefined ? { phaseName } : {}),
        ...(sgpa !== undefined ? { sgpa } : {}),
        ...(cgpa !== undefined ? { cgpa } : {}),
        ...(maximumGradePoint !== undefined ? { maximumGradePoint } : {}),
        ...(gradingScale !== undefined ? { gradingScale } : {}),
        ...(marksObtained !== undefined ? { marksObtained } : {}),
        ...(maximumMarks !== undefined ? { maximumMarks } : {}),
        ...(percentage !== undefined ? { percentage } : {}),
        ...(subjectMarks !== undefined ? { subjectMarks } : {}),
        ...(hasArrear !== undefined ? { hasArrear } : {}),
        ...(arrearCount !== undefined ? { arrearCount } : {}),
      };
    })
    .filter(Boolean);

  return cleaned.length > 0 ? cleaned : undefined;
}

export function buildEducationPayload(form = {}) {
  const educationLevel =
    LEVEL_TO_ENUM[form.educationLevel || form.level] || "school";

  const inferredClass =
    form.schoolClass ||
    (/12th|hsc/i.test(form.level || form.qualificationName || "")
      ? "12th"
      : /10th|sslc/i.test(form.level || form.qualificationName || "")
      ? "10th"
      : undefined);

  const isSchool = educationLevel === "school";
  const resultStructure = !isSchool ? form.resultStructure : undefined;

  const qualificationName = cleanText(form.qualificationName);
  const courseName = cleanText(form.courseName);
  const streamOrGroup = cleanText(form.streamOrGroup ?? form.streamOrCourse);
  const boardOrUniversity = cleanText(form.boardOrUniversity);
  const institutionName = cleanText(form.institutionName ?? form.institution);

  const startYear = toNumberOrUndefined(form.startYear, { integer: true });
  const completionYear = toNumberOrUndefined(
    form.completionYear ?? form.yearOfPassing,
    { integer: true }
  );
  const totalMarksObtained = toNumberOrUndefined(form.totalMarksObtained);
  const maximumTotalMarks = toNumberOrUndefined(form.maximumTotalMarks);
  const percentage = toNumberOrUndefined(form.percentage);
  const cgpa = toNumberOrUndefined(form.cgpa);
  const gradingScale = toNumberOrUndefined(form.gradingScale);

  const hasCurrentArrear =
    typeof form.hasCurrentArrear === "boolean" ? form.hasCurrentArrear : undefined;
  const rawArrearCount = toNumberOrUndefined(form.currentArrearCount, {
    integer: true,
  });
  const currentArrearCount =
    hasCurrentArrear === false ? 0 : rawArrearCount;

  const subjectMarks = sanitizeSubjectMarks(form.subjectMarks);
  const semesterResults =
    !isSchool && resultStructure === "semester"
      ? sanitizePeriodResults(form.semesterResults, "semesterNumber", false)
      : undefined;
  const yearResults =
    !isSchool && resultStructure === "year"
      ? sanitizePeriodResults(form.yearResults, "yearNumber", false)
      : undefined;
  const professionalPhaseResults =
    !isSchool && resultStructure === "professionalPhase"
      ? sanitizePeriodResults(form.professionalPhaseResults, "phaseNumber", true)
      : undefined;

  return {
    educationLevel,
    status: form.status || "completed",
    ...(isSchool && inferredClass ? { schoolClass: inferredClass } : {}),
    ...(qualificationName !== undefined ? { qualificationName } : {}),
    ...(courseName !== undefined ? { courseName } : {}),
    ...(streamOrGroup !== undefined ? { streamOrGroup } : {}),
    ...(boardOrUniversity !== undefined ? { boardOrUniversity } : {}),
    ...(institutionName !== undefined ? { institutionName } : {}),
    ...(startYear !== undefined ? { startYear } : {}),
    ...(completionYear !== undefined ? { completionYear } : {}),
    ...(totalMarksObtained !== undefined ? { totalMarksObtained } : {}),
    ...(maximumTotalMarks !== undefined ? { maximumTotalMarks } : {}),
    ...(percentage !== undefined ? { percentage } : {}),
    ...(cgpa !== undefined ? { cgpa } : {}),
    ...(gradingScale !== undefined ? { gradingScale } : {}),
    ...(subjectMarks !== undefined ? { subjectMarks } : {}),
    ...(hasCurrentArrear !== undefined ? { hasCurrentArrear } : {}),
    ...(currentArrearCount !== undefined ? { currentArrearCount } : {}),
    ...(!isSchool && resultStructure ? { resultStructure } : {}),
    ...(semesterResults !== undefined ? { semesterResults } : {}),
    ...(yearResults !== undefined ? { yearResults } : {}),
    ...(professionalPhaseResults !== undefined ? { professionalPhaseResults } : {}),
  };
}

export function createStudentEducation(studentId, form) {
  if (!studentId) {
    return Promise.reject(new Error("Missing studentId for education record."));
  }
  return request(`/students/${studentId}/education`, {
    method: "POST",
    body: buildEducationPayload(form),
  });
}

export function updateStudentEducation(studentId, educationId, form) {
  if (!studentId || !educationId) {
    return Promise.reject(
      new Error("Missing studentId or educationId for education update.")
    );
  }
  return request(`/students/${studentId}/education/${educationId}`, {
    method: "PATCH",
    body: buildEducationPayload(form),
  });
}

export function deleteStudentEducation(studentId, educationId) {
  if (!studentId || !educationId) {
    return Promise.reject(
      new Error("Missing studentId or educationId for education deletion.")
    );
  }
  return request(`/students/${studentId}/education/${educationId}`, {
    method: "DELETE",
  });
}