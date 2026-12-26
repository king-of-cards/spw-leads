interface Props {
  page: number;
  pageSize: number;
  total: number;
  onPick: (page: number) => void;
}

/** Shows which leads are on screen, with buttons to move between pages */
export function Pager({ page, pageSize, total, onPick }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 text-body">
      <span>
        {page > pages
          ? "No leads on this page"
          : `${first} to ${last} of ${total.toLocaleString("en-IN")} leads`}
      </span>
      {(pages > 1 || page > 1) && (
        <nav aria-label="Pages" className="flex items-center gap-2">
          <button
            type="button"
            className="btn-light"
            disabled={page <= 1}
            onClick={() => onPick(Math.min(page - 1, pages))}
          >
            Previous
          </button>
          <label className="flex items-center gap-2">
            Page
            <select
              className="min-h-11 rounded-[10px] border border-field bg-white px-2 font-semibold text-ink"
              value={Math.min(page, pages)}
              onChange={(e) => onPick(Number(e.target.value))}
            >
              {Array.from({ length: pages }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
            of {pages}
          </label>
          <button
            type="button"
            className="btn-light"
            disabled={page >= pages}
            onClick={() => onPick(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
