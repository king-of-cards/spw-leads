import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { checkFile, saveFile, templateAddress } from "../api/uploads";
import { PastUploads } from "../components/upload/PastUploads";
import { UploadReport } from "../components/upload/UploadReport";
import { UPLOAD_TYPES } from "../components/upload/uploadTypes";
import type { UploadType } from "../types/upload";

const MAX_SIZE = 5 * 1024 * 1024; // the backend refuses anything larger

function problemWith(file: File): string {
  if (!/\.(xlsx|csv)$/i.test(file.name)) return "Choose an .xlsx or .csv file";
  return file.size > MAX_SIZE
    ? "The file is larger than 5 MB. Split it into smaller files"
    : "";
}

/** Admin only. First the file is checked, and then the good rows are saved. */
export function UploadPage() {
  const [type, setType] = useState<UploadType>("new_leads");
  const [file, setFile] = useState<File>();
  const queryClient = useQueryClient();
  const check = useMutation({
    mutationFn: (chosen: File) => checkFile(type, chosen),
  });
  const save = useMutation({
    mutationFn: (chosen: File) => saveFile(type, chosen),
    onSuccess: () => {
      setFile(undefined); // the same file cannot be saved twice by mistake
      for (const key of ["uploads", "leads", "dashboard", "work"])
        queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
  const busy = check.isPending || save.isPending;
  const fileProblem = file ? problemWith(file) : "";
  const problem = fileProblem || save.error?.message || check.error?.message;

  const startAgain = () => {
    check.reset();
    save.reset();
  };

  return (
    <>
      <h1 className="text-2xl font-semibold">Bulk upload</h1>
      <section className="card flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="field-label w-full sm:w-72">
            What do you want to do?
            <select
              className="field"
              value={type}
              disabled={busy}
              onChange={(e) => {
                setType(e.target.value as UploadType);
                startAgain();
              }}
            >
              {Object.entries(UPLOAD_TYPES).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <a
            href={templateAddress(type)}
            download
            className="btn-light grid place-items-center"
          >
            Download template
          </a>
        </div>
        <p className="text-body">
          {UPLOAD_TYPES[type].about} An empty cell never erases a saved value.
          Up to 5,000 rows in one file.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label
            className={`btn-light grid place-items-center focus-within:outline-2 focus-within:outline-brand ${busy ? "opacity-60" : "cursor-pointer"}`}
          >
            Choose file
            <input
              type="file"
              accept=".xlsx,.csv"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = ""; // so the same file can be chosen again after fixing it
                if (!chosen) return;
                setFile(chosen);
                startAgain();
              }}
            />
          </label>
          <span className="min-w-0 wrap-anywhere">
            {file?.name ?? "No file chosen"}
          </span>
          {file && !fileProblem && !check.data && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => check.mutate(file)}
            >
              {check.isPending ? "Checking…" : "Check file"}
            </button>
          )}
        </div>

        {problem && (
          <p
            role="alert"
            className="rounded-[10px] bg-[#fdeeee] px-3 py-2.5 font-semibold text-bad"
          >
            {problem}
          </p>
        )}
        {save.data ? (
          <UploadReport result={save.data} saved />
        ) : (
          check.data &&
          file && (
            <>
              <UploadReport result={check.data} saved={false} />
              {check.data.good_rows > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => save.mutate(file)}
                  >
                    {save.isPending
                      ? "Saving…"
                      : `Save ${check.data.good_rows} rows`}
                  </button>
                  {save.isPending && (
                    <span className="text-body">
                      Keep this page open. A big file can take a few minutes.
                    </span>
                  )}
                </div>
              )}
            </>
          )
        )}
      </section>
      <PastUploads />
    </>
  );
}
