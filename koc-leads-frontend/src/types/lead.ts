// These names match the columns in the MySQL table "leads"

export type Sheet = 'sheet1' | 'sheet2' | 'sheet3'
export type Converted = 'yes' | 'no' | 'already converted'

export interface Lead {
  id: number
  lead_type: Sheet

  // from Supabase, read only
  created_at: string
  campaign: string | null
  phone: string
  fullname: string | null
  relation: string | null
  email: string | null
  source: string | null
  wdate: string | null
  bgname: string | null
  bgphone: string | null
  qty: number | null
  budget: string | null
  pincode: string | null
  prize: string | null
  kind: string | null
  miss: boolean | null
  code: string | null
  valid_till: string | null
  won_at: string | null

  // filled in by the team
  converted: Converted | null
  amount: number | null
  order_id: string | null
  remark: string | null
  remark_updated_at: string | null
  agent: string | null
  branch: string | null
  executive: string | null
}

export interface LeadUpdate {
  converted?: Converted | null
  amount: number | null
  order_id: string | null
  remark: string | null
}

export type RemarkFilter = 'all' | 'none' | 'has'

export interface LeadFilters {
  sheet: Sheet
  search: string
  owner: string // agent for Sheet 1, branch for Sheet 3
  remark: RemarkFilter
  from: string // YYYY-MM-DD, or empty
  page: number
}

export interface LeadPage {
  items: Lead[]
  total: number
  page_size: number
  counts: Record<Sheet, number>
  owners: string[]
}
