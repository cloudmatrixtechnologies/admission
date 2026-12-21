import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchLeads,
  assignLead,
  shareLead,
  updateCallStatus,
  createCallLog,
  createFollowUp,
  updateFollowUpStatus,
  reviewLead,
} from "../services/leadsService";

export function useLeads(initialFilters = {}) {
  const stableInitial = useMemo(
    () => initialFilters,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(initialFilters)]
  );
  const [filters, setFilters] = useState(stableInitial);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState("");

  const loadLeads = useCallback(
    async (overrideFilters = filters) => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchLeads(overrideFilters);
        setLeads(data);
        return data;
      } catch (err) {
        setError(err?.data?.message || err?.message || "Failed to load leads.");
        return [];
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadLeads(filters);
  }, [filters, loadLeads]);

  const replaceLead = (updated) => {
    if (!updated?.id) return;
    setLeads((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const runMutation = async (fn) => {
    setMutating(true);
    setError("");
    try {
      return await fn();
    } catch (err) {
      setError(err?.data?.message || err?.message || "Action failed.");
      throw err;
    } finally {
      setMutating(false);
    }
  };

  return {
    leads,
    filters,
    setFilters,
    loading,
    mutating,
    error,
    reload: () => loadLeads(filters),
    assignTelecaller: (leadId, telecallerId) =>
      runMutation(async () => {
        const updated = await assignLead(leadId, telecallerId);
        replaceLead(updated);
        return updated;
      }),
    shareWithAdmin: (leadId, adminId, adminRole) =>
      runMutation(async () => {
        const updated = await shareLead(leadId, { adminId, adminRole });
        replaceLead(updated);
        return updated;
      }),
    setCallStatus: (leadId, callStatus, remarks) =>
      runMutation(async () => {
        const updated = await updateCallStatus(leadId, { callStatus, remarks });
        replaceLead(updated);
        return updated;
      }),
    addCallLog: (leadId, outcome, remarks) =>
      runMutation(async () => {
        const res = await createCallLog(leadId, { outcome, remarks });
        if (res?.id) replaceLead(res);
        return res;
      }),
    addFollowUp: (leadId, payload) =>
      runMutation(async () => {
        const res = await createFollowUp(leadId, payload);
        if (res?.id) replaceLead(res);
        return res;
      }),
    setFollowUpStatus: (leadId, followUpId, status) =>
      runMutation(async () => {
        await updateFollowUpStatus(leadId, followUpId, status);
        return loadLeads(filters);
      }),
    review: (leadId, decision, remarks) =>
      runMutation(async () => {
        const updated = await reviewLead(leadId, { decision, remarks });
        replaceLead(updated);
        return updated;
      }),
  };
}