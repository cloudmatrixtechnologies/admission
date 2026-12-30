import apiClient, {
  leadApi,
  getStudentIdFromLead,
  getLeadFamilyDetails,
} from "../api/apiClient";

const unwrapData = (res) => {
  if (!res || typeof res !== "object") return res;
  if ("data" in res && res.success !== undefined) return res.data;
  return res;
};

export function normalizeLead(raw) {
  if (!raw || typeof raw !== "object") return null;

  const doc = unwrapData(raw);
  const studentObj =
    doc.student && typeof doc.student === "object" ? doc.student : null;
  const studentId = getStudentIdFromLead(doc);

  return {
    ...doc,
    id: doc._id || doc.id,
    studentId,
    studentName: studentObj?.fullName || doc.studentName || "—",
    studentCode: studentObj?.studentId || doc.studentCode || "",
    parentUser: studentObj?.parentUser || null,
    interestedColleges: Array.isArray(doc.interestedColleges)
      ? doc.interestedColleges
      : [],
    interestedCourses: Array.isArray(doc.interestedCourses)
      ? doc.interestedCourses
      : [],
    callLogs: Array.isArray(doc.callLogs) ? doc.callLogs : [],
    followUps: Array.isArray(doc.followUps) ? doc.followUps : [],
    history: Array.isArray(doc.history) ? doc.history : [],
  };
}

export async function fetchLeads(filters = {}) {
  const raw = await leadApi.getLeads(filters);
  const payload = unwrapData(raw);

  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.leads)
      ? payload.leads
      : [];

  const leads = list.map(normalizeLead).filter(Boolean);

  if (Array.isArray(payload) || !payload?.pagination) {
    return leads;
  }

  return {
    leads,
    pagination: payload.pagination,
  };
}

export async function fetchLeadById(leadId) {
  const raw = await leadApi.getLeadById(leadId);
  return normalizeLead(raw);
}

export async function fetchLeadWithFamily(leadId) {
  const lead = await fetchLeadById(leadId);
  if (!lead?.studentId) {
    return {
      lead,
      family: null,
      familyStatus: "MISSING_STUDENT_ID",
    };
  }
  const familyResult = await getLeadFamilyDetails(lead);
  return {
    lead,
    family: familyResult.family,
    familyStatus: familyResult.reason, // null | "MISSING_STUDENT_ID" | "FORBIDDEN" | "NOT_FOUND"
  };
}

export async function createLead(payload) {
  const raw = await leadApi.createLead(payload);
  return normalizeLead(raw);
}

export async function assignLead(leadId, telecallerId) {
  const body =
    typeof telecallerId === "object" && telecallerId !== null
      ? telecallerId
      : { telecallerId };
  const raw = await leadApi.assignTelecaller(leadId, body);
  return normalizeLead(raw);
}

export async function shareLead(leadId, { adminId, adminRole }) {
  const raw = await leadApi.shareLead(leadId, { adminId, adminRole });
  return normalizeLead(raw);
}

export async function updateCallStatus(leadId, { callStatus, remarks = "" }) {
  const raw = await leadApi.updateCallStatus(leadId, { callStatus, remarks });
  return normalizeLead(raw);
}

export async function createCallLog(leadId, { outcome, remarks = "" }) {
  const raw = await leadApi.addCallLog(leadId, { outcome, remarks });
  const lead = normalizeLead(raw);
  return lead?.student !== undefined ? lead : raw;
}

export async function createFollowUp(leadId, { followUpDate, timeSlot, notes }) {
  const raw = await leadApi.addFollowUp(leadId, {
    followUpDate,
    timeSlot,
    notes,
  });
  const lead = normalizeLead(raw);
  return lead?.student !== undefined ? lead : raw;
}

export async function updateFollowUpStatus(leadId, followUpId, status) {
  const body =
    typeof status === "object" && status !== null ? status : { status };
  const raw = await leadApi.updateFollowUpStatus(leadId, followUpId, body);
  return unwrapData(raw);
}

export async function reviewLead(leadId, { decision, remarks = "" }) {
  const raw = await leadApi.reviewLead(leadId, { decision, remarks });
  return normalizeLead(raw);
}

export async function fetchCallHistory(filters = {}) {
  const raw = await leadApi.getCallHistory(filters);
  const payload = unwrapData(raw);

  return {
    counts: payload?.counts || {
      totalCalls: 0,
      connectedCalls: 0,
      followUpCalls: 0,
      notInterestedCalls: 0,
      busyCalls: 0,
      noAnswerCalls: 0,
    },
    count:
      payload?.count ?? (Array.isArray(payload?.data) ? payload.data.length : 0),
    data: Array.isArray(payload?.data) ? payload.data : [],
  };
}

export { apiClient, leadApi };