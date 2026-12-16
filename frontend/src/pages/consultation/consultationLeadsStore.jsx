export const MANAGER_ASSIGN_STORAGE_KEY = "admizan_manager_assign_leads_v1";
export const CONSULTATION_STORAGE_KEY = "admizan_consultation_leads_v1";
export const CONSULTATION_LEADS_EVENT = "admizan:consultation-leads-updated";

export const DEFAULT_CONSULTATION_LEADS = [
  {
    id: "AP-2001",
    name: "Arun Kumar",
    stream: "B.E. CSE / AI & DS",
    recommendedCollege: "-",
    marks: "85% / 88%",
    nextFollowUp: "2026-11-29",
    status: "Pending",
    assignedByManager: true,
    consultationAdmin: "Meenakshi Sundaram",
    notes: "",
  },
  {
    id: "AP-2002",
    name: "Priya S",
    stream: "B.Sc. Computer Science",
    recommendedCollege: "XYZ Arts & Science College",
    marks: "78% / 82%",
    nextFollowUp: "2026-11-28",
    status: "In Counselling",
    assignedByManager: true,
    consultationAdmin: "Karthik Raja",
    notes: "",
  },
  {
    id: "AP-2003",
    name: "Vignesh R",
    stream: "B.E. ECE",
    recommendedCollege: "ABC Engineering College",
    marks: "92% / 90%",
    nextFollowUp: "2026-11-30",
    status: "Recommended",
    assignedByManager: true,
    consultationAdmin: "Meenakshi Sundaram",
    notes: "",
  },
  {
    id: "AP-2004",
    name: "Kavya M",
    stream: "B.Tech IT",
    recommendedCollege: "LMN Engineering College",
    marks: "88% / 91%",
    nextFollowUp: "2026-11-29",
    status: "Recommended",
    assignedByManager: true,
    consultationAdmin: "Meenakshi Sundaram",
    notes: "",
  },
  {
    id: "AP-2005",
    name: "Dinesh K",
    stream: "Diploma (Mechanical)",
    recommendedCollege: "-",
    marks: "80% / -",
    nextFollowUp: "-",
    status: "Not Interested",
    assignedByManager: false,
    consultationAdmin: "Ananya Nair",
    notes: "",
  },
];

export function loadConsultationLeads() {
  let saved = [];
  try {
    const rawC = localStorage.getItem(CONSULTATION_STORAGE_KEY);
    if (rawC) {
      const parsedC = JSON.parse(rawC);
      if (Array.isArray(parsedC) && parsedC.length > 0) {
        saved = parsedC;
      }
    }
  } catch {
    // Ignore storage read error
  }

  const baseList = saved.length > 0 ? saved : DEFAULT_CONSULTATION_LEADS;
  const map = new Map(baseList.map((item) => [item.id, item]));

  try {
    const rawM = localStorage.getItem(MANAGER_ASSIGN_STORAGE_KEY);
    if (rawM) {
      const managerLeads = JSON.parse(rawM);
      if (Array.isArray(managerLeads)) {
        managerLeads.forEach((mLead) => {
          const hasConsultationAssign =
            Boolean(mLead?.assignedConsultationAdmin) ||
            Boolean(
              mLead?.consultationAdmin && mLead.consultationAdmin !== "Unassigned"
            );
          if (!hasConsultationAssign) return;

          const existing = map.get(mLead.id);
          const caName =
            mLead.assignedConsultationAdmin ||
            mLead.consultationAdmin ||
            "Consultation Admin";

          map.set(mLead.id, {
            id: mLead.id,
            name: mLead.name || existing?.name || "Student",
            stream: mLead.course || existing?.stream || "General Stream",
            recommendedCollege:
              existing?.recommendedCollege && existing.recommendedCollege !== "-"
                ? existing.recommendedCollege
                : mLead.college || "-",
            marks:
              mLead.tenth != null && mLead.twelfth != null
                ? `${mLead.tenth}% / ${mLead.twelfth}%`
                : existing?.marks || "-",
            nextFollowUp: existing?.nextFollowUp || "2026-12-18",
            status: existing?.status || "Pending",
            assignedByManager: true,
            consultationAdmin: caName,
            notes: existing?.notes || "",
          });
        });
      }
    }
  } catch {
    // Ignore manager storage error
  }

  return Array.from(map.values());
}

export function saveConsultationLeads(nextLeads) {
  try {
    localStorage.setItem(CONSULTATION_STORAGE_KEY, JSON.stringify(nextLeads));
    window.dispatchEvent(new Event(CONSULTATION_LEADS_EVENT));
  } catch {
    // Ignore storage write error
  }
}

export function getConsultationStatusClass(status) {
  if (status === "Recommended") return "recommended";
  if (status === "In Counselling") return "progress";
  if (status === "Not Interested") return "not-interested";
  return "pending";
}