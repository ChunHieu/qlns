import { createContext, useCallback, useContext, useMemo, useState } from 'react'

type ConfirmOptions = {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'primary'
}

type PendingConfirm = ConfirmOptions & {
  resolve: (value: boolean) => void
}

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null)

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null)

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({
        confirmText: 'Xác nhận',
        cancelText: 'Hủy',
        tone: 'primary',
        ...options,
        resolve,
      })
    })
  }, [])

  const close = useCallback((value: boolean) => {
    setPending((current) => {
      current?.resolve(value)
      return null
    })
  }, [])

  const value = useMemo(() => confirm, [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {pending ? (
        <div className="modalOverlay confirmOverlay" onMouseDown={() => close(false)}>
          <div className="card confirmCard" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
            <div className={`confirmIcon ${pending.tone === 'danger' ? 'danger' : 'primary'}`}>!</div>
            <div className="confirmContent">
              <div className="confirmTitle">{pending.title}</div>
              {pending.message ? <div className="muted confirmMessage">{pending.message}</div> : null}
            </div>
            <div className="confirmActions">
              <button className="btn" type="button" onClick={() => close(false)}>
                {pending.cancelText}
              </button>
              <button className={`btn ${pending.tone === 'danger' ? 'btnDanger' : 'btnPrimary'}`} type="button" onClick={() => close(true)}>
                {pending.confirmText}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext)
  if (!confirm) {
    return async () => window.confirm('Bạn có chắc chắn muốn tiếp tục?')
  }
  return confirm
}

