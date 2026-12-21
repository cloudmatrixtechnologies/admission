import apiClient, {
  leadApi,
  getStudentIdFromLead,
  getLeadFamilyDetails,
} from "../api/apiClient";

export function normalizeLead(raw) {
  if (!raw || typeof raw !== "object") return null;

  const studentObj =
    raw.student && typeof raw.student === "object" ? raw.student : null;
  const studentId = getStudentIdFromLead(raw);

  return {
    ...raw,
    id: raw._id || raw.id,
    studentId,
    studentName: studentObj?.fullName || raw.studentName || "—",
    studentCode: studentObj?.studentId || raw.studentCode || "",
    parentUser: studentObj?.parentUser || null,
    interestedColleges: Array.isArray(raw.interestedColleges)
      ? raw.interestedColleges
      : [],
    interestedCourses: Array.isArray(raw.interestedCourses)
      ? raw.interestedCourses
      : [],
    callLogs: Array.isArray(raw.callLogs) ? raw.callLogs : [],
    followUps: Array.isArray(raw.followUps) ? raw.followUps : [],
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export async function fetchLeads(filters = {}) {
  const list = await leadApi.getLeads(filters);
  return Array.isArray(list) ? list.map(normalizeLead) : [];
}

export async function fetchLeadById(leadId) {
  const lead = await leadApi.getLeadById(leadId);
  return normalizeLead(lead);
}

export async function fetchLeadWithFamily(leadId) {
  const lead = await fetchLeadById(leadId);
  const familyResult = await getLeadFamilyDetails(lead);
  return {
    lead,
    family: familyResult.family,
    familyStatus: familyResult.reason, // null | "MISSING_STUDENT_ID" | "FORBIDDEN" | "NOT_FOUND"
  };
}

export async function createLead(payload) {
  const lead = await leadApi.createLead(payload);
  return normalizeLead(lead);
}

export async function assignLead(leadId, telecallerId) {
  const lead = await leadApi.assignTelecaller(leadId, { telecallerId });
  return normalizeLead(lead);
}

export async function shareLead(leadId, { adminId, adminRole }) {
  const lead = await leadApi.shareLead(leadId, { adminId, adminRole });
  return normalizeLead(lead);
}

export async function updateCallStatus(leadId, { callStatus, remarks = "" }) {
  const lead = await leadApi.updateCallStatus(leadId, { callStatus, remarks });
  return normalizeLead(lead);
}

export async function createCallLog(leadId, { outcome, remarks = "" }) {
  const res = await leadApi.addCallLog(leadId, { outcome, remarks });
  return res?.student ? normalizeLead(res) : res;
}

export async function createFollowUp(leadId, { followUpDate, timeSlot, notes }) {
  const res = await leadApi.addFollowUp(leadId, {
    followUpDate,
    timeSlot,
    notes,
  });
  return res?.student ? normalizeLead(res) : res;
}

export async function updateFollowUpStatus(leadId, followUpId, status) {
  return leadApi.updateFollowUpStatus(leadId, followUpId, { status });
}

export async function reviewLead(leadId, { decision, remarks = "" }) {
  const lead = await leadApi.reviewLead(leadId, { decision, remarks });
  return normalizeLead(lead);
}

export async function fetchCallHistory(filters = {}) {
  const payload = await leadApi.getCallHistory(filters);
  return {
    counts: payload?.counts || {
      totalCalls: 0,
      connectedCalls: 0,
      followUpCalls: 0,
      notInterestedCalls: 0,
      busyCalls: 0,
      noAnswerCalls: 0,
    },
    count: payload?.count ?? (Array.isArray(payload?.data) ? payload.data.length : 0),
    data: Array.isArray(payload?.data) ? payload.data : [],
  };
}

export { apiClient, leadApi };