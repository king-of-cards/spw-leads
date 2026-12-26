import { useQuery } from "@tanstack/react-query";
import { getPastUploads } from "../../api/uploads";
import { dateTime } from "../../lib/format";
import { Status } from "../Status";
import { UPLOAD_TYPES } from "./uploadTypes";

const COLUMNS = [
  "File",
  "Type",
  "Rows",
  "Saved",
  "Not saved",
  "Uploaded by",
  "Time",
];

export function PastUploads() {
  const { data, error } = useQuery({
    queryKey: ["uploads"],
    queryFn: getPastUploads,
  });
  if (!data) return <Status error={error} />;
  return (
    <section className="card">
      <h2 className="mb-3 text-xl font-semibold">Past uploads</h2>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-[#faf8fe] text-left text-[13px] text-body">
            <tr>
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className="px-3 py-2 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id} className="border-t border-line">
                <th
                  scope="row"
                  className="max-w-72 truncate px-3 py-2 text-left font-semibold"
                  title={u.file_name}
                >
                  {u.file_name}
                </th>
                <td className="px-3 py-2">
                  {UPLOAD_TYPES[u.upload_type].label}
                </td>
                <td className="px-3 py-2">{u.total_rows}</td>
                <td className="px-3 py-2">{u.saved_rows}</td>
                <td className="px-3 py-2">{u.error_rows}</td>
                <td className="px-3 py-2">{u.uploaded_by}</td>
                <td className="px-3 py-2">{dateTime(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && (
          <p className="p-6 text-center text-body">No uploads yet</p>
        )}
      </div>
    </section>
  );
}
