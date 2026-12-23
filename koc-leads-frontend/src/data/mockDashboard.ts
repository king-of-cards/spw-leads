import type { Dashboard, ReceivedPoint } from '../types/dashboard'

const points = (rows: [string, number, number, number][]): ReceivedPoint[] =>
  rows.map(([label, sheet1, sheet2, sheet3]) => ({ label, sheet1, sheet2, sheet3 }))

// Totals from the lead sheet downloaded on 23 Dec 2026.
// The backend will send the same shape from GET /api/dashboard
export const mockDashboard: Dashboard = {
  from: '2026-10-12',
  to: '2026-12-23',
  total: 907,
  today: 33,
  no_remark: 368,
  no_remark_chat: 201,
  converted: 3,
  order_amount: 62326,
  order_leads: 4,
  received: {
    day: points([
      ['10 Dec', 23, 2, 0], ['11', 14, 0, 0], ['12', 6, 5, 0], ['13', 8, 1, 0], ['14', 45, 1, 0],
      ['15', 49, 1, 0], ['16', 70, 0, 0], ['17', 37, 3, 10], ['18', 55, 3, 9], ['19', 58, 0, 13],
      ['20', 69, 0, 10], ['21', 57, 1, 14], ['22', 76, 0, 7], ['23', 28, 2, 3],
    ]),
    week: points([
      ['12 Oct', 0, 9, 0], ['19', 0, 34, 0], ['26', 0, 30, 0], ['2 Nov', 0, 32, 0], ['9', 0, 17, 0],
      ['16', 0, 18, 0], ['23', 1, 19, 0], ['30', 0, 16, 0], ['7 Dec', 95, 15, 0], ['14', 383, 8, 42],
      ['21', 161, 3, 24],
    ]),
    month: points([['October', 0, 70, 0], ['November', 1, 91, 0], ['December', 639, 40, 66]]),
  },
  states: {
    as: 23, wb: 39, or: 59, dl: 23, tn: 79, mp: 25, hp: 7, br: 51,
    ch: 2, up: 71, mh: 74, jk: 8, gj: 40, jh: 18, kl: 15, ap: 85,
    ga: 8, rj: 27, tg: 54, ka: 140, hr: 16, ct: 7, ut: 4, pb: 7,
    tr: 1, mn: 2, nl: 1, ml: 2,
  },
  stores: { Bengaluru: 30, Hyderabad: 21, Visakhapatnam: 10, Hubballi: 2, Mysore: 2, Chitradurga: 1 },
  campaigns: [
    { name: 'website', leads: 325, forty: 113, ten: 21, with_remark: 131 },
    { name: 'popup', leads: 275, forty: 223, ten: 42, with_remark: 201 },
    { name: 'plp', leads: 110, forty: 89, ten: 21, with_remark: 91 },
    { name: 'bwhatsapp', leads: 64, forty: 49, ten: 14, with_remark: 40 },
    { name: 'home', leads: 42, forty: 31, ten: 7, with_remark: 23 },
  ],
  agents: [
    { name: 'Chandrakala', assigned: 92, no_remark: 40 },
    { name: 'Shwetha', assigned: 88, no_remark: 34 },
    { name: 'Manasa', assigned: 78, no_remark: 20 },
    { name: 'Rohit', assigned: 91, no_remark: 19 },
    { name: 'Aishwarya', assigned: 91, no_remark: 15 },
  ],
}
