import { useState } from 'react'
import type { Range, ReceivedPoint } from '../../types/dashboard'

const RANGES: { key: Range; label: string }[] = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
]

const SERIES = [
  { key: 'sheet3', label: 'Sheet 3, 10% off for stores', color: 'bg-lilac' },
  { key: 'sheet2', label: 'Sheet 2, chat support', color: 'bg-sand' },
  { key: 'sheet1', label: 'Sheet 1, 40% off', color: 'bg-brand' },
] as const // drawn from top to bottom

const totalOf = (p: ReceivedPoint) => p.sheet1 + p.sheet2 + p.sheet3

/** Rounds the largest bar up to a clean number, such as 83 to 100 */
function topOfScale(largest: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(largest, 10)))
  return ([1, 2, 4, 5, 8, 10].find((step) => step * power >= largest) ?? 10) * power
}

export function LeadsChart({ received }: { received: Record<Range, ReceivedPoint[]> }) {
  const [range, setRange] = useState<Range>('day')
  const points = received[range]
  const top = topOfScale(Math.max(0, ...points.map(totalOf)))

  return (
    <section className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Leads received</h2>
        <div className="flex gap-2">
          {RANGES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={range === key}
              onClick={() => setRange(key)}
              className={`min-h-11 rounded-full border px-5 font-semibold ${
                range === key ? 'border-brand bg-brand-soft text-brand' : 'border-line text-body'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4.5 gap-y-1.5 text-[13px] text-body">
        {[...SERIES].reverse().map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-full ${s.color}`} />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="overflow-x-auto">
        <div className="flex min-w-115 gap-2.5 pt-6">
          <div className="flex h-110 flex-col justify-between text-right text-xs text-muted" aria-hidden="true">
            {[1, 0.75, 0.5, 0.25, 0].map((part) => (
              <span key={part} className="-my-2 leading-4">{top * part}</span>
            ))}
          </div>
          <ol className="flex min-w-0 flex-1 gap-1">
            {points.map((p) => (
              <li
                key={p.label}
                className="min-w-0 flex-1"
                title={`${p.label}: Sheet 1 ${p.sheet1}, Sheet 2 ${p.sheet2}, Sheet 3 ${p.sheet3}`}
              >
                <div className="flex h-110 flex-col items-center justify-end border-b border-line">
                  <span className="-mt-5 text-xs leading-5 font-semibold">{totalOf(p)}</span>
                  <div
                    className={`flex w-[70%] shrink-0 flex-col overflow-hidden rounded-t-md ${
                      range === 'month' ? 'max-w-21' : 'max-w-7'
                    }`}
                    style={{ height: `${(totalOf(p) / top) * 100}%` }}
                  >
                    {SERIES.map((s) => (
                      <div key={s.key} className={s.color} style={{ flex: `${p[s.key]} 0 0` }} />
                    ))}
                  </div>
                </div>
                <span className="block pt-1 text-center text-xs whitespace-nowrap text-body">{p.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
