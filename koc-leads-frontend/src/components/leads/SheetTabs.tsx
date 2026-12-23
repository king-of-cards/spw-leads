import type { Sheet } from '../../types/lead'

const TABS: { sheet: Sheet; name: string; about: string }[] = [
  { sheet: 'sheet1', name: 'Sheet 1', about: '40% off leads' },
  { sheet: 'sheet2', name: 'Sheet 2', about: 'Chat support leads' },
  { sheet: 'sheet3', name: 'Sheet 3', about: '10% off store leads' },
]

interface Props {
  active: Sheet
  counts?: Record<Sheet, number>
  onPick: (sheet: Sheet) => void
}

export function SheetTabs({ active, counts, onPick }: Props) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-3">
      {TABS.map(({ sheet, name, about }) => {
        const on = sheet === active
        return (
          <button
            key={sheet}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(sheet)}
            className={`flex items-center justify-between gap-3 rounded-[14px] border px-4.5 py-4 text-left ${
              on ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-field'
            }`}
          >
            <span>
              <span className="block text-base font-bold">{name}</span>
              {about}
            </span>
            <span className="text-2xl font-bold">{counts ? counts[sheet].toLocaleString('en-IN') : '…'}</span>
          </button>
        )
      })}
    </div>
  )
}
