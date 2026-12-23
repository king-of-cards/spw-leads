import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { updateLead } from '../../api/leads'
import { dateOnly, dateTime, orDash } from '../../lib/format'
import type { Converted, Lead, LeadUpdate } from '../../types/lead'

function facts(l: Lead): [string, string][] {
  return [
    ['Phone', l.phone],
    ['Email', orDash(l.email)],
    ['Relation', orDash(l.relation)],
    ['Bride or groom', orDash(l.bgname)],
    ['Bride or groom phone', orDash(l.bgphone)],
    ['Wedding date', dateOnly(l.wdate)],
    ['Quantity', orDash(l.qty)],
    ['Budget', orDash(l.budget)],
    ['Pincode', orDash(l.pincode)],
    ['Source', orDash(l.source)],
    ['Campaign', orDash(l.campaign)],
    ['Created', dateTime(l.created_at)],
    ['Prize type', orDash(l.kind)],
    ['Missed prize', l.miss === null ? '–' : l.miss ? 'Yes' : 'No'],
    ['Coupon code', orDash(l.code)],
    ['Won at', dateTime(l.won_at)],
    ['Valid till', dateTime(l.valid_till)],
  ]
}

function UpdateForm({ lead }: { lead: Lead }) {
  const [form, setForm] = useState({
    converted: lead.converted ?? '',
    amount: lead.amount === null ? '' : String(lead.amount),
    order_id: lead.order_id ?? '',
    remark: lead.remark ?? '',
  })
  const [amountError, setAmountError] = useState('')
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (changes: LeadUpdate) => updateLead(lead.id, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const change = (part: Partial<typeof form>) => {
    setForm({ ...form, ...part })
    setAmountError('')
    save.reset()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const typed = form.amount.replace(/[,₹\s]/g, '')
    if (typed && !/^\d+(\.\d{1,2})?$/.test(typed)) {
      setAmountError('Amount must be a number, such as 10920')
      return
    }
    save.mutate({
      ...(lead.lead_type !== 'sheet3' && { converted: (form.converted || null) as Converted | null }),
      amount: typed ? Number(typed) : null,
      order_id: form.order_id.trim() || null,
      remark: form.remark.trim() || null,
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-[14px] bg-[#f8f4fe] p-4.5">
      <h3 className="text-base font-semibold">Update lead</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(145px,1fr))] gap-3">
        {lead.lead_type !== 'sheet3' && (
          <label className="field-label">
            Converted
            <select className="field" value={form.converted} onChange={(e) => change({ converted: e.target.value as Converted | '' })}>
              <option value="">Not decided</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="already converted">Already converted</option>
            </select>
          </label>
        )}
        <label className="field-label">
          Amount (₹)
          <input
            className="field" inputMode="decimal" value={form.amount} aria-invalid={Boolean(amountError)}
            onChange={(e) => change({ amount: e.target.value })}
          />
        </label>
        <label className="field-label">
          Order ID
          <input className="field" maxLength={100} value={form.order_id} onChange={(e) => change({ order_id: e.target.value })} />
        </label>
      </div>
      <label className="field-label">
        Remark
        <textarea className="field resize-y" rows={3} value={form.remark} onChange={(e) => change({ remark: e.target.value })} />
      </label>
      <div className="text-[13px] text-body">
        {lead.lead_type === 'sheet1' && <p>Agent: {orDash(lead.agent)}</p>}
        {lead.lead_type === 'sheet2' && <p>All chat agents can see this lead</p>}
        {lead.lead_type === 'sheet3' && (
          <p>Branch: {orDash(lead.branch)}. Executive: {lead.executive ?? 'filled when you save'}</p>
        )}
        <p>Remark updated: {lead.remark_updated_at ? dateTime(lead.remark_updated_at) : 'not yet'}</p>
      </div>
      <button type="submit" className="btn" disabled={save.isPending}>
        {save.isPending ? 'Saving…' : 'Save'}
      </button>
      <p role="status" className={`min-h-5 text-[13px] font-semibold ${amountError || save.isError ? 'text-bad' : 'text-good'}`}>
        {amountError || (save.isError && `Not saved. ${save.error.message}`) || (save.isSuccess && 'Saved')}
      </p>
    </form>
  )
}

export function LeadDetails({ lead }: { lead: Lead }) {
  return (
    <section aria-label="Lead details" className="card grid gap-7 xl:grid-cols-[3fr_2fr]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl font-semibold">{lead.fullname || 'No name'}</h2>
          <span className="rounded-xl bg-brand-soft px-3 py-1 text-[13px] font-semibold text-brand">
            {lead.prize ?? 'Not spun yet'}
          </span>
        </div>
        <dl className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
          {facts(lead).map(([name, value]) => (
            <div key={name} className="min-w-0">
              <dt className="text-[13px] text-muted">{name}</dt>
              <dd className="mt-0.5 font-semibold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {/* key: a new lead gets a fresh form, but the 10 second refresh does not erase typing */}
      <UpdateForm key={lead.id} lead={lead} />
    </section>
  )
}
