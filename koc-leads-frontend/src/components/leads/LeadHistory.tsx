import { useQuery } from "@tanstack/react-query";
import { getLeadHistory } from "../../api/history";
import { dateTime, rupees, sentenceCase } from "../../lib/format";
import type { LeadChange } from "../../types/history";

const FIELD = {
  converted: "Converted",
  amount: "Amount",
  order_id: "Order ID",
  remark: "Remark",
};

function show(field: LeadChange["field"], value: string | null): string {
  if (!value) return "empty";
  if (field === "amount") return rupees(Number(value));
  return field === "converted" ? sentenceCase(value) : value;
}

/** Every change saved in the app, the newest first */
export function LeadHistory({ leadId }: { leadId: number }) {
  const { data, error } = useQuery({
    queryKey: ["lead-history", leadId],
    queryFn: () => getLeadHistory(leadId),
  });
  return (
    <section>
      <h3 className="mb-2 text-base font-semibold">Changes made in the app</h3>
      {!data ? (
        <p role="status" className={error ? "text-bad" : "text-body"}>
          {error ? error.message : "Loading…"}
        </p>
      ) : data.length === 0 ? (
        <p className="text-body">No changes yet</p>
      ) : (
        <ol className="max-h-60 overflow-y-auto rounded-xl border border-line">
          {data.map((c) => (
            <li
              key={c.id}
              className="border-b border-line px-3 py-2 last:border-0"
            >
              <p className="text-[13px] text-body">
                {dateTime(c.changed_at)}, {c.changed_by ?? "Unknown"}
              </p>
              <p className="wrap-anywhere">
                <span className="font-semibold">{FIELD[c.field]}:</span>{" "}
                {show(c.field, c.old_value)} → {show(c.field, c.new_value)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
