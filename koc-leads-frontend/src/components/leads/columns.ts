import {
  dateOnly,
  dateTime,
  orDash,
  rupees,
  sentenceCase,
} from "../../lib/format";
import type { Lead, Sheet } from "../../types/lead";

export interface Column {
  title: string;
  show: (lead: Lead) => string;
}

const start: Column[] = [
  { title: "Created", show: (l) => dateTime(l.created_at) },
  { title: "Wedding date", show: (l) => dateOnly(l.wdate) },
  { title: "Qty", show: (l) => orDash(l.qty) },
  { title: "Budget", show: (l) => orDash(l.budget) },
  { title: "Pincode", show: (l) => orDash(l.pincode) },
  { title: "Prize", show: (l) => l.prize ?? "Not spun yet" },
];
const converted: Column = {
  title: "Converted",
  show: (l) => sentenceCase(l.converted),
};
const amount: Column = { title: "Amount", show: (l) => rupees(l.amount) };
const agent: Column = { title: "Agent", show: (l) => orDash(l.agent) };
const branch: Column = { title: "Branch", show: (l) => orDash(l.branch) };
const executive: Column = {
  title: "Executive name",
  show: (l) => orDash(l.executive),
};
const orderId: Column = { title: "Order ID", show: (l) => orDash(l.order_id) };
const end: Column[] = [
  { title: "Remark", show: (l) => orDash(l.remark) },
  { title: "Remark updated at", show: (l) => dateTime(l.remark_updated_at) },
  { title: "Campaign", show: (l) => orDash(l.campaign) },
  { title: "Source", show: (l) => orDash(l.source) },
  { title: "Relation", show: (l) => orDash(l.relation) },
  { title: "Email", show: (l) => orDash(l.email) },
  { title: "Bride or groom", show: (l) => orDash(l.bgname) },
  { title: "Bride or groom phone", show: (l) => orDash(l.bgphone) },
  { title: "Prize type", show: (l) => orDash(l.kind) },
  {
    title: "Missed prize",
    show: (l) => (l.miss === null ? "–" : l.miss ? "Yes" : "No"),
  },
  { title: "Coupon code", show: (l) => orDash(l.code) },
  { title: "Won at", show: (l) => dateTime(l.won_at) },
  { title: "Valid till", show: (l) => dateTime(l.valid_till) },
];

/** To add, remove or move a table column, change it here */
export const COLUMNS: Record<Sheet, Column[]> = {
  sheet1: [...start, converted, amount, agent, orderId, ...end],
  sheet2: [...start, converted, amount, orderId, ...end],
  sheet3: [...start, branch, executive, amount, orderId, ...end],
};
