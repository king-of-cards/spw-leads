/** 1 is today, 7 and 30 include today, 0 is all time */
export type Period = 1 | 7 | 30 | 0;

/** One person's numbers, as sent by the /api/work addresses */
export interface PersonWork {
  id: number;
  name: string;
  role: "chat" | "store";
  branch: string | null;
  updated: number; // different leads the person saved in the app
  leads: number;
  with_remark: number;
  waiting: number; // leads without a remark, from all dates
  orders: number;
  amount: number;
  last_update: string | null;
}

export interface WorkDay {
  date: string; // YYYY-MM-DD
  updated: number;
}

export interface Work {
  person: PersonWork;
  days: WorkDay[];
}
