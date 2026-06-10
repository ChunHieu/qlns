import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createThread, deleteThread, listMessages, listThreads, sendMessage, type ChatMessage, type ChatThread } from '../lib/chatApi'
import { normalizeMessage } from '../lib/messages'
import { getRole } from '../lib/token'
import { useToast } from '../components/toast'
import { useConfirm } from '../components/confirm'

const USER_QUICK_PROMPTS = [
  'Bảng lương tháng này của tôi',
  'Ngày công tháng này của tôi',
  'Hợp đồng của tôi còn hiệu lực đến khi nào?',
  'Lịch công tác chưa hoàn thành của tôi',
  'Tôi có thể hỏi chatbox những gì?',
]

const MANAGER_QUICK_PROMPTS = [
  'Tôi có thể hỏi chatbox những gì?',
  'Hợp đồng nào sắp hết hạn trong 30 ngày tới?',
  'Top 10 lương cao nhất tháng này',
  'Nhân viên #24 có thông tin gì?',
  'Có bao nhiêu nhân viên trong hệ thống?',
  'Lịch công tác chưa hoàn thành tháng này',
]

function formatDateTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function displayMessageContent(message: ChatMessage) {
  return message.sender === 'ASSISTANT' ? normalizeMessage(message.content) : message.content
}

export function ChatPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const role = getRole()
  const quickPrompts = role === 'USER' ? USER_QUICK_PROMPTS : MANAGER_QUICK_PROMPTS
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

  const activeThread = useMemo(() => threads.find((thread) => thread.id === activeId) ?? null, [threads, activeId])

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
        if (prev != null && nextThreads.some((thread) => thread.id === prev)) return prev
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
    const thread = threads.find((item) => item.id === threadId)
    const ok = await confirm({
      title: 'Xóa hội thoại?',
      message: `Hội thoại "${thread?.title ?? ''}" sẽ bị xóa khỏi lịch sử chat.`,
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteThread(threadId)
      setThreads((prev) => prev.filter((item) => item.id !== threadId))
      setMessages([])
      setActiveId((prev) => {
        if (prev !== threadId) return prev
        return threads.find((item) => item.id !== threadId)?.id ?? null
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
      const optimisticMessage: ChatMessage = {
        id: -Date.now(),
        threadId: activeId,
        sender: 'USER',
        content: text,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimisticMessage])
      scrollToBottom()
      await sendMessage(activeId, text)
      await loadMessages(activeId)
      queueMicrotask(() => inputRef.current?.focus())
    } catch (e: any) {
      setMessages((prev) => prev.filter((message) => message.id >= 0))
      setInput(text)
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
            onChange={(event) => setNewTitle(event.target.value)}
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
              {threads.map((thread) => (
                <div key={thread.id} className={`chatThreadRow ${thread.id === activeId ? 'active' : ''}`}>
                  <button className="chatThreadItem" onClick={() => setActiveId(thread.id)} title={thread.title} type="button">
                    <span className="chatThreadTitle">{thread.title}</span>
                  </button>
                  <button className="chatThreadDelete" type="button" onClick={() => void onDeleteThread(thread.id)} title="Xóa hội thoại">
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
            <div className="muted chatHint">Trợ lý trả lời dựa trên dữ liệu HRM hiện có và quyền truy cập của tài khoản.</div>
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
              {messages.map((message) => (
                <div key={message.id} className={`chatRow ${message.sender === 'USER' ? 'isUser' : 'isBot'}`}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: '100%' }}>
                    <div className={`chatBubble ${message.sender === 'USER' ? 'user' : 'bot'}`}>{displayMessageContent(message)}</div>
                    <div className="muted" style={{ fontSize: 12, textAlign: message.sender === 'USER' ? 'right' : 'left' }}>
                      {message.sender === 'USER' ? 'Bạn' : 'Trợ lý'} · {formatDateTime(message.createdAt)}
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
              {quickPrompts.map((prompt) => (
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
              onChange={(event) => setInput(event.target.value)}
              placeholder={activeId ? 'Nhập nội dung... (Enter để gửi, Shift+Enter để xuống dòng)' : 'Chọn hội thoại trước'}
              disabled={!activeId || sending}
              rows={1}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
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
