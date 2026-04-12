import type { StatsToday, StatsWeek, Achievement, EntryIn } from './types'

const BASE = '/api'

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!resp.ok) throw new Error(`API error: ${resp.status}`)
  return resp.json()
}

export async function getStatsToday(): Promise<StatsToday> {
  return fetchJson('/stats/today')
}

export async function getStatsWeek(): Promise<StatsWeek> {
  return fetchJson('/stats/week')
}

export async function getAchievements(): Promise<Achievement[]> {
  return fetchJson('/stats/achievements')
}

export async function postEntries(entries: EntryIn[], fecha?: string): Promise<any> {
  return fetchJson('/entries/bulk', {
    method: 'POST',
    body: JSON.stringify({ entries, fecha }),
  })
}

export async function deleteEntry(id: number): Promise<any> {
  return fetchJson(`/entries/${id}`, { method: 'DELETE' })
}

export async function syncStrava(): Promise<any> {
  return fetchJson('/strava/sync', { method: 'POST' })
}
