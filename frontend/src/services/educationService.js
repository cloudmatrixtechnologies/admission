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

export function buildEducationPayload(form) {
  const educationLevel = LEVEL_TO_ENUM[form.educationLevel || form.level] || "school";
  const inferredClass =
    form.schoolClass ||
    (/12th|hsc/i.test(form.level || form.qualificationName || "")
      ? "12th"
      : /10th|sslc/i.test(form.level || form.qualificationName || "")
      ? "10th"
      : undefined);

  const payload = {
    educationLevel,
    status: form.status || "completed",
    ...(educationLevel === "school" && inferredClass ? { schoolClass: inferredClass } : {}),
    ...(form.qualificationName?.trim() ? { qualificationName: form.qualificationName.trim() } : {}),
    ...(form.courseName?.trim() ? { courseName: form.courseName.trim() } : {}),
    ...(form.streamOrGroup?.trim() || form.streamOrCourse?.trim()
      ? { streamOrGroup: (form.streamOrGroup || form.streamOrCourse).trim() }
      : {}),
    ...(form.boardOrUniversity?.trim() ? { boardOrUniversity: form.boardOrUniversity.trim() } : {}),
    ...(form.institutionName?.trim() || form.institution?.trim()
      ? { institutionName: (form.institutionName || form.institution).trim() }
      : {}),
    ...(form.completionYear || form.yearOfPassing
      ? { completionYear: Number(form.completionYear || form.yearOfPassing) }
      : {}),
    ...(form.percentage !== "" && form.percentage !== undefined
      ? { percentage: Number(form.percentage) }
      : {}),
    ...(form.cgpa !== "" && form.cgpa !== undefined ? { cgpa: Number(form.cgpa) } : {}),
    ...(form.gradingScale !== "" && form.gradingScale !== undefined
      ? { gradingScale: Number(form.gradingScale) }
      : {}),
    ...(typeof form.hasCurrentArrear === "boolean"
      ? { hasCurrentArrear: form.hasCurrentArrear }
      : {}),
    ...(form.currentArrearCount !== "" && form.currentArrearCount !== undefined
      ? { currentArrearCount: Number(form.currentArrearCount) }
      : {}),
  };

  return payload;
}

export function createStudentEducation(studentId, form) {
  return request(`/students/${studentId}/education`, {
    method: "POST",
    body: buildEducationPayload(form),
  });
}

export function updateStudentEducation(studentId, educationId, form) {
  return request(`/students/${studentId}/education/${educationId}`, {
    method: "PATCH",
    body: buildEducationPayload(form),
  });
}

export function deleteStudentEducation(studentId, educationId) {
  return request(`/students/${studentId}/education/${educationId}`, {
    method: "DELETE",
  });
}