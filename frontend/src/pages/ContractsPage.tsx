import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Contract, UpsertContract } from '../lib/contractsApi'
import { createContract, deleteContract, listContracts, updateContract } from '../lib/contractsApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { useConfirm } from '../components/confirm'

function toDatetimeLocal(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 16)
}

function fromDatetimeLocal(value: string): string {
  if (!value) return ''
  return value.length === 16 ? `${value}:00` : value
}

function toDisplayDateTime(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN')
}

function getContractStatus(contract: Contract): string {
  const now = new Date()
  const end = new Date(contract.ngayKetThuc)
  if (Number.isNaN(end.getTime())) return 'Chưa rõ'
  if (end.getTime() < now.getTime()) return 'Đã hết hạn'
  const daysLeft = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft <= 30) return 'Sắp hết hạn'
  return 'Còn hiệu lực'
}

function getContractDurationText(contract: Contract): string {
  const start = new Date(contract.ngayVaoLam)
  const end = new Date(contract.ngayKetThuc)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-'
  const days = Math.max(0, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
  return `${days.toLocaleString('vi-VN')} ngày`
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
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState('')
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
  const [detailContract, setDetailContract] = useState<Contract | null>(null)
  const [form, setForm] = useState<UpsertContract>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listContracts({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        status: statusFilter || undefined,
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
  }, [keyword, employeeId, statusFilter, page, size, toast])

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

  function openDetail(c: Contract) {
    setDetailContract(c)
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
    const ok = await confirm({
      title: 'Xóa hợp đồng?',
      message: 'Hợp đồng này sẽ bị xóa khỏi hồ sơ nhân viên.',
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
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

        <div className="filterGrid" style={{ marginTop: 12 }}>
          <select
            className="input"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value)
              setPage(0)
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Còn hiệu lực</option>
            <option value="EXPIRING">Sắp hết hạn 30 ngày</option>
            <option value="EXPIRED">Đã hết hạn</option>
          </select>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setKeyword('')
              setEmployeeId('')
              setStatusFilter('')
              setPage(0)
            }}
          >
            Xóa lọc
          </button>
        </div>

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup>
              <col style={{ width: '14%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '22%' }} />
            </colgroup>
            <thead>
              <tr>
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
                  <td colSpan={6} className="muted">
                    Không có dữ liệu
                  </td>
                </tr>
              ) : (
                data.content.map((c) => (
                  <tr key={c.id}>
                    <td title={c.maHopDong}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom', fontWeight: 900 }}>
                        {c.maHopDong}
                      </span>
                    </td>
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
                              whiteSpace: 'nowrap',
                              display: 'inline-block',
                              maxWidth: '100%',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              verticalAlign: 'bottom',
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
                    <td title={toDatetimeLocal(c.ngayKy)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDatetimeLocal(c.ngayKy)}
                      </span>
                    </td>
                    <td title={toDatetimeLocal(c.ngayVaoLam)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDatetimeLocal(c.ngayVaoLam)}
                      </span>
                    </td>
                    <td title={toDatetimeLocal(c.ngayKetThuc)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {toDatetimeLocal(c.ngayKetThuc)}
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => openDetail(c)}>
                          Chi tiết
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => startEdit(c)}>
                          Sửa
                        </button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => onDelete(c.id)}>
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

      {detailContract ? (
        <div className="modalOverlay" onMouseDown={() => setDetailContract(null)}>
          <div className="card modalCard" style={{ maxWidth: 860 }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiết hợp đồng</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  {detailContract.maHopDong} · {employeeNameById.get(detailContract.nhanVienId) || `ID: ${detailContract.nhanVienId}`}
                </div>
              </div>
              <button className="btn" onClick={() => setDetailContract(null)}>
                Đóng
              </button>
            </div>

            <div className="stack16">
              <div className="detailGrid">
                <div>
                  <span className="muted">Mã hợp đồng</span>
                  <strong>{detailContract.maHopDong}</strong>
                </div>
                <div>
                  <span className="muted">Nhân viên</span>
                  <strong>{employeeNameById.get(detailContract.nhanVienId) || `ID: ${detailContract.nhanVienId}`}</strong>
                </div>
                <div>
                  <span className="muted">Trạng thái</span>
                  <strong>{getContractStatus(detailContract)}</strong>
                </div>
                <div>
                  <span className="muted">Thời hạn</span>
                  <strong>{getContractDurationText(detailContract)}</strong>
                </div>
                <div>
                  <span className="muted">Ngày ký</span>
                  <strong>{toDisplayDateTime(detailContract.ngayKy)}</strong>
                </div>
                <div>
                  <span className="muted">Ngày vào làm</span>
                  <strong>{toDisplayDateTime(detailContract.ngayVaoLam)}</strong>
                </div>
                <div>
                  <span className="muted">Ngày kết thúc</span>
                  <strong>{toDisplayDateTime(detailContract.ngayKetThuc)}</strong>
                </div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Mô tả</div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {detailContract.moTa?.trim() ? detailContract.moTa : 'Không có mô tả'}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

