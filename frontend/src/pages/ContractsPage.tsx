import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Contract, UpsertContract } from '../lib/contractsApi'
import { createContract, deleteContract, listContracts, updateContract } from '../lib/contractsApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'

function toDatetimeLocal(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 16)
}

function fromDatetimeLocal(value: string): string {
  if (!value) return ''
  return value.length === 16 ? `${value}:00` : value
}

const emptyForm: UpsertContract = {
  nhanVienId: 0,
  ngayVaoLam: '',
  ngayKetThuc: '',
  moTa: '',
  ngayKy: '',
}

function toLocalInputValue(date: Date): string {
  const tz = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - tz).toISOString().slice(0, 16)
}

function buildDefaultContractForm(): UpsertContract {
  const now = new Date()
  const end = new Date(now)
  end.setFullYear(end.getFullYear() + 1)
  const signed = new Date(now)
  signed.setDate(signed.getDate() - 1)
  return {
    nhanVienId: 0,
    ngayVaoLam: `${toLocalInputValue(now)}:00`,
    ngayKetThuc: `${toLocalInputValue(end)}:00`,
    moTa: '',
    ngayKy: `${toLocalInputValue(signed)}:00`,
  }
}

export function ContractsPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: Contract[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [employees, setEmployees] = useState<LookupItem[]>([])
  const employeeNameById = useMemo(() => new Map(employees.map((x) => [x.id, x.name])), [employees])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Contract | null>(null)
  const [form, setForm] = useState<UpsertContract>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listContracts({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, employeeId, page, size, toast])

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
    setForm(buildDefaultContractForm())
    setOpen(true)
  }

  function startEdit(c: Contract) {
    setEditing(c)
    setForm({
      nhanVienId: c.nhanVienId,
      ngayVaoLam: c.ngayVaoLam,
      ngayKetThuc: c.ngayKetThuc,
      moTa: c.moTa ?? '',
      ngayKy: c.ngayKy,
    })
    setOpen(true)
  }

  async function onSave() {
    const start = fromDatetimeLocal(form.ngayVaoLam)
    const end = fromDatetimeLocal(form.ngayKetThuc)
    const signedAt = fromDatetimeLocal(form.ngayKy)
    if (!form.nhanVienId || form.nhanVienId <= 0) {
      toast.error('Lưu thất bại', 'Vui lòng chọn nhân viên')
      return
    }
    if (!start || !end || !signedAt) {
      toast.error('Lưu thất bại', 'Vui lòng nhập đủ ngày ký, ngày vào làm và ngày kết thúc')
      return
    }
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      toast.error('Lưu thất bại', 'Ngày kết thúc phải sau ngày vào làm')
      return
    }
    if (new Date(signedAt).getTime() > new Date(start).getTime()) {
      toast.error('Lưu thất bại', 'Ngày ký không được sau ngày vào làm')
      return
    }

    setSaving(true)
    try {
      const payload: UpsertContract = {
        ...form,
        moTa: form.moTa ? String(form.moTa) : null,
        ngayVaoLam: start,
        ngayKetThuc: end,
        ngayKy: signedAt,
      }
      if (editing) {
        await updateContract(editing.id, payload)
        toast.success('Cập nhật thành công', 'Hợp đồng đã được cập nhật.')
      } else {
        await createContract(payload)
        toast.success('Thêm thành công', 'Hợp đồng mới đã được tạo.')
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
    if (!confirm('Xoá hợp đồng này?')) return
    try {
      await deleteContract(id)
      toast.success('Đã xoá', 'Hợp đồng đã được xoá.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoá thất bại')
      toast.error('Xoá thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Hợp đồng</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý hợp đồng theo nhân viên.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button
            className="btn"
            onClick={() => navigate('/hrm/employees')}
            title="Quay lại danh sách nhân viên"
          >
            ← Quay lại danh sách nhân viên
          </button>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm hợp đồng
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 520px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo mã hợp đồng / mô tả..."
              style={{ maxWidth: 420 }}
            />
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
                <th>Mã</th>
                <th>Nhân viên</th>
                <th>Ngày ký</th>
                <th>Vào làm</th>
                <th>Kết thúc</th>
                <th style={{ width: 220 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td style={{ fontWeight: 900 }}>{c.maHopDong}</td>
                    <td>
                      {employeeNameById.get(c.nhanVienId) ? (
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
                              setEmployeeId(String(c.nhanVienId))
                              setPage(0)
                            }}
                            title={`Xem tất cả hợp đồng của ${employeeNameById.get(c.nhanVienId)}`}
                          >
                            {employeeNameById.get(c.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {c.nhanVienId})</span>
                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)' }}
                          onClick={() => {
                            setEmployeeId(String(c.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {c.nhanVienId}
                        </span>
                      )}
                    </td>
                    <td>{toDatetimeLocal(c.ngayKy)}</td>
                    <td>{toDatetimeLocal(c.ngayVaoLam)}</td>
                    <td>{toDatetimeLocal(c.ngayKetThuc)}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(c)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(c.id)}>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật hợp đồng' : 'Thêm hợp đồng'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>

            <div className="stack12" style={{ maxWidth: 920 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 420px' }}>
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
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày ký
                  </label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={toDatetimeLocal(form.ngayKy)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayKy: fromDatetimeLocal(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày vào làm
                  </label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={toDatetimeLocal(form.ngayVaoLam)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayVaoLam: fromDatetimeLocal(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày kết thúc
                  </label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={toDatetimeLocal(form.ngayKetThuc)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayKetThuc: fromDatetimeLocal(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  Mô tả
                </label>
                <textarea
                  className="input"
                  rows={5}
                  value={String(form.moTa ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, moTa: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

