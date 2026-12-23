interface Props {
  label: string
  value: string
  note: string
  tone?: 'main' | 'warn' | 'good'
}

const NOTE_STYLE = {
  main: 'bg-white text-brand',
  warn: 'bg-[#fbe9c6] text-[#6b4300]',
  good: 'bg-good text-white',
}

export function StatCard({ label, value, note, tone = 'good' }: Props) {
  const main = tone === 'main'
  return (
    <div className={`rounded-[14px] p-4.5 ${main ? 'bg-brand text-white' : 'bg-brand-tint'}`}>
      <p className={`font-medium ${main ? '' : 'text-body'}`}>{label}</p>
      <p className="my-1.5 text-[28px] leading-tight font-bold">{value}</p>
      <span className={`inline-block rounded-xl px-3 py-0.5 text-[13px] font-semibold ${NOTE_STYLE[tone]}`}>
        {note}
      </span>
    </div>
  )
}
