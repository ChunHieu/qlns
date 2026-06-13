import { api } from './api'

export type ChatThread = {
  id: number
  ownerNhanVienId: number
  title: string
  createdAt: string
  updatedAt: string
}

export type ChatMessage = {
  id: number
  threadId: number
  sender: 'USER' | 'ASSISTANT'
  content: string
  createdAt: string
  suggestions?: string[]
  responseMeta?: ChatResponseMeta | null
}

export type ChatResponseMeta = {
  sourceType: 'POLICY_KB' | 'HRM_RULE' | 'AI_CONTEXT' | string
  intent: string
  employeeId?: number | null
  selfScope?: boolean
  timeLabel?: string | null
}

export async function listThreads(): Promise<ChatThread[]> {
  const res = await api.get<ChatThread[]>('/chat/threads')
  return res.data
}

export async function createThread(title: string): Promise<ChatThread> {
  const res = await api.post<ChatThread>('/chat/threads', { title })
  return res.data
}

export async function deleteThread(threadId: number): Promise<void> {
  await api.delete(`/chat/threads/${threadId}`)
}

export async function listMessages(threadId: number): Promise<ChatMessage[]> {
  const res = await api.get<ChatMessage[]>(`/chat/threads/${threadId}/messages`)
  return res.data
}

export async function sendMessage(threadId: number, content: string): Promise<ChatMessage> {
  const res = await api.post<ChatMessage>(`/chat/threads/${threadId}/messages`, { content })
  return res.data
}
