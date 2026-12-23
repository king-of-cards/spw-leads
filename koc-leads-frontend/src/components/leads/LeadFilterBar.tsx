import type { LeadFilters, RemarkFilter } from '../../types/lead'

interface Props {
  filters: LeadFilters
  owners: string[]
  onChange: (changes: Partial<LeadFilters>) => void
}

export function LeadFilterBar({ filters, owners, onChange }: Props) {
  return (
    <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
      <label className="field-label">
        Search
        <input
          type="search" className="field" placeholder="Name, phone, pincode or order ID"
          value={filters.search} onChange={(e) => onChange({ search: e.target.value })}
        />
      </label>
      {filters.sheet !== 'sheet2' && (
        <label className="field-label">
          {filters.sheet === 'sheet1' ? 'Agent' : 'Branch'}
          <select className="field" value={filters.owner} onChange={(e) => onChange({ owner: e.target.value })}>
            <option value="">All</option>
            {owners.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      )}
      <label className="field-label">
        Remark
        <select className="field" value={filters.remark} onChange={(e) => onChange({ remark: e.target.value as RemarkFilter })}>
          <option value="all">All</option>
          <option value="none">No remark</option>
          <option value="has">Has remark</option>
        </select>
      </label>
      <label className="field-label">
        Created from
        <input type="date" className="field" value={filters.from} onChange={(e) => onChange({ from: e.target.value })} />
      </label>
    </div>
  )
}
