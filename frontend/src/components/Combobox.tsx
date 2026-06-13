import { useEffect, useMemo, useRef, useState } from 'react'

export type ComboboxItem = { id: number; name: string }

export function Combobox({
  items,
  valueId,
  onChange,
  placeholder,
  disabled,
  emptyText,
}: {
  items: ComboboxItem[]
  valueId: number | null
  onChange: (nextId: number | null) => void
  placeholder?: string
  disabled?: boolean
  emptyText?: string
}) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const selectedName = useMemo(() => {
    if (!valueId) return ''
    return items.find((x) => x.id === valueId)?.name ?? ''
  }, [items, valueId])

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((it) => String(it.name ?? '').toLowerCase().includes(q))
  }, [items, query])

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      if (!rootRef.current) return
      const t = e.target as Node | null
      if (t && rootRef.current.contains(t)) return

      // Auto-select logic for mouse-out
      if (open && query.trim() !== '' && filtered.length > 0) {
        const it = filtered[highlight]
        if (it) onChange(it.id)
      }

      setOpen(false)
      setQuery('')
    }
    // Using capture: true to ensure we catch the event before stopPropagation()
    document.addEventListener('mousedown', onDocMouseDown, true)
    return () => document.removeEventListener('mousedown', onDocMouseDown, true)
  }, [filtered, highlight, onChange, open, query])

  useEffect(() => {
    if (open) setHighlight(0)
  }, [open, query])

  function commitSelect(it: ComboboxItem) {
    onChange(it.id)
    setOpen(false)
    setQuery('')
    window.setTimeout(() => inputRef.current?.blur(), 0)
  }

  function handleBlur(e: React.FocusEvent) {
    // Check if focus is moving outside the component
    if (!rootRef.current?.contains(e.relatedTarget as Node)) {
      // If the user was searching and there are matches, auto-select the highlighted one
      if (open && query.trim() !== '' && filtered.length > 0) {
        const it = filtered[highlight]
        if (it) onChange(it.id)
      }
      setOpen(false)
      setQuery('')
    }
  }

  const inputValue = open ? query : selectedName

  return (
    <div ref={rootRef} className="comboRoot" data-open={open ? 'true' : 'false'}>
      <input
        ref={inputRef}
        className="input comboInput"
        disabled={disabled}
        value={inputValue}
        placeholder={placeholder}
        onBlur={handleBlur}
        onFocus={() => {
          if (disabled) return
          setOpen(true)
          setQuery('')
        }}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
            setOpen(true)
            setQuery('')
            return
          }
          if (!open) return
          if (e.key === 'Escape') {
            setOpen(false)
            setQuery('')
            return
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlight((h) => Math.min(h + 1, Math.max(0, filtered.length - 1)))
            return
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlight((h) => Math.max(0, h - 1))
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            const it = filtered[highlight]
            if (it) commitSelect(it)
          }
        }}
      />

      {open ? (
        <div className="comboMenu" role="listbox">
          {filtered.length === 0 ? (
            <div className="comboEmpty">{emptyText ?? 'Không có dữ liệu'}</div>
          ) : (
            filtered.slice(0, 120).map((it, idx) => (
              <button
                key={it.id}
                type="button"
                className="comboItem"
                data-active={idx === highlight ? 'true' : 'false'}
                onMouseEnter={() => setHighlight(idx)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  commitSelect(it)
                }}
              >
                <span className="comboItemName">{it.name}</span>
                <span className="comboItemMeta">ID: {it.id}</span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}


