import type { UploadResult } from "../../types/upload";

/** What the check found, or what was saved */
export function UploadReport({
  result,
  saved,
}: {
  result: UploadResult;
  saved: boolean;
}) {
  const { errors, ignored_columns: ignored } = result;
  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className={`rounded-xl px-4 py-3 font-semibold ${saved ? "bg-[#dff3ea] text-[#14553f]" : "bg-brand-tint text-brand"}`}
      >
        {saved
          ? `Saved ${result.saved_rows} of ${result.total_rows} rows`
          : `${result.good_rows} of ${result.total_rows} rows are ready to save. Nothing is saved yet.`}
      </p>
      {ignored.length > 0 && (
        <p className="text-body">
          These columns are not used: {ignored.join(", ")}
        </p>
      )}
      {errors.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">
            {errors.length} rows{" "}
            {saved ? "were not saved" : "have a problem and will be left out"}
          </h3>
          <div className="max-h-72 overflow-auto rounded-xl border border-line">
            <table className="w-full">
              <thead className="sticky top-0 bg-[#faf8fe] text-left text-[13px] text-body">
                <tr>
                  <th scope="col" className="w-28 px-3 py-2 font-semibold">
                    Row in file
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Problem
                  </th>
                </tr>
              </thead>
              <tbody>
                {errors.map((e) => (
                  <tr key={e.row_number} className="border-t border-line">
                    <td className="px-3 py-2 font-semibold">{e.row_number}</td>
                    <td className="px-3 py-2">{e.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
