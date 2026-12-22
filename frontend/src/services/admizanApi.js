import apiClient, {
  request,
  loginAdmin,
  logoutAdmin,
  clearStoredAuthToken,
  leadApi,
  superAdminApi,
} from "./apiClient";

const LEADS_BASE = "/leads";

// Auth -> /api/auth/...
export const loginWithMobile = ({
  mobileNumber,
  mobileCountry = "IN",
  password,
}) =>
  loginAdmin({
    mobileNumber,
    mobileCountry,
    password,
    role: "student",
  });

export const loginSuperAdminWithMobile = ({
  mobileNumber,
  mobileCountry = "IN",
  password,
}) =>
  loginAdmin({
    mobileNumber,
    mobileCountry,
    password,
    role: "superAdmin",
    isSuperAdmin: true,
  });

export const fetchCurrentUser = () => request("/auth/me");

export const logoutSession = async () => {
  try {
    return await logoutAdmin();
  } catch {
    clearStoredAuthToken();
    return { success: true };
  }
};

// Super Admin -> /api/superAdmin/admins
export const createAdminAccountApi = (payload) =>
  superAdminApi.createAdmin(payload);

export const listAdminAccountsApi = (params = {}) =>
  superAdminApi.listAdmins(params);

// Leads -> /api/leads/...
export const createLeadApi = (payload) => leadApi.createLead(payload);

export const fetchLeadsApi = (filters = {}) => leadApi.getLeads(filters);

export const fetchLeadByIdApi = (leadId) => leadApi.getLeadById(leadId);

export const fetchLeadCallHistoryApi = (filters = {}) =>
  leadApi.getCallHistory(filters);

export const assignLeadTelecallerApi = (leadId, telecallerId) =>
  leadApi.assignTelecaller(leadId, { telecallerId });

export const shareLeadWithAdminApi = (leadId, { adminId, adminRole }) =>
  leadApi.shareLead(leadId, { adminId, adminRole });

export const updateLeadCallStatusApi = (leadId, { callStatus, remarks = "" }) =>
  leadApi.updateCallStatus(leadId, { callStatus, remarks });

export const addLeadCallLogApi = (leadId, { outcome, remarks = "" }) =>
  leadApi.addCallLog(leadId, { outcome, remarks });

export const addLeadFollowUpApi = (
  leadId,
  { followUpDate, timeSlot, notes = "" }
) => leadApi.addFollowUp(leadId, { followUpDate, timeSlot, notes });

export const updateLeadFollowUpStatusApi = (leadId, followUpId, status) =>
  leadApi.updateFollowUpStatus(leadId, followUpId, { status });

export const reviewLeadApi = (leadId, { decision, remarks = "" }) =>
  leadApi.reviewLead(leadId, { decision, remarks });

export { LEADS_BASE, apiClient };