import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Payroll, UpsertPayroll } from '../lib/payrollApi'
import { createPayroll, deletePayroll, listPayroll, updatePayroll } from '../lib/payrollApi'
import { useToast } from '../components/toast'
import { getLookup, type LookupItem } from '../lib/lookupsApi'

const emptyForm: UpsertPayroll = {
  nhanVienId: 0,
  chucVuId: 0,
  thoiGianLamViecId: 0,
  luongCoBanId: 0,
  phuCapId: 0,
  khenThuongId: 0,
  khoanTruId: 0,
  ngayThanhToan: '',
  phuongThucThanhToan: 'MOMO',
}

function nowLocalDateTimeInputValue() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toIsoLocalDateTime(v: string) {
  // "YYYY-MM-DDTHH:mm" -> "YYYY-MM-DDTHH:mm:00"
  if (!v) return v
  return v.length === 16 ? `${v}:00` : v
}

export function PayrollPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Payroll[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [lookups, setLookups] = useState<{
    nhanvien: LookupItem[]
    chucvu: LookupItem[]
    thoigianlamviec: LookupItem[]
    luongcoban: LookupItem[]
    phucap: LookupItem[]
    khenthuong: LookupItem[]
    khoantru: LookupItem[]
  }>({
    nhanvien: [],
    chucvu: [],
    thoigianlamviec: [],
    luongcoban: [],
    phucap: [],
    khenthuong: [],
    khoantru: [],
  })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Payroll | null>(null)
  const [form, setForm] = useState<UpsertPayroll>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listPayroll({ keyword: keyword.trim() || undefined, employeeId: Number.isFinite(emp as any) ? emp : undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      setError(msg)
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
        const [nhanvien, chucvu, thoigianlamviec, luongcoban, phucap, khenthuong, khoantru] = await Promise.all([
          getLookup('nhanvien'),
          getLookup('chucvu'),
          getLookup('thoigianlamviec'),
          getLookup('luongcoban'),
          getLookup('phucap'),
          getLookup('khenthuong'),
          getLookup('khoantru'),
        ])
        setLookups({ nhanvien, chucvu, thoigianlamviec, luongcoban, phucap, khenthuong, khoantru })
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu chọn')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setForm({ ...emptyForm, ngayThanhToan: toIsoLocalDateTime(nowLocalDateTimeInputValue()) })
    setOpen(true)
  }

  function startEdit(p: Payroll) {
    setEditing(p)
    setForm({
      nhanVienId: p.nhanVienId,
      chucVuId: p.chucVuId,
      thoiGianLamViecId: p.thoiGianLamViecId,
      luongCoBanId: p.luongCoBanId,
      phuCapId: p.phuCapId,
      khenThuongId: p.khenThuongId,
      khoanTruId: p.khoanTruId,
      ngayThanhToan: p.ngayThanhToan,
      phuongThucThanhToan: p.phuongThucThanhToan,
    })
    setOpen(true)
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await updatePayroll(editing.id, form)
        toast.success('Cập nhật thành công', 'Bảng lương đã được cập nhật.')
      } else {
        await createPayroll(form)
        toast.success('Thêm thành công', 'Bảng lương mới đã được tạo.')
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
    if (!confirm('Xoá dòng lương này?')) return
    setError(null)
    try {
      await deletePayroll(id)
      toast.success('Đã xoá', 'Dòng lương đã được xoá.')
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
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Lương</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý bảng lương (theo từng lần thanh toán).
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm bảng lương
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 420px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo phương thức/ phụ cấp/ khoản trừ/ lý do khen thưởng..."
              style={{ maxWidth: 520 }}
            />
            <input
              className="input"
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value)
                setPage(0)
              }}
              placeholder="Lọc theo NhanVienID (tuỳ chọn)"
              style={{ maxWidth: 260 }}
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
                <th>NV</th>
                <th>Tổng thu nhập</th>
                <th>Ngày thanh toán</th>
                <th>Phương thức</th>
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
                data.content.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.nhanVienId}</td>
                    <td style={{ fontWeight: 900 }}>{Number(p.tongThuNhap).toLocaleString('vi-VN')}</td>
                    <td>{String(p.ngayThanhToan)}</td>
                    <td>{p.phuongThucThanhToan}</td>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật bảng lương' : 'Thêm bảng lương'}</div>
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

            <div className="stack12" style={{ maxWidth: 920 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    NhanVienID
                  </label>
                  <select
                    className="input"
                    value={form.nhanVienId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, nhanVienId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn nhân viên...
                    </option>
                    {lookups.nhanvien.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    ChucVuID
                  </label>
                  <select
                    className="input"
                    value={form.chucVuId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, chucVuId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn chức vụ...
                    </option>
                    {lookups.chucvu.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    ThoiGianLamViecID
                  </label>
                  <select
                    className="input"
                    value={form.thoiGianLamViecId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, thoiGianLamViecId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn số ngày công...
                    </option>
                    {lookups.thoigianlamviec.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} ngày (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    LuongCoBanID
                  </label>
                  <select
                    className="input"
                    value={form.luongCoBanId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, luongCoBanId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn lương cơ bản...
                    </option>
                    {lookups.luongcoban.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    PhuCapID
                  </label>
                  <select
                    className="input"
                    value={form.phuCapId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, phuCapId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn phụ cấp...
                    </option>
                    {lookups.phucap.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    KhenThuongID
                  </label>
                  <select
                    className="input"
                    value={form.khenThuongId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, khenThuongId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn khen thưởng...
                    </option>
                    {lookups.khenthuong.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    KhoanTruID
                  </label>
                  <select
                    className="input"
                    value={form.khoanTruId || ''}
                    onChange={(e) => setForm((s) => ({ ...s, khoanTruId: Number(e.target.value) }))}
                  >
                    <option value="" disabled>
                      Chọn khoản trừ...
                    </option>
                    {lookups.khoantru.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} (ID: {it.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngày thanh toán
                  </label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={String(form.ngayThanhToan || '').slice(0, 16)}
                    onChange={(e) => setForm((s) => ({ ...s, ngayThanhToan: toIsoLocalDateTime(e.target.value) }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Phương thức
                  </label>
                  <input
                    className="input"
                    value={form.phuongThucThanhToan}
                    onChange={(e) => setForm((s) => ({ ...s, phuongThucThanhToan: e.target.value }))}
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

