import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createThread, deleteThread, listMessages, listThreads, sendMessage, type ChatMessage, type ChatThread } from '../lib/chatApi'
import { useToast } from '../components/toast'

const QUICK_PROMPTS = [
  'Bảng lương tháng này của tôi',
  'Ngày công tháng này của tôi',
  'Hợp đồng của tôi còn hiệu lực đến khi nào?',
  'Lịch công tác chưa hoàn thành của tôi',
]

function formatDateTime(value?: string | null) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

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

  const scrollToBottom = useCallback(() => {
    queueMicrotask(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }))
  }, [])

  const loadThreads = useCallback(async () => {
    setLoadingThreads(true)
    try {
      const nextThreads = await listThreads()
      setThreads(nextThreads)
      if (nextThreads.length === 0) {
        setActiveId(null)
        setMessages([])
        return
      }
      setActiveId((prev) => {
        if (prev != null && nextThreads.some((t) => t.id === prev)) return prev
        return nextThreads[0].id
      })
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được hội thoại'))
    } finally {
      setLoadingThreads(false)
    }
  }, [toast])

  const loadMessages = useCallback(
    async (threadId: number) => {
      setLoadingMessages(true)
      try {
        const nextMessages = await listMessages(threadId)
        setMessages(nextMessages)
        scrollToBottom()
      } catch (e: any) {
        toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được tin nhắn'))
      } finally {
        setLoadingMessages(false)
      }
    },
    [scrollToBottom, toast],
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
      const thread = await createThread(newTitle.trim() || 'Hội thoại')
      await loadThreads()
      setActiveId(thread.id)
      setNewTitle('Hỏi HRM')
      queueMicrotask(() => inputRef.current?.focus())
    } catch (e: any) {
      toast.error('Lỗi', String(e?.response?.data?.message ?? e?.message ?? 'Không tạo được hội thoại'))
    } finally {
      setCreating(false)
    }
  }

  async function onDeleteThread(threadId: number) {
    const thread = threads.find((x) => x.id === threadId)
    const ok = window.confirm(`Xóa hội thoại "${thread?.title ?? ''}"?`)
    if (!ok) return
    try {
      await deleteThread(threadId)
      setThreads((prev) => prev.filter((x) => x.id !== threadId))
      setMessages([])
      setActiveId((prev) => {
        if (prev !== threadId) return prev
        const next = threads.find((x) => x.id !== threadId)?.id ?? null
        return next
      })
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
          <input
            className="input"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Tên hội thoại..."
          />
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
            <div className="muted chatHint">Trợ lý trả lời dựa trên dữ liệu HRM hiện có của hệ thống.</div>
          </div>
          <button className="btn chatReload" onClick={() => activeId && loadMessages(activeId)} disabled={!activeId || loadingMessages}>
            {loadingMessages ? 'Đang tải...' : 'Tải lại'}
          </button>
        </div>

        <div className="chatMessages" role="log" aria-live="polite">
          {activeId == null ? (
            <div className="chatEmptyState">
              <div className="chatEmptyTitle">Chọn hội thoại</div>
              <div className="muted chatEmptyText">Tạo một hội thoại mới hoặc chọn một hội thoại bên trái để bắt đầu.</div>
            </div>
          ) : messages.length === 0 ? (
            <div className="chatEmptyState">
              <div className="chatEmptyTitle">Chưa có tin nhắn</div>
              <div className="muted chatEmptyText">Đặt một câu hỏi ngắn hoặc chọn một gợi ý bên dưới để bắt đầu.</div>
            </div>
          ) : (
            <div className="chatMessagesInner">
              {messages.map((m) => (
                <div key={m.id} className={`chatRow ${m.sender === 'USER' ? 'isUser' : 'isBot'}`}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: '100%' }}>
                    <div className={`chatBubble ${m.sender === 'USER' ? 'user' : 'bot'}`}>{m.content}</div>
                    <div className="muted" style={{ fontSize: 12, textAlign: m.sender === 'USER' ? 'right' : 'left' }}>
                      {m.sender === 'USER' ? 'Bạn' : 'Trợ lý'} • {formatDateTime(m.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
              {sending ? (
                <div className="chatRow isBot">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div className="chatBubble bot">Đang xử lý...</div>
                  </div>
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="chatComposer">
          <div className="chatComposerStack">
            <div className="chatQuickPrompts">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chatQuickPrompt"
                  onClick={() => {
                    setInput(prompt)
                    queueMicrotask(() => inputRef.current?.focus())
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <textarea
              ref={inputRef}
              className="input chatInput"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activeId ? 'Nhập nội dung... (Enter để gửi, Shift+Enter để xuống dòng)' : 'Chọn hội thoại trước'}
              disabled={!activeId || sending}
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void onSend()
                }
              }}
            />
          </div>
          <button className="btn btnPrimary" onClick={onSend} disabled={!activeId || sending || !input.trim()}>
            {sending ? '...' : 'Gửi'}
          </button>
        </div>
      </section>
    </div>
  )
}
