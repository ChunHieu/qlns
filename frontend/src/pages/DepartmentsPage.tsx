import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Department, UpsertDepartment } from '../lib/departmentsApi'
import { createDepartment, deleteDepartment, listDepartments, updateDepartment } from '../lib/departmentsApi'
import { useToast } from '../components/toast'

const emptyForm: UpsertDepartment = {
  maPhongBan: '',
  tenPhongBan: '',
}

export function DepartmentsPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Department[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)
  const [form, setForm] = useState<UpsertDepartment>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listDepartments({ keyword: keyword.trim() || undefined, page, size })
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

  function startEdit(d: Department) {
    setEditing(d)
    setForm({ maPhongBan: d.maPhongBan, tenPhongBan: d.tenPhongBan })
    setOpen(true)
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await updateDepartment(editing.id, form)
        toast.success('Cập nhật thành công', 'Phòng ban đã được cập nhật.')
      } else {
        await createDepartment(form)
        toast.success('Thêm thành công', 'Phòng ban mới đã được tạo.')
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
    if (!confirm('Xoá phòng ban này?')) return
    setError(null)
    try {
      await deleteDepartment(id)
      toast.success('Đã xoá', 'Phòng ban đã được xoá.')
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
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Phòng ban</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý phòng ban.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm phòng ban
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
              placeholder="Tìm theo mã hoặc tên phòng ban..."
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
                <th>Mã phòng ban</th>
                <th>Tên phòng ban</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id}</td>
                    <td>{d.maPhongBan}</td>
                    <td style={{ fontWeight: 800 }}>{d.tenPhongBan}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(d)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(d.id)}>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật phòng ban' : 'Thêm phòng ban'}</div>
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

            <div className="row" style={{ alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Mã phòng ban
                  </label>
                  <input
                    className="input"
                    value={form.maPhongBan}
                    onChange={(e) => setForm((s) => ({ ...s, maPhongBan: e.target.value }))}
                  />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tên phòng ban
                  </label>
                  <input
                    className="input"
                    value={form.tenPhongBan}
                    onChange={(e) => setForm((s) => ({ ...s, tenPhongBan: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

