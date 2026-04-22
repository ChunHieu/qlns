import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Position, UpsertPosition } from '../lib/positionsApi'
import { createPosition, deletePosition, listPositions, updatePosition } from '../lib/positionsApi'
import { useToast } from '../components/toast'

const emptyForm: UpsertPosition = {
  tenChucVu: '',
  luongCoBan: 0,
  moTa: '',
}

export function PositionsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Position[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Position | null>(null)
  const [form, setForm] = useState<UpsertPosition>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listPositions({ keyword: keyword.trim() || undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      setError(msg)
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setForm({ ...emptyForm })
    setOpen(true)
  }

  function startEdit(p: Position) {
    setEditing(p)
    setForm({ tenChucVu: p.tenChucVu, luongCoBan: p.luongCoBan, moTa: p.moTa ?? '' })
    setOpen(true)
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      const payload: UpsertPosition = { ...form, moTa: form.moTa ? String(form.moTa) : null }
      if (editing) {
        await updatePosition(editing.id, payload)
        toast.success('Cập nhật thành công', 'Chức vụ đã được cập nhật.')
      } else {
        await createPosition(payload)
        toast.success('Thêm thành công', 'Chức vụ mới đã được tạo.')
      }
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Lưu thất bại')
      setError(msg)
      toast.error('Lưu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!confirm('Xoá chức vụ này?')) return
    setError(null)
    try {
      await deletePosition(id)
      toast.success('Đã xoá', 'Chức vụ đã được xoá.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoá thất bại')
      setError(msg)
      toast.error('Xoá thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Chức vụ</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Mã chức vụ sẽ được hệ thống tự sinh khi tạo mới.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm chức vụ
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 320px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo mã hoặc tên chức vụ..."
              style={{ maxWidth: 420 }}
            />
            <span className="pill">Tổng: {data.totalElements}</span>
          </div>
          <div className="row">
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Trước
            </button>
            <div className="muted" style={{ fontSize: 13 }}>
              Trang {page + 1}/{Math.max(data.totalPages, 1)}
            </div>
            <button className="btn" disabled={!canNext || loading} onClick={() => setPage((p) => (canNext ? p + 1 : p))}>
              Sau
            </button>
          </div>
        </div>

        {error ? (
          <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>
            {error}
          </div>
        ) : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Mã</th>
                <th>Tên chức vụ</th>
                <th>Lương cơ bản</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.maChucVu}</td>
                    <td style={{ fontWeight: 800 }}>{p.tenChucVu}</td>
                    <td>{p.luongCoBan.toLocaleString('vi-VN')}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(p)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(p.id)}>
                          Xoá
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open ? (
        <div className="modalOverlay" onMouseDown={() => !saving && setOpen(false)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật chức vụ' : 'Thêm chức vụ'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>

            {error ? (
              <div className="muted" style={{ marginBottom: 12, color: 'rgba(251,113,133,0.95)' }}>
                {error}
              </div>
            ) : null}

            <div className="stack12" style={{ maxWidth: 720 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 360px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tên chức vụ
                  </label>
                  <input
                    className="input"
                    value={form.tenChucVu}
                    onChange={(e) => setForm((s) => ({ ...s, tenChucVu: e.target.value }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Lương cơ bản
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={form.luongCoBan}
                    onChange={(e) => setForm((s) => ({ ...s, luongCoBan: Number(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  Mô tả
                </label>
                <textarea
                  className="input"
                  value={String(form.moTa ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, moTa: e.target.value }))}
                  rows={5}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

