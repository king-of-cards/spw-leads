import type { LeadChange } from "../types/history";
import { request, USE_MOCK } from "./client";

export const getLeadHistory = async (id: number): Promise<LeadChange[]> =>
  USE_MOCK ? [] : request<LeadChange[]>(`/leads/${id}/history`);
