import type { Role, User } from "../types/auth";
import { ApiError, pause, request, USE_MOCK } from "./client";

const SAMPLE_USERS: Record<Role, User> = {
  admin: {
    id: 1,
    username: "admin",
    full_name: "Admin",
    role: "admin",
    branch_id: null,
    branch: null,
  },
  chat: {
    id: 2,
    username: "chat",
    full_name: "Sample Agent",
    role: "chat",
    branch_id: null,
    branch: null,
  },
  store: {
    id: 3,
    username: "store",
    full_name: "Sample Executive",
    role: "store",
    branch_id: 6,
    branch: "Hoodi",
  },
};
let sampleUser: User | null = null; // with sample data, the login is forgotten on reload

/** Returns null when nobody is logged in */
export async function getMe(): Promise<User | null> {
  if (USE_MOCK) return sampleUser;
  try {
    return await request<User>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function login(
  username: string,
  password: string,
  portal: Role,
): Promise<User> {
  if (!USE_MOCK) {
    return request<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password, portal }),
    });
  }
  await pause();
  sampleUser = SAMPLE_USERS[portal];
  return sampleUser;
}

export async function logout(): Promise<void> {
  if (!USE_MOCK) return request<void>("/auth/logout", { method: "POST" });
  sampleUser = null;
}
