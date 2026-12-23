/** Shown while data is loading, or when a request fails */
export function Status({ error }: { error: Error | null }) {
  return (
    <div className="card" role="status">
      {error ? (
        <p className="font-semibold text-bad">Could not load the data. {error.message}</p>
      ) : (
        <p className="text-muted">Loading…</p>
      )}
    </div>
  )
}
