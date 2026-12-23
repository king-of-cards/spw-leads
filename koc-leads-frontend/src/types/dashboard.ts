export type Range = 'day' | 'week' | 'month'

export interface ReceivedPoint {
  label: string
  sheet1: number
  sheet2: number
  sheet3: number
}

export interface Dashboard {
  from: string
  to: string
  total: number
  today: number
  no_remark: number
  no_remark_chat: number
  converted: number
  order_amount: number
  order_leads: number
  received: Record<Range, ReceivedPoint[]>
  states: Record<string, number> // state code, such as "ka"
  stores: Record<string, number> // city name
  campaigns: { name: string; leads: number; forty: number; ten: number; with_remark: number }[]
  agents: { name: string; assigned: number; no_remark: number }[]
}
