import type { Period, PersonWork, Work } from "../types/work";
import { request } from "./client";

export const getMyWork = (days: Period) => request<Work>(`/work?days=${days}`);

/** Admin only: everyone in one list */
export const getTeamWork = (days: Period) =>
  request<PersonWork[]>(`/work/team?days=${days}`);

/** Admin only: one person */
export const getPersonWork = (id: number, days: Period) =>
  request<Work>(`/work/${id}?days=${days}`);
