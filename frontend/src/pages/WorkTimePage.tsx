import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { WorkTime, UpsertWorkTime } from '../lib/workTimeApi'
import { createWorkTime, deleteWorkTime, listWorkTime, recalculateWorkTime, updateWorkTime } from '../lib/workTimeApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'

const emptyForm: UpsertWorkTime = { nhanVienId: 0, soNgayCongGoc: 0, thangNam: '' }

function parseWorkDays(v: string) {
  if (v.trim() === '') return 0
  const n = Number(v)
  if (!Number.isFinite(n)) return 0
  if (n < 0) return 0
  if (n > 31) return 31
  return n
}

export function WorkTimePage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [employeeId, setEmployeeId] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: WorkTime[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [employees, setEmployees] = useState<LookupItem[]>([])
  const employeeNameById = useMemo(() => new Map(employees.map((x) => [x.id, x.name])), [employees])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<WorkTime | null>(null)
  const [form, setForm] = useState<UpsertWorkTime>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listWorkTime({ employeeId: Number.isFinite(emp as any) ? emp : undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [employeeId, page, size, toast])

  const reloadAndRecalculate = useCallback(async () => {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      await recalculateWorkTime({ employeeId: Number.isFinite(emp as any) ? emp : undefined })
      const res = await listWorkTime({ employeeId: Number.isFinite(emp as any) ? emp : undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
      toast.success('Đã tải lại', 'Đã cập nhật công và bảng lương theo dữ liệu hiện tại.')
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải lại được dữ liệu')
      toast.error('Tải lại thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [employeeId, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        setEmployees(await getLookup('nhanvien'))
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách nhân viên')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setForm({ ...emptyForm })
    setOpen(true)
  }

  function startEdit(w: WorkTime) {
    setEditing(w)
    setForm({ nhanVienId: w.nhanVienId, soNgayCongGoc: w.soNgayCongGoc, thangNam: w.thangNam || '' })
    setOpen(true)
  }

  async function onSave() {
    setSaving(true)
    try {
      if (editing) {
        await updateWorkTime(editing.id, form)
        toast.success('Cập nhật thành công', 'Thời gian làm việc đã được cập nhật.')
      } else {
        await createWorkTime(form)
        toast.success('Thêm thành công', 'Thời gian làm việc đã được tạo.')
      }
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Lưu thất bại')
      toast.error('Lưu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!confirm('Xóa dòng thời gian làm việc này?')) return
    try {
      await deleteWorkTime(id)
      toast.success('Đã xóa', 'Dòng thời gian làm việc đã được xóa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xóa thất bại')
      toast.error('Xóa thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Thời gian làm việc</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý công gốc, ngày nghỉ đã duyệt, ngày tăng ca đã duyệt và công thường theo nhân viên.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => navigate('/hrm/employees')} title="Quay lại danh sách nhân viên">
            ← Quay lại danh sách nhân viên
          </button>
          <button className="btn" onClick={reloadAndRecalculate} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 320px' }}>
            <div style={{ width: 260 }}>
              <Combobox
                items={employees}
                valueId={employeeId ? Number(employeeId) : null}
                onChange={(v) => {
                  setEmployeeId(v ? String(v) : '')
                  setPage(0)
                }}
                placeholder="Lọc theo nhân viên..."
                emptyText="Không tìm thấy nhân viên"
              />
            </div>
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

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nhân viên</th>
                <th>Công gốc</th>
                <th>Nghỉ đã duyệt</th>
                <th>Tăng ca đã duyệt</th>
                <th>Công thường</th>
                <th>Tháng/Năm</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((w) => (
                  <tr key={w.id}>
                    <td>{w.id}</td>
                    <td>
                      {employeeNameById.get(w.nhanVienId) ? (
                        <>
                          <span
                            style={{
                              fontWeight: 800,
                              cursor: 'pointer',
                              color: 'var(--primary)',
                              textDecoration: 'underline',
                              textUnderlineOffset: '4px',
                              textDecorationColor: 'rgba(110, 231, 255, 0.3)',
                            }}
                            onClick={() => {
                              setEmployeeId(String(w.nhanVienId))
                              setPage(0)
                            }}
                            title={`Xem tất cả ngày công của ${employeeNameById.get(w.nhanVienId)}`}
                          >
                            {employeeNameById.get(w.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {w.nhanVienId})</span>
                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)' }}
                          onClick={() => {
                            setEmployeeId(String(w.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {w.nhanVienId}
                        </span>
                      )}
                    </td>
                    <td>{w.soNgayCongGoc}</td>
                    <td>{w.tongNgayNghiDaDuyet}</td>
                    <td>{w.tongNgayTangCaDaDuyet}</td>
                    <td style={{ fontWeight: 900 }}>{w.soNgayCongTinhLuong}</td>
                    <td>{w.thangNam || 'Chưa rõ'}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(w)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(w.id)}>
                          Xóa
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật' : 'Thêm'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>

            <div className="stack12" style={{ maxWidth: 720 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 300px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Nhân viên
                  </label>
                  <Combobox
                    items={employees}
                    valueId={form.nhanVienId || null}
                    onChange={(v) => setForm((s) => ({ ...s, nhanVienId: v ?? 0 }))}
                    placeholder="Gõ tên nhân viên để tìm..."
                    emptyText="Không tìm thấy nhân viên"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 150px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Công gốc
                  </label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={31}
                    step="0.5"
                    value={form.soNgayCongGoc}
                    onChange={(e) => setForm((s) => ({ ...s, soNgayCongGoc: parseWorkDays(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 150px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tháng/Năm
                  </label>
                  <input
                    className="input"
                    type="month"
                    value={
                      form.thangNam
                        ? (() => {
                            const parts = form.thangNam.split('/')
                            if (parts.length === 2) {
                              const [m, y] = parts
                              return `${y}-${m.padStart(2, '0')}`
                            }
                            return form.thangNam
                          })()
                        : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      if (val) {
                        const [y, m] = val.split('-')
                        setForm((s) => ({ ...s, thangNam: `${m}/${y}` }))
                      } else {
                        setForm((s) => ({ ...s, thangNam: '' }))
                      }
                    }}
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
