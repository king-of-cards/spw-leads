import { INDIA_STATES } from '../../data/indiaStates'

// Dot position, label position and label side for each store city, on a 612 x 696 map
const CITIES = [
  { name: 'Hubballi', dot: [147, 511], line: [110, 497], text: [104, 502], side: 'end' },
  { name: 'Chitradurga', dot: [173, 535], line: [110, 540], text: [104, 547], side: 'end' },
  { name: 'Mysore', dot: [179, 577], line: [122, 584], text: [116, 592], side: 'end' },
  { name: 'Bengaluru', dot: [198, 562], line: [292, 588], text: [298, 595], side: 'start' },
  { name: 'Hyderabad', dot: [216, 466], line: [330, 522], text: [336, 529], side: 'start' },
  { name: 'Visakhapatnam', dot: [316, 460], line: [352, 462], text: [358, 469], side: 'start' },
] as const

/** More leads, darker colour */
function shade(leads: number): string {
  if (leads === 0) return '#e9ddf8'
  if (leads < 25) return '#d3bdf0'
  if (leads < 60) return '#a983db'
  if (leads < 90) return '#7c4bbe'
  return '#5b2393'
}

interface Props {
  states: Record<string, number>
  stores: Record<string, number>
}

export function IndiaMap({ states, stores }: Props) {
  const topStates = INDIA_STATES.map((s) => ({ ...s, leads: states[s.code] ?? 0 }))
    .sort((a, b) => b.leads - a.leads)
    .slice(0, 4)

  return (
    <section className="card flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-semibold">Leads across India</h2>
        <p className="text-muted">State colour shows all leads. Dots show 10% leads sent to stores.</p>
      </div>
      <div className="rounded-[14px] bg-[#faf8fe] p-3.5">
        <svg
          viewBox="0 0 612 696"
          role="img"
          aria-label={`Map of India. Most leads: ${topStates.map((s) => `${s.name} ${s.leads}`).join(', ')}`}
          className="mx-auto block w-full max-w-95 overflow-visible"
        >
          <g stroke="#fff" strokeWidth="1.2">
            {INDIA_STATES.map((s) => (
              <path key={s.code} d={s.path} fill={shade(states[s.code] ?? 0)}>
                <title>{`${s.name}: ${states[s.code] ?? 0} leads`}</title>
              </path>
            ))}
          </g>
          {CITIES.map((c) => {
            const leads = stores[c.name] ?? 0
            return (
              <g key={c.name}>
                <line x1={c.dot[0]} y1={c.dot[1]} x2={c.line[0]} y2={c.line[1]} stroke="#1e1630" strokeWidth="1.5" />
                <circle
                  cx={c.dot[0]} cy={c.dot[1]} r={leads >= 20 ? 9.5 : leads >= 10 ? 7.5 : 6}
                  fill="#f2b63c" stroke="#fff" strokeWidth="2.5"
                />
                <text x={c.text[0]} y={c.text[1]} textAnchor={c.side} fontSize="20" fontWeight="600" fill="#1e1630">
                  {c.name} {leads}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <ul className="flex flex-wrap justify-between gap-x-3.5 gap-y-1.5">
        {topStates.map((s) => (
          <li key={s.code}>
            {s.name} <strong>{s.leads}</strong>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">
        States are read from the pincode. Map by @svg-maps/india, CC BY 4.0.
      </p>
    </section>
  )
}
