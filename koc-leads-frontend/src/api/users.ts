import type { Branch, NewUser, TeamUser, UserChanges } from "../types/user";
import { request } from "./client";

export const getUsers = () => request<TeamUser[]>("/users");

export const getBranches = () => request<Branch[]>("/branches");

export const createUser = (user: NewUser) =>
  request<TeamUser>("/users", { method: "POST", body: JSON.stringify(user) });

export const changeUser = (id: number, changes: UserChanges) =>
  request<TeamUser>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });

export const setPassword = (id: number, password: string) =>
  request<void>(`/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ password }),
  });
