import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { USE_MOCK } from "../api/client";
import { exportAddress, getLeads } from "../api/leads";
import { LeadDialog } from "../components/leads/LeadDialog";
import { LeadFilterBar } from "../components/leads/LeadFilterBar";
import { LeadTable } from "../components/leads/LeadTable";
import { Pager } from "../components/leads/Pager";
import { SheetTabs } from "../components/leads/SheetTabs";
import { Status } from "../components/Status";
import { useUser } from "../lib/useUser";
import type { Role } from "../types/auth";
import type { Lead, LeadFilters, RemarkFilter, Sheet } from "../types/lead";

const SHEETS: Record<Role, Sheet[]> = {
  admin: ["sheet1", "sheet2", "sheet3"],
  chat: ["sheet1", "sheet2"],
  store: ["sheet3"],
};
const REMARKS: RemarkFilter[] = ["all", "none", "has"];

/** Filters live in the page address, so refresh and the back button keep them */
function readFilters(params: URLSearchParams, sheets: Sheet[]): LeadFilters {
  return {
    sheet: sheets.find((s) => s === params.get("sheet")) ?? sheets[0],
    search: params.get("search") ?? "",
    owner: params.get("owner") ?? "",
    remark: REMARKS.find((r) => r === params.get("remark")) ?? "all",
    from: params.get("from") ?? "",
    page: Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
  };
}

export function LeadsPage() {
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState<Lead>();
  const { user } = useUser();
  const sheets = SHEETS[user?.role ?? "chat"];
  const filters = readFilters(params, sheets);

  const { data, error } = useQuery({
    queryKey: ["leads", filters],
    queryFn: () => getLeads(filters),
    // keep the old rows on screen while typing, but not when changing sheet
    placeholderData: (old, oldQuery) => {
      const oldFilters = oldQuery?.queryKey[1] as LeadFilters | undefined;
      return oldFilters?.sheet === filters.sheet ? old : undefined;
    },
  });

  const change = (changes: Partial<LeadFilters>) => {
    const next = { ...filters, page: 1, ...changes };
    const address = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value && value !== "all" && value !== 1)
        address.set(key, String(value));
    }
    setParams(address, { replace: true });
  };

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-[1_1_200px]">
          <h1 className="text-2xl font-semibold">Leads</h1>
          {USE_MOCK && (
            <p className="text-[13px] text-muted">
              Sample customers. Changes reset when you reload.
            </p>
          )}
        </div>
        {user?.role === "admin" && !USE_MOCK && (
          <a
            href={exportAddress(filters)}
            download
            className="btn-light grid place-items-center"
          >
            Export to Excel
          </a>
        )}
      </header>

      <SheetTabs
        sheets={sheets}
        active={filters.sheet}
        counts={data?.counts}
        onPick={(sheet) => change({ sheet, owner: "" })}
      />

      {!data ? (
        <Status error={error} />
      ) : (
        <>
          <section className="card flex flex-col gap-3.5">
            <LeadFilterBar
              filters={filters}
              owners={data.owners}
              onChange={change}
            />
            {error && (
              <p role="alert" className="font-semibold text-bad">
                Could not refresh. {error.message}
              </p>
            )}
            <LeadTable
              key={`${filters.sheet}-${filters.page}`} // a new page starts from the top
              sheet={filters.sheet}
              leads={data.items}
              selectedId={picked?.id}
              onSelect={setPicked}
            />
            <Pager
              page={filters.page}
              pageSize={data.page_size}
              total={data.total}
              onPick={(page) => change({ page })}
            />
          </section>
          {picked && (
            <LeadDialog
              key={picked.id}
              lead={picked}
              onSaved={setPicked}
              onClose={() => setPicked(undefined)}
            />
          )}
        </>
      )}
    </>
  );
}
