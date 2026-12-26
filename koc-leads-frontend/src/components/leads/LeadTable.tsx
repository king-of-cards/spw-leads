import type { Lead, Sheet } from "../../types/lead";
import { COLUMNS } from "./columns";

interface Props {
  sheet: Sheet;
  leads: Lead[];
  selectedId?: number;
  onSelect: (lead: Lead) => void;
}

export function LeadTable({ sheet, leads, selectedId, onSelect }: Props) {
  const columns = COLUMNS[sheet];
  return (
    // The table scrolls inside its own box, so both scrollbars stay on screen
    <div className="max-h-[70dvh] overflow-auto rounded-xl border border-line lg:max-h-[max(300px,calc(100dvh-325px))]">
      <table className="w-full whitespace-nowrap">
        <thead className="sticky top-0 z-20 bg-[#faf8fe] text-[13px] text-body shadow-[0_1px_0_var(--color-line)]">
          <tr>
            <th
              scope="col"
              className="sticky left-0 bg-[#faf8fe] px-3 py-2 text-left font-semibold"
            >
              Customer
            </th>
            {columns.map((c) => (
              <th
                key={c.title}
                scope="col"
                className="px-3 py-2 text-left font-semibold"
              >
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr
              key={lead.id}
              // selecting text to copy a phone number must not open the lead
              onClick={() =>
                !window.getSelection()?.toString() && onSelect(lead)
              }
              className={`group cursor-pointer border-t border-line hover:bg-brand-tint ${lead.id === selectedId ? "bg-brand-tint" : ""}`}
            >
              <th
                scope="row"
                className={`sticky left-0 z-10 max-w-44 px-3 py-1 text-left font-normal group-hover:bg-brand-tint sm:max-w-60 ${lead.id === selectedId ? "bg-brand-tint" : "bg-white"}`}
              >
                <button
                  type="button"
                  className="min-h-11 max-w-full text-left leading-tight font-bold text-brand hover:underline"
                >
                  <span className="block truncate">
                    {lead.fullname || "No name"}
                  </span>
                  <span className="block text-[13px] font-medium text-body">
                    {lead.phone}
                  </span>
                </button>
              </th>
              {columns.map((c) => (
                <td
                  key={c.title}
                  className="max-w-72 truncate px-3 py-1"
                  title={c.title === "Remark" ? c.show(lead) : undefined}
                >
                  {c.show(lead)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {leads.length === 0 && (
        <p className="p-6 text-center text-body">
          No leads match these filters
        </p>
      )}
    </div>
  );
}
