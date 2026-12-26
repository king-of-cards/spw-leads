import type { Role } from "./auth";

/** One row in the user list, as sent by GET /api/users */
export interface TeamUser {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  branch_id: number | null;
  branch: string | null;
  gets_new_leads: boolean;
  active: boolean;
  has_password: boolean;
}

export interface Branch {
  id: number;
  name: string;
}

export interface NewUser {
  username: string;
  full_name: string;
  password: string;
  role: Role;
  branch_id: number | null;
  gets_new_leads: boolean;
}

/** Leave out anything that should stay the same */
export type UserChanges = Partial<
  Pick<TeamUser, "full_name" | "branch_id" | "gets_new_leads" | "active">
>;
