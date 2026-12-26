export type Role = "admin" | "chat" | "store";

/** The logged-in user, as sent by GET /api/auth/me */
export interface User {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  branch_id: number | null;
  branch: string | null;
}
