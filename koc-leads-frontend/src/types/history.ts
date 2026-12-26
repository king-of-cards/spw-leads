/** One change on a lead, as sent by GET /api/leads/{id}/history */
export interface LeadChange {
  id: number;
  field: "converted" | "amount" | "order_id" | "remark";
  old_value: string | null;
  new_value: string | null;
  changed_by: string | null;
  changed_at: string;
}
