import { dateTime, rupees } from "../../lib/format";
import type { PersonWork } from "../../types/work";

const COLUMNS = [
  "Leads updated",
  "Leads",
  "With remark",
  "Waiting",
  "Orders",
  "Order amount",
  "Last update",
];

interface Props {
  title: string;
  people: PersonWork[];
  onOpen: (id: number) => void;
}

export function TeamTable({ title, people, onOpen }: Props) {
  return (
    <section className="card">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-[#faf8fe] text-[13px] text-body">
            <tr>
              <th scope="col" className="p-3 text-left font-semibold">
                Name
              </th>
              {COLUMNS.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className="p-3 text-right font-semibold"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {people.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <th scope="row" className="px-3 py-1.5 text-left font-normal">
                  <button
                    type="button"
                    onClick={() => onOpen(p.id)}
                    className="min-h-11 text-left font-bold text-brand hover:underline"
                  >
                    {p.name}
                    {p.branch && (
                      <span className="block text-[13px] font-medium text-body">
                        {p.branch}
                      </span>
                    )}
                  </button>
                </th>
                <td className="p-3 text-right font-semibold">{p.updated}</td>
                <td className="p-3 text-right">{p.leads}</td>
                <td className="p-3 text-right">{p.with_remark}</td>
                <td className="p-3 text-right">{p.waiting}</td>
                <td className="p-3 text-right">{p.orders}</td>
                <td className="p-3 text-right">{rupees(p.amount)}</td>
                <td className="p-3 text-right">{dateTime(p.last_update)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {people.length === 0 && (
          <p className="p-6 text-center text-body">Nobody here yet</p>
        )}
      </div>
    </section>
  );
}
