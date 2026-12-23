import type { ReactNode } from 'react'

interface Props {
  title: string
  columns: string[]
  rows: (string | number)[][]
  action?: ReactNode
}

/** Simple table for the overview. The first column is text, the rest are numbers. */
export function SummaryTable({ title, columns, rows, action }: Props) {
  return (
    <section className="card">
      <div className="mb-2 flex min-h-11 items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        {action}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-line text-muted">
              {columns.map((c, i) => (
                <th key={c} scope="col" className={`py-3 pr-3 font-medium last:pr-0 ${i ? 'text-right' : 'text-left'}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...numbers]) => (
              <tr key={name} className="border-b border-line last:border-0">
                <th scope="row" className="py-3 pr-3 text-left font-semibold">{name}</th>
                {numbers.map((n, i) => (
                  <td key={columns[i + 1]} className="py-3 pr-3 text-right tabular-nums last:pr-0">{n}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
