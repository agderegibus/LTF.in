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

export async function getStatsToday(fecha?: string): Promise<StatsToday> {
  const params = fecha ? `?fecha=${fecha}` : ''
  return fetchJson(`/stats/today${params}`)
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

export async function getStatsRange(from: string, to: string): Promise<Record<string, number>> {
  return fetchJson(`/stats/range?from=${from}&to=${to}`)
}

export async function getConfig(): Promise<Record<string, string>> {
  return fetchJson('/config')
}

export async function putConfig(updates: { key: string; value: string }[]): Promise<Record<string, string>> {
  return fetchJson('/config', {
    method: 'PUT',
    body: JSON.stringify(updates),
  })
}

export async function getFinanzasBalance(month?: string): Promise<any> {
  const params = month ? `?month=${month}` : ''
  return fetchJson(`/finanzas/balance${params}`)
}

export async function logMetric(tipo: string, valor: number, fecha?: string): Promise<any> {
  return fetchJson('/metrics', {
    method: 'POST',
    body: JSON.stringify({ tipo, valor, fecha }),
  })
}

export async function getMetricHistory(tipo: string, days?: number): Promise<any> {
  const params = `?tipo=${tipo}${days ? `&days=${days}` : ''}`
  return fetchJson(`/metrics/history${params}`)
}

export async function getStatsDashboard(): Promise<any> {
  return fetchJson('/stats/dashboard')
}
