import { mockLeads } from "../data/mockLeads";
import { indianDay } from "../lib/format";
import type {
  Lead,
  LeadFilters,
  LeadPage,
  LeadUpdate,
  Sheet,
} from "../types/lead";
import { pause, request, USE_MOCK } from "./client";

const PAGE_SIZE = 50;
let savedLeads = [...mockLeads]; // changes stay until the page is reloaded

function queryOf(filters: LeadFilters): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== "all") query.set(key, String(value));
  }
  return query;
}

/** The link that downloads the filtered leads as Excel */
export const exportAddress = (filters: LeadFilters) =>
  `/api/leads/export?${queryOf(filters)}`;

export async function getLeads(filters: LeadFilters): Promise<LeadPage> {
  if (!USE_MOCK) return request<LeadPage>(`/leads?${queryOf(filters)}`);

  await pause();
  const search = filters.search.toLowerCase().replace(/\s/g, "");
  const matchesSearch = (l: Lead) =>
    [l.fullname, l.phone, l.pincode, l.order_id]
      .join("|")
      .toLowerCase()
      .replace(/\s/g, "")
      .includes(search);
  const found = savedLeads.filter(matchesSearch);
  const count = (sheet: Sheet) =>
    found.filter((l) => l.lead_type === sheet).length;
  const ownerOf = (l: Lead) => l.agent ?? l.branch;

  const matches = found.filter(
    (l) =>
      l.lead_type === filters.sheet &&
      (!filters.owner || ownerOf(l) === filters.owner) &&
      (filters.remark === "all" ||
        (filters.remark === "has") === Boolean(l.remark)) &&
      (!filters.from || indianDay(l.created_at) >= filters.from),
  );
  const owners = savedLeads
    .filter((l) => l.lead_type === filters.sheet)
    .map(ownerOf);
  const start = (filters.page - 1) * PAGE_SIZE;
  return {
    items: matches.slice(start, start + PAGE_SIZE),
    total: matches.length,
    page_size: PAGE_SIZE,
    counts: {
      sheet1: count("sheet1"),
      sheet2: count("sheet2"),
      sheet3: count("sheet3"),
    },
    owners: [...new Set(owners.filter((o) => o !== null))].sort(),
  };
}

export async function updateLead(
  id: number,
  changes: LeadUpdate,
): Promise<Lead> {
  if (!USE_MOCK) {
    return request<Lead>(`/leads/${id}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    });
  }

  await pause();
  const old = savedLeads.find((l) => l.id === id);
  if (!old) throw new Error("Lead not found");
  const updated: Lead = {
    ...old,
    ...changes,
    remark_updated_at:
      changes.remark !== old.remark
        ? new Date().toISOString()
        : old.remark_updated_at,
    executive:
      old.lead_type === "sheet3" ? (old.executive ?? "Store executive") : null,
  };
  savedLeads = savedLeads.map((l) => (l.id === id ? updated : l));
  return updated;
}
