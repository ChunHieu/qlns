import { api } from './api'

export type LookupItem = { id: number; name: string }

export async function getLookup(type: string): Promise<LookupItem[]> {
  const res = await api.get<LookupItem[]>(`/hrm/lookups/${type}`)
  return res.data
}

