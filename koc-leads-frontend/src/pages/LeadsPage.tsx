import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { USE_MOCK } from '../api/client'
import { getLeads } from '../api/leads'
import { LeadDetails } from '../components/leads/LeadDetails'
import { LeadFilterBar } from '../components/leads/LeadFilterBar'
import { LeadTable } from '../components/leads/LeadTable'
import { SheetTabs } from '../components/leads/SheetTabs'
import { Status } from '../components/Status'
import type { Lead, LeadFilters, RemarkFilter, Sheet } from '../types/lead'

const SHEETS: Sheet[] = ['sheet1', 'sheet2', 'sheet3']
const REMARKS: RemarkFilter[] = ['all', 'none', 'has']

/** Filters live in the page address, so refresh and the back button keep them */
function readFilters(params: URLSearchParams): LeadFilters {
  return {
    sheet: SHEETS.find((s) => s === params.get('sheet')) ?? 'sheet1',
    search: params.get('search') ?? '',
    owner: params.get('owner') ?? '',
    remark: REMARKS.find((r) => r === params.get('remark')) ?? 'all',
    from: params.get('from') ?? '',
    page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
  }
}

export function LeadsPage() {
  const [params, setParams] = useSearchParams()
  const [picked, setPicked] = useState<Lead>()
  const filters = readFilters(params)

  const { data, error, isPlaceholderData } = useQuery({
    queryKey: ['leads', filters],
    queryFn: () => getLeads(filters),
    // keep the old rows on screen while typing, but not when changing sheet
    placeholderData: (old, oldQuery) => {
      const oldFilters = oldQuery?.queryKey[1] as LeadFilters | undefined
      return oldFilters?.sheet === filters.sheet ? old : undefined
    },
  })

  const change = (changes: Partial<LeadFilters>) => {
    setPicked(undefined)
    const next = { ...filters, page: 1, ...changes }
    const address = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) {
      if (value && value !== 'all' && value !== 1) address.set(key, String(value))
    }
    setParams(address, { replace: true })
  }

  // Open the first lead once, then stay on it. Without this, a new lead arriving
  // at the top would close the lead someone is typing in.
  if (!picked && data?.items[0] && !isPlaceholderData) setPicked(data.items[0])
  const selected = data?.items.find((l) => l.id === picked?.id) ?? picked
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-[1_1_200px]">
          <h1 className="text-2xl font-semibold">Leads</h1>
          {USE_MOCK && <p className="text-[13px] text-muted">Sample customers. Changes reset when you reload.</p>}
        </div>
        <button type="button" className="btn-light" disabled title="Needs the backend">Export to Excel</button>
      </header>

      <SheetTabs
        active={filters.sheet}
        counts={data?.counts}
        onPick={(sheet) => change({ sheet, owner: '' })}
      />

      {!data ? (
        <Status error={error} />
      ) : (
        <>
          <section className="card flex flex-col gap-3.5">
            <LeadFilterBar filters={filters} owners={data.owners} onChange={change} />
            {error && <p role="alert" className="font-semibold text-bad">Could not refresh. {error.message}</p>}
            <LeadTable sheet={filters.sheet} leads={data.items} selectedId={selected?.id} onSelect={setPicked} />
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-body">
              <span>{data.total} leads. Click a name to open the lead.</span>
              {pages > 1 && (
                <span className="flex items-center gap-3">
                  <button type="button" className="btn-light" disabled={filters.page <= 1} onClick={() => change({ page: filters.page - 1 })}>Previous</button>
                  Page {filters.page} of {pages}
                  <button type="button" className="btn-light" disabled={filters.page >= pages} onClick={() => change({ page: filters.page + 1 })}>Next</button>
                </span>
              )}
            </div>
          </section>
          {selected && <LeadDetails lead={selected} />}
        </>
      )}
    </>
  )
}
