import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Employee, UpsertEmployee } from '../lib/employeesApi'
import { createEmployee, deleteEmployee, listEmployees, updateEmployee } from '../lib/employeesApi'
import type { LookupItem } from '../lib/lookupsApi'
import { getLookup } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { listWorkHistory, type WorkHistory } from '../lib/workHistoryApi'

function toDatetimeLocal(value?: string | null): string {
  if (!value) return ''
  // expects ISO string, output yyyy-MM-ddTHH:mm
  return value.slice(0, 10)
}

function fromDatetimeLocal(value: string): string {
  // Convert yyyy-MM-ddTHH:mm -> yyyy-MM-ddTHH:mm:00
  if (!value) return ''
  return value.length === 10 ? `${value}T00:00:00` : value
}

const emptyForm: UpsertEmployee = {
  maNv: '',
  tenNv: '',
  hinhAnh: '',
  ngaySinh: '2000-01-01T00:00:00',
  noiSinh: '',
  gioiTinh: 'Nam',
  danTocId: 1,
  email: '',
  sdt: '',
  cccd: '',
  ngayCap: '2024-01-01T00:00:00',
  noiCap: '',
  diaChi: '',
  trinhDoId: 1,
  phongBanId: 1,
  chucVuId: 1,
  bangCapId: 1,
  chuyenMonId: 1,
  quocTichId: 3,
  tonGiaoId: 1,
}

export function EmployeesPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ content: Employee[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [form, setForm] = useState<UpsertEmployee>(emptyForm)
  const [saving, setSaving] = useState(false)

  // Work History Popup
  const [historyOpen, setHistoryOpen] = useState(false)
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null)
  const [historyData, setHistoryData] = useState<WorkHistory[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const [lookups, setLookups] = useState<{
    dantoc: LookupItem[]
    phongban: LookupItem[]
    chucvu: LookupItem[]
    bangcap: LookupItem[]
    chuyenmon: LookupItem[]
    trinhdo: LookupItem[]
    quoctich: LookupItem[]
    tongiao: LookupItem[]
  }>({
    dantoc: [],
    phongban: [],
    chucvu: [],
    bangcap: [],
    chuyenmon: [],
    trinhdo: [],
    quoctich: [],
    tongiao: [],
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listEmployees({ keyword: keyword.trim() || undefined, page, size })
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

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [dantoc, phongban, chucvu, bangcap, chuyenmon, trinhdo, quoctich, tongiao] = await Promise.all([
          getLookup('dantoc'),
          getLookup('phongban'),
          getLookup('chucvu'),
          getLookup('bangcap'),
          getLookup('chuyenmon'),
          getLookup('trinhdo'),
          getLookup('quoctich'),
          getLookup('tongiao'),
        ])
        if (!mounted) return
        setLookups({ dantoc, phongban, chucvu, bangcap, chuyenmon, trinhdo, quoctich, tongiao })
      } catch {
        // ignore: form will fall back to ID inputs if lookups fail
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  const phongBanNameById = useMemo(() => new Map(lookups.phongban.map((x) => [x.id, x.name])), [lookups.phongban])
  const chucVuNameById = useMemo(() => new Map(lookups.chucvu.map((x) => [x.id, x.name])), [lookups.chucvu])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setForm({ ...emptyForm, maNv: '', tenNv: '' })
    setOpen(true)
  }

  function startEdit(e: Employee) {
    setEditing(e)
    setForm({ ...e })
    setOpen(true)
  }

  async function viewHistory(e: Employee) {
    setViewingEmployee(e)
    setHistoryOpen(true)
    setHistoryLoading(true)
    try {
      const res = await listWorkHistory({ employeeId: e.id, size: 100 })
      setHistoryData(res.content)
    } catch (err) {
      toast.error('Lỗi', 'Không thể tải quá trình công tác')
    } finally {
      setHistoryLoading(false)
    }
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      const payload: UpsertEmployee = {
        ...form,
        hinhAnh: form.hinhAnh ? String(form.hinhAnh) : null,
        ngaySinh: fromDatetimeLocal(form.ngaySinh),
        ngayCap: fromDatetimeLocal(form.ngayCap),
      }
      if (editing) {
        await updateEmployee(editing.id, payload)
        toast.success('Cập nhật thành công', 'Thông tin nhân viên đã được cập nhật.')
      } else {
        await createEmployee(payload)
        toast.success('Thêm thành công', 'Nhân viên mới đã được tạo.')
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
    if (!confirm('Xoá nhân viên này?')) return
    setError(null)
    try {
      await deleteEmployee(id)
      toast.success('Đã xoá', 'Nhân viên đã được xoá.')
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
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Nhân viên</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý danh sách nhân viên.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm nhân viên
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
              placeholder="Tìm theo mã, tên, email, SĐT, CCCD..."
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
            <button
              className="btn"
              disabled={!canNext || loading}
              onClick={() => setPage((p) => (canNext ? p + 1 : p))}
            >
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
                <th>Mã NV</th>
                <th>Tên</th>
                <th>Email</th>
                <th>SĐT</th>
                <th>PB</th>
                <th>CV</th>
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
                data.content.map((e) => (
                  <tr key={e.id}>
                    <td>{e.id}</td>
                    <td>{e.maNv}</td>
                    <td style={{ fontWeight: 800 }}>
                      <span
                        onClick={() => viewHistory(e)}
                        style={{
                          color: 'var(--primary)',
                          textDecoration: 'underline',
                          textUnderlineOffset: '4px',
                          textDecorationColor: 'rgba(110, 231, 255, 0.3)',
                          cursor: 'pointer'
                        }}
                        title={`Xem quá trình công tác của ${e.tenNv}`}
                      >
                        {e.tenNv}
                      </span>
                    </td>
                    <td>{e.email}</td>
                    <td>{e.sdt}</td>
                    <td>{phongBanNameById.get(e.phongBanId) ?? e.phongBanId}</td>
                    <td>{chucVuNameById.get(e.chucVuId) ?? e.chucVuId}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(e)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(e.id)}>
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

      {historyOpen && viewingEmployee ? (
        <div className="modalOverlay" onMouseDown={() => setHistoryOpen(false)}>
          <div className="card modalCard" style={{ maxWidth: 1000, width: '90%' }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
              <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                <button
                  className="btn"
                  onClick={() => setHistoryOpen(false)}
                  title="Quay lại danh sách nhân viên"
                >
                  ← Quay lại danh sách nhân viên
                </button>
                <div style={{ fontWeight: 900, fontSize: 20 }}>
                  Quá trình công tác: {viewingEmployee.tenNv}
                </div>
              </div>
              <button className="btn" onClick={() => setHistoryOpen(false)}>Đóng</button>
            </div>

            <div style={{ maxHeight: '70vh', overflow: 'auto' }}>
              {historyLoading ? (
                <div className="muted" style={{ padding: 20 }}>Đang tải dữ liệu...</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Thời gian</th>
                      <th>Chức vụ</th>
                      <th>Phòng ban</th>
                      <th>Địa điểm</th>
                      <th>Mô tả</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyData.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="muted">Chưa có dữ liệu quá trình công tác</td>
                      </tr>
                    ) : (
                      historyData.map(h => (
                        <tr key={h.id}>
                          <td>
                            <div>Từ: {new Date(h.tuNgay).toLocaleDateString('vi-VN')}</div>
                            {h.denNgay && <div>Đến: {new Date(h.denNgay).toLocaleDateString('vi-VN')}</div>}
                          </td>
                          <td>{chucVuNameById.get(h.chucVuId) || h.chucVuId}</td>
                          <td>{phongBanNameById.get(h.phongBanId) || h.phongBanId}</td>
                          <td style={{ fontWeight: 600 }}>{h.diaDiem}</td>
                          <td style={{ fontSize: 13 }}>{h.moTa}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {open ? (
        <div className="modalOverlay" onMouseDown={() => !saving && setOpen(false)}>
          <div className="card modalCard" onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật nhân viên' : 'Thêm nhân viên'}</div>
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
                    Mã NV
                  </label>
                  <input className="input" value={form.maNv} onChange={(e) => setForm((s) => ({ ...s, maNv: e.target.value }))} />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tên NV
                  </label>
                  <input className="input" value={form.tenNv} onChange={(e) => setForm((s) => ({ ...s, tenNv: e.target.value }))} />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Email
                  </label>
                  <input className="input" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    SĐT
                  </label>
                  <input className="input" value={form.sdt} onChange={(e) => setForm((s) => ({ ...s, sdt: e.target.value }))} />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    CCCD
                  </label>
                  <input className="input" value={form.cccd} onChange={(e) => setForm((s) => ({ ...s, cccd: e.target.value }))} />
                </div>
              </div>

              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Ngày sinh
                    </label>
                    <input
                      className="input"
                      type="datetime-local"
                      value={toDatetimeLocal(form.ngaySinh)}
                      onChange={(e) => setForm((s) => ({ ...s, ngaySinh: e.target.value }))}
                    />
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Giới tính
                    </label>
                    <select
                      className="input"
                      value={form.gioiTinh}
                      onChange={(e) => setForm((s) => ({ ...s, gioiTinh: e.target.value }))}
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>
                </div>

                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Nơi sinh
                  </label>
                  <input className="input" value={form.noiSinh} onChange={(e) => setForm((s) => ({ ...s, noiSinh: e.target.value }))} />
                </div>
                <div className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    Địa chỉ
                  </label>
                  <input className="input" value={form.diaChi} onChange={(e) => setForm((s) => ({ ...s, diaChi: e.target.value }))} />
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Phòng ban ID
                    </label>
                    {lookups.phongban.length ? (
                      <Combobox
                        items={lookups.phongban}
                        valueId={form.phongBanId || null}
                        onChange={(v) => setForm((s) => ({ ...s, phongBanId: v ?? 0 }))}
                        placeholder="Gõ tên phòng ban..."
                        emptyText="Không tìm thấy phòng ban"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.phongBanId}
                        onChange={(e) => setForm((s) => ({ ...s, phongBanId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Chức vụ ID
                    </label>
                    {lookups.chucvu.length ? (
                      <Combobox
                        items={lookups.chucvu}
                        valueId={form.chucVuId || null}
                        onChange={(v) => setForm((s) => ({ ...s, chucVuId: v ?? 0 }))}
                        placeholder="Gõ tên chức vụ..."
                        emptyText="Không tìm thấy chức vụ"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.chucVuId}
                        onChange={(e) => setForm((s) => ({ ...s, chucVuId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Ngày cấp CCCD
                    </label>
                    <input
                      className="input"
                      type="datetime-local"
                      value={toDatetimeLocal(form.ngayCap)}
                      onChange={(e) => setForm((s) => ({ ...s, ngayCap: e.target.value }))}
                    />
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Nơi cấp
                    </label>
                    <input className="input" value={form.noiCap} onChange={(e) => setForm((s) => ({ ...s, noiCap: e.target.value }))} />
                  </div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Dân tộc ID
                    </label>
                    {lookups.dantoc.length ? (
                      <Combobox
                        items={lookups.dantoc}
                        valueId={form.danTocId || null}
                        onChange={(v) => setForm((s) => ({ ...s, danTocId: v ?? 0 }))}
                        placeholder="Gõ tên dân tộc..."
                        emptyText="Không tìm thấy dân tộc"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.danTocId}
                        onChange={(e) => setForm((s) => ({ ...s, danTocId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Trình độ ID
                    </label>
                    {lookups.trinhdo.length ? (
                      <Combobox
                        items={lookups.trinhdo}
                        valueId={form.trinhDoId || null}
                        onChange={(v) => setForm((s) => ({ ...s, trinhDoId: v ?? 0 }))}
                        placeholder="Gõ tên trình độ..."
                        emptyText="Không tìm thấy trình độ"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.trinhDoId}
                        onChange={(e) => setForm((s) => ({ ...s, trinhDoId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Bằng cấp ID
                    </label>
                    {lookups.bangcap.length ? (
                      <Combobox
                        items={lookups.bangcap}
                        valueId={form.bangCapId || null}
                        onChange={(v) => setForm((s) => ({ ...s, bangCapId: v ?? 0 }))}
                        placeholder="Gõ tên bằng cấp..."
                        emptyText="Không tìm thấy bằng cấp"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.bangCapId}
                        onChange={(e) => setForm((s) => ({ ...s, bangCapId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Chuyên môn ID
                    </label>
                    {lookups.chuyenmon.length ? (
                      <Combobox
                        items={lookups.chuyenmon}
                        valueId={form.chuyenMonId || null}
                        onChange={(v) => setForm((s) => ({ ...s, chuyenMonId: v ?? 0 }))}
                        placeholder="Gõ tên chuyên môn..."
                        emptyText="Không tìm thấy chuyên môn"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.chuyenMonId}
                        onChange={(e) => setForm((s) => ({ ...s, chuyenMonId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Quốc tịch ID
                    </label>
                    {lookups.quoctich.length ? (
                      <Combobox
                        items={lookups.quoctich}
                        valueId={form.quocTichId || null}
                        onChange={(v) => setForm((s) => ({ ...s, quocTichId: v ?? 0 }))}
                        placeholder="Gõ tên quốc tịch..."
                        emptyText="Không tìm thấy quốc tịch"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.quocTichId}
                        onChange={(e) => setForm((s) => ({ ...s, quocTichId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}>
                    <label className="muted" style={{ fontSize: 13 }}>
                      Tôn giáo ID
                    </label>
                    {lookups.tongiao.length ? (
                      <Combobox
                        items={lookups.tongiao}
                        valueId={form.tonGiaoId || null}
                        onChange={(v) => setForm((s) => ({ ...s, tonGiaoId: v ?? 0 }))}
                        placeholder="Gõ tên tôn giáo..."
                        emptyText="Không tìm thấy tôn giáo"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={form.tonGiaoId}
                        onChange={(e) => setForm((s) => ({ ...s, tonGiaoId: Number(e.target.value) }))}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

