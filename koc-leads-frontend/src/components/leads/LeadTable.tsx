import type { Lead, Sheet } from '../../types/lead'
import { COLUMNS } from './columns'

interface Props {
  sheet: Sheet
  leads: Lead[]
  selectedId?: number
  onSelect: (lead: Lead) => void
}

export function LeadTable({ sheet, leads, selectedId, onSelect }: Props) {
  const columns = COLUMNS[sheet]
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full whitespace-nowrap">
        <thead className="bg-[#faf8fe] text-[13px] text-body">
          <tr>
            {['Customer', ...columns.map((c) => c.title)].map((title) => (
              <th key={title} scope="col" className="p-3 text-left font-semibold">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id} className={`border-t border-line ${lead.id === selectedId ? 'bg-brand-tint' : ''}`}>
              <th scope="row" className="px-3 py-1.5 text-left font-normal">
                <button type="button" onClick={() => onSelect(lead)} className="min-h-11 text-left font-bold text-brand hover:underline">
                  {lead.fullname || 'No name'}
                  <span className="block text-[13px] font-medium text-body">{lead.phone}</span>
                </button>
              </th>
              {columns.map((c) => (
                <td key={c.title} className="max-w-72 truncate p-3" title={c.title === 'Remark' ? c.show(lead) : undefined}>
                  {c.show(lead)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {leads.length === 0 && <p className="p-6 text-center text-body">No leads match these filters</p>}
    </div>
  )
}
