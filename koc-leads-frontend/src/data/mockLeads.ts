import type { Converted, Lead, Sheet } from '../types/lead'

// Made-up customers for development. Times are in UTC, like the backend will send.
type Row = [
  sheet: Sheet, created: string, campaign: string, phone: string, name: string, relation: string,
  wdate: string, bgname: string, qty: number, budget: string, pincode: string, prize: string | null,
  code: string | null, owner: string | null, converted: Converted | null, amount: number | null,
  order: string | null, remark: string | null, updated: string | null,
]

const F = 'Flat 40% Off'
const T = 'Additional 10% Off'

const rows: Row[] = [
  ['sheet1', '2026-12-23T07:09:16Z', 'popup', '9000000101', 'Ritika Sen', 'Bride', '2027-06-18', 'Ritika Sen', 150, '₹30 – ₹40', '700089', F, 'WED40K26', 'Aishwarya', null, null, null, null, null],
  ['sheet1', '2026-12-23T07:00:27Z', 'binstagram', '9000000102', 'Arjun Dash', 'Groom', '2027-01-29', 'Arjun Dash', 50, '₹500+', '768203', F, 'WED40K26', 'Madhushree', null, null, null, 'Call back in the evening', '2026-12-23T07:22:00Z'],
  ['sheet1', '2026-12-23T06:49:25Z', 'home', '9000000103', 'Nikhil Verma', 'Groom', '2027-02-10', 'Nikhil Verma', 100, '₹70 – ₹100', '110091', F, 'WED40K26', 'Rohit', null, null, null, 'Not answering', '2026-12-23T07:11:00Z'],
  ['sheet1', '2026-12-23T06:28:03Z', 'plp', '9000000104', 'Meera Iyer', 'Parent', '2027-02-21', 'Kavya Iyer', 400, '₹20 – ₹30', '600028', F, 'WED40K26', 'Harshitha', 'yes', 10920, '290256', 'Order placed', '2026-12-23T07:00:00Z'],
  ['sheet1', '2026-12-23T05:51:44Z', 'website', '9000000105', 'Sameer Patil', 'Brother/Sister', '2027-03-14', 'Rohan Patil', 250, '₹10 – ₹20', '411045', null, null, 'Chandrakala', null, null, null, null, null],
  ['sheet1', '2026-12-22T05:17:10Z', 'bwhatsapp', '9000000106', 'Farah Khan', 'Bride', '2027-02-05', 'Farah Khan', 300, '₹40 – ₹70', '500032', F, 'WED40K26', 'Shwetha', 'no', null, null, 'Not interested', '2026-12-22T05:45:00Z'],
  ['sheet2', '2026-12-23T06:40:24Z', 'chat', '9000000201', 'Vivek Singh', 'Brother/Sister', '2027-02-22', 'Anita Singh', 1250, '₹1 – ₹10', '221001', '10% OFF', 'SPIN-AB12CD', null, null, null, null, null, null],
  ['sheet2', '2026-12-23T05:45:19Z', 'chat', '9000000202', 'Sravani Rao', 'Bride', '2027-01-20', 'Sravani Rao', 500, '₹1 – ₹10', '533244', '7% OFF', 'SPIN-EF34GH', null, null, null, null, 'Sent catalogue on WhatsApp', '2026-12-23T06:10:00Z'],
  ['sheet2', '2026-12-21T07:04:32Z', 'chat', '9000000203', 'Pooja Nair', 'Bride', '2027-02-14', 'Pooja Nair', 150, '₹20 – ₹30', '679584', '5% OFF', 'SPIN-JK56LM', null, 'yes', 6170, '290311', 'Order placed', '2026-12-22T10:35:00Z'],
  ['sheet3', '2026-12-23T06:55:10Z', 'bwhatsapp', '9000000301', 'Suresh Gowda', 'Brother/Sister', '2026-12-27', 'Lakshmi Gowda', 10, '₹30 – ₹40', '560066', T, 'WED10K26', 'Hoodi', null, null, null, null, null],
  ['sheet3', '2026-12-23T06:15:27Z', 'popup', '9000000302', 'Divya Shetty', 'Bride', '2027-01-20', 'Divya Shetty', 450, '₹200 – ₹500', '560077', T, 'WED10K26', 'Sahakar Nagar', null, null, null, 'No response', '2026-12-23T06:34:00Z'],
  ['sheet3', '2026-12-22T19:55:32Z', 'plp', '9000000303', 'Kiran Varma', 'Parent', '2027-02-15', 'Tejas Varma', 200, '₹1 – ₹10', '530018', T, 'WED10K26', 'Visakhapatnam', null, null, null, 'Shared samples on WhatsApp', '2026-12-23T07:05:00Z'],
  ['sheet3', '2026-12-22T18:18:31Z', 'binstagram', '9000000304', 'Manoj Desai', 'Groom', '2027-02-24', 'Manoj Desai', 500, '₹10 – ₹20', '580001', T, 'WED10K26', 'Hubballi', null, null, null, 'Will visit the store', '2026-12-23T04:50:00Z'],
]

const WEEK = 7 * 24 * 60 * 60 * 1000

export const mockLeads: Lead[] = rows.map((r, index) => {
  const [lead_type, created_at, campaign, phone, fullname, relation, wdate, bgname, qty, budget,
    pincode, prize, code, owner, converted, amount, order_id, remark, remark_updated_at] = r
  return {
    id: index + 1, lead_type, created_at, campaign, phone, fullname, relation, wdate, bgname, qty,
    budget, pincode, prize, code, converted, amount, order_id, remark, remark_updated_at,
    email: `${fullname.toLowerCase().replace(' ', '.')}@example.com`,
    source: 'India',
    bgphone: phone,
    kind: prize ? 'Discount' : null,
    miss: prize ? false : null,
    won_at: prize ? created_at : null,
    valid_till: prize ? new Date(Date.parse(created_at) + WEEK).toISOString() : null,
    agent: lead_type === 'sheet1' ? owner : null,
    branch: lead_type === 'sheet3' ? owner : null,
    executive: lead_type === 'sheet3' && remark ? 'Store executive' : null,
  }
})
