import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { updateLead } from "../../api/leads";
import { dateOnly, dateTime, orDash } from "../../lib/format";
import type { Converted, Lead, LeadUpdate } from "../../types/lead";
import { Dialog } from "../Dialog";
import { LeadHistory } from "./LeadHistory";

type Fact = [name: string, value: string];

const customer = (l: Lead): Fact[] => [
  ["Phone", l.phone],
  ["Email", orDash(l.email)],
  ["Relation", orDash(l.relation)],
  ["Bride or groom", orDash(l.bgname)],
  ["Bride or groom phone", orDash(l.bgphone)],
  ["Wedding date", dateOnly(l.wdate)],
  ["Quantity", orDash(l.qty)],
  ["Budget", orDash(l.budget)],
  ["Pincode", orDash(l.pincode)],
  ["Source", orDash(l.source)],
  ["Campaign", orDash(l.campaign)],
  ["Prize", l.prize ?? "Not spun yet"],
  ["Prize type", orDash(l.kind)],
  ["Missed prize", l.miss === null ? "–" : l.miss ? "Yes" : "No"],
  ["Coupon code", orDash(l.code)],
];

const times = (l: Lead): Fact[] => [
  ["Lead came in", dateTime(l.created_at)],
  ["Prize won at", dateTime(l.won_at)],
  ["Coupon valid till", dateTime(l.valid_till)],
  ["Remark updated at", dateTime(l.remark_updated_at)],
];

function Facts({ title, facts }: { title: string; facts: Fact[] }) {
  return (
    <section>
      <h3 className="mb-2 text-base font-semibold">{title}</h3>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-3">
        {facts.map(([name, value]) => (
          <div key={name} className="min-w-0">
            <dt className="text-xs text-muted">{name}</dt>
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface FormProps {
  lead: Lead;
  onTyping: (typing: boolean) => void; // true while there is something unsaved
  onSaved: (lead: Lead) => void;
}

function UpdateForm({ lead, onTyping, onSaved }: FormProps) {
  const [form, setForm] = useState({
    converted: lead.converted ?? "",
    amount: lead.amount === null ? "" : String(lead.amount),
    order_id: lead.order_id ?? "",
    remark: lead.remark ?? "",
  });
  const [amountError, setAmountError] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (changes: LeadUpdate) => updateLead(lead.id, changes),
    onSuccess: (saved) => {
      onTyping(false);
      onSaved(saved);
      queryClient.invalidateQueries({ queryKey: ["lead-history", lead.id] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const change = (part: Partial<typeof form>) => {
    setForm({ ...form, ...part });
    setAmountError("");
    save.reset();
    onTyping(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = form.amount.replace(/[,₹\s]/g, "");
    if (typed && !/^\d+(\.\d{1,2})?$/.test(typed)) {
      setAmountError("Amount must be a number, such as 10920");
      return;
    }
    save.mutate({
      ...(lead.lead_type !== "sheet3" && {
        converted: (form.converted || null) as Converted | null,
      }),
      amount: typed ? Number(typed) : null,
      order_id: form.order_id.trim() || null,
      remark: form.remark.trim() || null,
    });
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 self-start rounded-[14px] bg-[#f8f4fe] p-4.5"
    >
      <h3 className="text-base font-semibold">Update lead</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(145px,1fr))] gap-3">
        {lead.lead_type !== "sheet3" && (
          <label className="field-label">
            Converted
            <select
              className="field"
              value={form.converted}
              onChange={(e) =>
                change({ converted: e.target.value as Converted | "" })
              }
            >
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
            className="field"
            inputMode="decimal"
            value={form.amount}
            aria-invalid={Boolean(amountError)}
            onChange={(e) => change({ amount: e.target.value })}
          />
        </label>
        <label className="field-label">
          Order ID
          <input
            className="field"
            maxLength={100}
            value={form.order_id}
            onChange={(e) => change({ order_id: e.target.value })}
          />
        </label>
      </div>
      <label className="field-label">
        Remark
        <textarea
          className="field resize-y"
          rows={3}
          value={form.remark}
          onChange={(e) => change({ remark: e.target.value })}
        />
      </label>
      <div className="text-[13px] text-body">
        {lead.lead_type === "sheet1" && <p>Agent: {orDash(lead.agent)}</p>}
        {lead.lead_type === "sheet2" && (
          <p>All chat agents can see this lead</p>
        )}
        {lead.lead_type === "sheet3" && (
          <p>
            Branch: {orDash(lead.branch)}. Executive:{" "}
            {lead.executive ?? "filled when you save"}
          </p>
        )}
      </div>
      <button type="submit" className="btn" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save"}
      </button>
      <p
        role="status"
        className={`min-h-5 text-[13px] font-semibold ${amountError || save.isError ? "text-bad" : "text-good"}`}
      >
        {amountError ||
          (save.isError && `Not saved. ${save.error.message}`) ||
          (save.isSuccess && "Saved")}
      </p>
    </form>
  );
}

interface Props {
  lead: Lead;
  onSaved: (lead: Lead) => void;
  onClose: () => void;
}

/** The box that opens when someone clicks a lead */
export function LeadDialog({ lead, onSaved, onClose }: Props) {
  const [typing, setTyping] = useState(false);
  const [warned, setWarned] = useState(false);
  const close = () => {
    if (typing && !warned) setWarned(true);
    else onClose();
  };
  return (
    <Dialog wide title={lead.fullname || "No name"} onClose={close}>
      {typing && warned && (
        <p
          role="alert"
          className="mb-3 rounded-[10px] bg-[#fbe9c6] px-3 py-2.5 font-semibold text-[#6b4300]"
        >
          Your changes are not saved. Click Save, or close again to lose them.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="flex min-w-0 flex-col gap-5">
          <Facts title="Details" facts={customer(lead)} />
          <Facts title="Dates and times" facts={times(lead)} />
          <LeadHistory leadId={lead.id} />
        </div>
        <UpdateForm
          lead={lead}
          onSaved={onSaved}
          onTyping={(now) => {
            setTyping(now);
            setWarned(false);
          }}
        />
      </div>
    </Dialog>
  );
}
