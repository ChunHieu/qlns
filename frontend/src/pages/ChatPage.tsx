import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createThread, deleteThread, listMessages, listThreads, sendMessage, type ChatMessage, type ChatThread } from '../lib/chatApi'
import { useToast } from '../components/toast'

export function ChatPage() {
  const toast = useToast()
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingThreads, setLoadingThreads] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [creating, setCreating] = useState(false)
  const [sending, setSending] = useState(false)
  const [newTitle, setNewTitle] = useState('Hỏi HRM')
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  const activeThread = useMemo(() => threads.find((t) => t.id === activeId) ?? null, [threads, activeId])

  const loadThreads = useCallback(async () => {
    setLoadingThreads(true)
    try {
      const t = await listThreads()
      setThreads(t)
      if (t.length > 0 && activeId == null) setActiveId(t[0].id)
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được hội thoại'))
    } finally {
      setLoadingThreads(false)
    }
  }, [toast, activeId])

  const loadMessages = useCallback(
    async (threadId: number) => {
      setLoadingMessages(true)
      try {
        const m = await listMessages(threadId)
        setMessages(m)
        queueMicrotask(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }))
      } catch (e: any) {
        toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được tin nhắn'))
      } finally {
        setLoadingMessages(false)
      }
    },
    [toast],
  )

  useEffect(() => {
    void loadThreads()
  }, [loadThreads])

  useEffect(() => {
    if (activeId != null) void loadMessages(activeId)
  }, [activeId, loadMessages])

  async function onCreateThread() {
    setCreating(true)
    try {
      const t = await createThread(newTitle.trim() || 'Hội thoại')
      await loadThreads()
      setActiveId(t.id)
      setNewTitle('Hỏi HRM')
      queueMicrotask(() => inputRef.current?.focus())
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tạo được hội thoại'))
    } finally {
      setCreating(false)
    }
  }

  async function onDeleteThread(threadId: number) {
    const t = threads.find((x) => x.id === threadId)
    const ok = window.confirm(`Xóa hội thoại "${t?.title ?? ''}"?`)
    if (!ok) return
    try {
      await deleteThread(threadId)
      // Update local state immediately for responsiveness.
      setThreads((prev) => prev.filter((x) => x.id !== threadId))
      setMessages([])
      setActiveId((prev) => {
        if (prev !== threadId) return prev
        const next = threads.find((x) => x.id !== threadId)?.id ?? null
        return next
      })
      // Re-sync with server to ensure ordering/active selection is correct.
      await loadThreads()
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không xóa được hội thoại'))
    }
  }

  async function onSend() {
    if (!activeId) return
    const text = input.trim()
    if (!text) return
    setSending(true)
    try {
      setInput('')
      await sendMessage(activeId, text)
      await loadMessages(activeId)
      queueMicrotask(() => inputRef.current?.focus())
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không gửi được tin nhắn'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chatLayout">
      <section className="card chatSidebar">
        <div className="chatSidebarHeader">
          <div className="chatSidebarTitle">Chat HRM</div>
          <div className="muted chatSidebarSubtitle">Hội thoại</div>
        </div>

        <div className="chatCreate">
          <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Tên hội thoại..." />
          <button className="btn btnPrimary" onClick={onCreateThread} disabled={creating || loadingThreads}>
            {creating ? '...' : 'Tạo'}
          </button>
        </div>

        <div className="chatThreadList">
          {loadingThreads ? (
            <div className="muted">Đang tải...</div>
          ) : threads.length === 0 ? (
            <div className="muted">Chưa có hội thoại</div>
          ) : (
            <div className="chatThreadStack">
              {threads.map((t) => (
                <div key={t.id} className={`chatThreadRow ${t.id === activeId ? 'active' : ''}`}>
                  <button
                    className="chatThreadItem"
                    onClick={() => setActiveId(t.id)}
                    title={t.title}
                    type="button"
                  >
                    <span className="chatThreadTitle">{t.title}</span>
                  </button>
                  <button className="chatThreadDelete" type="button" onClick={() => void onDeleteThread(t.id)} title="Xóa hội thoại">
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="card chatMain">
        <div className="chatHeader">
          <div className="chatHeaderLeft">
            <div className="chatTitle">{activeThread ? activeThread.title : 'Chọn hội thoại'}</div>
            <div className="muted chatHint">Trợ lý trả lời dựa trên dữ liệu HRM của hệ thống.</div>
          </div>
          <button className="btn chatReload" onClick={() => activeId && loadMessages(activeId)} disabled={!activeId || loadingMessages}>
            {loadingMessages ? 'Đang tải...' : 'Tải lại'}
          </button>
        </div>

        <div className="chatMessages" role="log" aria-live="polite">
          {activeId == null ? (
            <div className="muted chatEmpty">Chọn hội thoại để bắt đầu.</div>
          ) : messages.length === 0 ? (
            <div className="muted chatEmpty">Chưa có tin nhắn. Hãy hỏi một câu để bắt đầu.</div>
          ) : (
            <div className="chatMessagesInner">
              {messages.map((m) => (
                <div key={m.id} className={`chatRow ${m.sender === 'USER' ? 'isUser' : 'isBot'}`}>
                  <div className={`chatBubble ${m.sender === 'USER' ? 'user' : 'bot'}`}>{m.content}</div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="chatComposer">
          <textarea
            ref={inputRef}
            className="input chatInput"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeId ? 'Nhập nội dung...' : 'Chọn hội thoại trước'}
            disabled={!activeId || sending}
            rows={1}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void onSend()
              }
            }}
          />
          <button className="btn btnPrimary" onClick={onSend} disabled={!activeId || sending || !input.trim()}>
            {sending ? '...' : 'Gửi'}
          </button>
        </div>
      </section>
    </div>
  )
}
