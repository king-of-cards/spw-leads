import { mockDashboard } from '../data/mockDashboard'
import type { Dashboard } from '../types/dashboard'
import { pause, request, USE_MOCK } from './client'

export async function getDashboard(): Promise<Dashboard> {
  if (!USE_MOCK) return request<Dashboard>('/dashboard')
  await pause()
  return mockDashboard
}
