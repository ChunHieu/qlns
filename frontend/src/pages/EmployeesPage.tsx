import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Employee, UpsertEmployee, UpsertEmployeeDegree } from '../lib/employeesApi'
import {
  createEmployee,
  createEmployeeDegree,
  deleteEmployee,
  deleteEmployeeDegree,
  getNextEmployeeCode,
  listEmployeeDegrees,
  listEmployees,
  updateEmployee,
  updateEmployeeDegree,
} from '../lib/employeesApi'
import type { LookupItem } from '../lib/lookupsApi'
import { getLookup } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { listWorkHistory, type WorkHistory } from '../lib/workHistoryApi'

function toDateInput(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function fromDateInput(value: string): string {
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

type DegreeRow = UpsertEmployeeDegree & { id?: number }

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
  const [degreeRows, setDegreeRows] = useState<DegreeRow[]>([])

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
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc danh sach')
      setError(msg)
      toast.error('Tai danh sach that bai', msg)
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
      } catch {}
    })()
    return () => {
      mounted = false
    }
  }, [])

  const phongBanNameById = useMemo(() => new Map(lookups.phongban.map((x) => [x.id, x.name])), [lookups.phongban])
  const chucVuNameById = useMemo(() => new Map(lookups.chucvu.map((x) => [x.id, x.name])), [lookups.chucvu])
  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  async function startCreate() {
    setEditing(null)
    try {
      const code = await getNextEmployeeCode()
      setForm({ ...emptyForm, maNv: code, tenNv: '' })
    } catch {
      setForm({ ...emptyForm, maNv: '', tenNv: '' })
    }
    setDegreeRows([{ bangCapId: 1, laBangCapChinh: true }])
    setOpen(true)
  }

  async function startEdit(e: Employee) {
    setEditing(e)
    setForm({ ...e })
    try {
      const rows = await listEmployeeDegrees(e.id)
      setDegreeRows(rows.length ? rows.map((r: any) => ({ ...r })) : [{ bangCapId: e.bangCapId, laBangCapChinh: true }])
    } catch {
      setDegreeRows([{ bangCapId: e.bangCapId, laBangCapChinh: true }])
    }
    setOpen(true)
  }

  async function viewHistory(e: Employee) {
    setViewingEmployee(e)
    setHistoryOpen(true)
    setHistoryLoading(true)
    try {
      const res = await listWorkHistory({ employeeId: e.id, size: 100 })
      setHistoryData(res.content)
    } catch {
      toast.error('Lỗi', 'Không thể tải quá trình công tác')
    } finally {
      setHistoryLoading(false)
    }
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      const primaryBangCapId =
        degreeRows.find((r) => r.laBangCapChinh)?.bangCapId ??
        degreeRows[0]?.bangCapId ??
        form.bangCapId

      const payload: UpsertEmployee = {
        ...form,
        bangCapId: primaryBangCapId,
        hinhAnh: form.hinhAnh ? String(form.hinhAnh) : null,
        ngaySinh: fromDateInput(form.ngaySinh),
        ngayCap: fromDateInput(form.ngayCap),
      }

      const saved = editing ? await updateEmployee(editing.id, payload) : await createEmployee(payload)
      const employeeId = saved.id

      const existing = editing ? await listEmployeeDegrees(employeeId) : []
      const currentIds = new Set(degreeRows.filter((r) => r.id).map((r) => r.id as number))
      for (const row of existing) {
        if (!currentIds.has((row as any).id)) await deleteEmployeeDegree(employeeId, (row as any).id)
      }
      for (const row of degreeRows) {
        const degreePayload: UpsertEmployeeDegree = {
          bangCapId: Number(row.bangCapId),
          chuyenNganh: row.chuyenNganh ?? null,
          noiDaoTao: row.noiDaoTao ?? null,
          namTotNghiep: row.namTotNghiep ?? null,
          xepLoai: row.xepLoai ?? null,
          laBangCapChinh: Boolean(row.laBangCapChinh),
        }
        if (row.id) await updateEmployeeDegree(employeeId, row.id, degreePayload)
        else await createEmployeeDegree(employeeId, degreePayload)
      }

      if (editing) toast.success('Cap nhat thanh cong', 'Thong tin nhan vien da duoc cap nhat.')
      else toast.success('Them thanh cong', 'Nhan vien moi da duoc tao.')

      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Luu that bai')
      setError(msg)
      toast.error('Luu that bai', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!confirm('Xoa nhan vien nay?')) return
    setError(null)
    try {
      await deleteEmployee(id)
      toast.success('Da xoa', 'Nhan vien da duoc xoa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoa that bai')
      setError(msg)
      toast.error('Xoa that bai', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Nhân viên</div>
          <div className="muted" style={{ marginTop: 6 }}>Quản lý danh sách nhân viên.</div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>{loading ? 'Đang tải...' : 'Tải lại'}</button>
          <button className="btn btnPrimary" onClick={() => void startCreate()}>Thêm nhân viên</button>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', flex: '1 1 320px' }}>
            <input
              className="input"
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(0) }}
              placeholder="Tìm theo mã, tên, email, SĐT, CCCD..."
              style={{ maxWidth: 420 }}
            />
            <span className="pill">Tổng: {data.totalElements}</span>
          </div>
          <div className="row">
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>Trước</button>
            <div className="muted" style={{ fontSize: 13 }}>Trang {page + 1}/{Math.max(data.totalPages, 1)}</div>
            <button className="btn" disabled={!canNext || loading} onClick={() => setPage((p) => (canNext ? p + 1 : p))}>Sau</button>
          </div>
        </div>

        {error ? <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>{error}</div> : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr><th>ID</th><th>Mã NV</th><th>Tên</th><th>Email</th><th>SĐT</th><th>PB</th><th>CV</th><th style={{ width: 220 }}>Thao tác</th></tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr><td colSpan={8} className="muted">Không có dữ liệu</td></tr>
              ) : (
                data.content.map((e) => (
                  <tr key={e.id}>
                    <td>{e.id}</td>
                    <td>{e.maNv}</td>
                    <td style={{ fontWeight: 800 }}>
                      <span onClick={() => void viewHistory(e)} style={{ color: 'var(--primary)', textDecoration: 'underline', cursor: 'pointer' }}>
                        {e.tenNv}
                      </span>
                    </td>
                    <td>{e.email}</td>
                    <td>{e.sdt}</td>
                    <td>{phongBanNameById.get(e.phongBanId) ?? e.phongBanId}</td>
                    <td>{chucVuNameById.get(e.chucVuId) ?? e.chucVuId}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => void startEdit(e)}>Sua</button>
                        <button className="btn" onClick={() => void onDelete(e.id)}>Xoa</button>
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
            <div className="row spaceBetween" style={{ marginBottom: 16 }}>
              <button className="btn" onClick={() => setHistoryOpen(false)}>Dong</button>
              <div style={{ fontWeight: 900, fontSize: 20 }}>Qua trinh cong tac: {viewingEmployee.tenNv}</div>
            </div>
            <div style={{ maxHeight: '70vh', overflow: 'auto' }}>
              {historyLoading ? (
                <div className="muted" style={{ padding: 20 }}>Dang tai du lieu...</div>
              ) : (
                <table className="table">
                  <thead><tr><th>Thoi gian</th><th>Chuc vu</th><th>Phong ban</th><th>Dia diem</th><th>Mo ta</th></tr></thead>
                  <tbody>
                    {historyData.length === 0 ? (
                      <tr><td colSpan={5} className="muted">Chua co du lieu qua trinh cong tac</td></tr>
                    ) : (
                      historyData.map((h) => (
                        <tr key={h.id}>
                          <td>
                            <div>Tu: {new Date(h.tuNgay).toLocaleDateString('vi-VN')}</div>
                            {h.denNgay ? <div>Den: {new Date(h.denNgay).toLocaleDateString('vi-VN')}</div> : null}
                          </td>
                          <td>{chucVuNameById.get(h.chucVuId) || h.chucVuId}</td>
                          <td>{phongBanNameById.get(h.phongBanId) || h.phongBanId}</td>
                          <td>{h.diaDiem}</td>
                          <td>{h.moTa}</td>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cap nhat nhan vien' : 'Them nhan vien'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>Dong</button>
                <button className="btn btnPrimary" onClick={() => void onSave()} disabled={saving}>{saving ? 'Dang luu...' : 'Luu'}</button>
              </div>
            </div>

            {error ? <div className="muted" style={{ marginBottom: 12, color: 'rgba(251,113,133,0.95)' }}>{error}</div> : null}

            <div className="row" style={{ alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Ma NV</label><input className="input" value={form.maNv} disabled readOnly /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Ten NV</label><input className="input" value={form.tenNv} onChange={(e) => setForm((s) => ({ ...s, tenNv: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Email</label><input className="input" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>SDT</label><input className="input" value={form.sdt} onChange={(e) => setForm((s) => ({ ...s, sdt: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>CCCD</label><input className="input" value={form.cccd} onChange={(e) => setForm((s) => ({ ...s, cccd: e.target.value }))} /></div>
              </div>

              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Ngay sinh</label><input className="input" type="date" value={toDateInput(form.ngaySinh)} onChange={(e) => setForm((s) => ({ ...s, ngaySinh: e.target.value }))} /></div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Gioi tinh</label><select className="input" value={form.gioiTinh} onChange={(e) => setForm((s) => ({ ...s, gioiTinh: e.target.value }))}><option value="Nam">Nam</option><option value="Nu">Nu</option></select></div>
                </div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Noi sinh</label><input className="input" value={form.noiSinh} onChange={(e) => setForm((s) => ({ ...s, noiSinh: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Dia chi</label><input className="input" value={form.diaChi} onChange={(e) => setForm((s) => ({ ...s, diaChi: e.target.value }))} /></div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Phong ban</label>{lookups.phongban.length ? <Combobox items={lookups.phongban} valueId={form.phongBanId || null} onChange={(v) => setForm((s) => ({ ...s, phongBanId: v ?? 0 }))} placeholder="Go ten phong ban..." emptyText="Khong tim thay phong ban" /> : <input className="input" type="number" value={form.phongBanId} onChange={(e) => setForm((s) => ({ ...s, phongBanId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Chuc vu</label>{lookups.chucvu.length ? <Combobox items={lookups.chucvu} valueId={form.chucVuId || null} onChange={(v) => setForm((s) => ({ ...s, chucVuId: v ?? 0 }))} placeholder="Go ten chuc vu..." emptyText="Khong tim thay chuc vu" /> : <input className="input" type="number" value={form.chucVuId} onChange={(e) => setForm((s) => ({ ...s, chucVuId: Number(e.target.value) }))} />}</div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Ngay cap CCCD</label><input className="input" type="date" value={toDateInput(form.ngayCap)} onChange={(e) => setForm((s) => ({ ...s, ngayCap: e.target.value }))} /></div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Noi cap</label><input className="input" value={form.noiCap} onChange={(e) => setForm((s) => ({ ...s, noiCap: e.target.value }))} /></div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Dan toc</label>{lookups.dantoc.length ? <Combobox items={lookups.dantoc} valueId={form.danTocId || null} onChange={(v) => setForm((s) => ({ ...s, danTocId: v ?? 0 }))} placeholder="Go ten dan toc..." emptyText="Khong tim thay dan toc" /> : <input className="input" type="number" value={form.danTocId} onChange={(e) => setForm((s) => ({ ...s, danTocId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Trinh do</label>{lookups.trinhdo.length ? <Combobox items={lookups.trinhdo} valueId={form.trinhDoId || null} onChange={(v) => setForm((s) => ({ ...s, trinhDoId: v ?? 0 }))} placeholder="Go ten trinh do..." emptyText="Khong tim thay trinh do" /> : <input className="input" type="number" value={form.trinhDoId} onChange={(e) => setForm((s) => ({ ...s, trinhDoId: Number(e.target.value) }))} />}</div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Chuyen mon</label>{lookups.chuyenmon.length ? <Combobox items={lookups.chuyenmon} valueId={form.chuyenMonId || null} onChange={(v) => setForm((s) => ({ ...s, chuyenMonId: v ?? 0 }))} placeholder="Go ten chuyen mon..." emptyText="Khong tim thay chuyen mon" /> : <input className="input" type="number" value={form.chuyenMonId} onChange={(e) => setForm((s) => ({ ...s, chuyenMonId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Quoc tich</label>{lookups.quoctich.length ? <Combobox items={lookups.quoctich} valueId={form.quocTichId || null} onChange={(v) => setForm((s) => ({ ...s, quocTichId: v ?? 0 }))} placeholder="Go ten quoc tich..." emptyText="Khong tim thay quoc tich" /> : <input className="input" type="number" value={form.quocTichId} onChange={(e) => setForm((s) => ({ ...s, quocTichId: Number(e.target.value) }))} />}</div>
                </div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Ton giao</label>{lookups.tongiao.length ? <Combobox items={lookups.tongiao} valueId={form.tonGiaoId || null} onChange={(v) => setForm((s) => ({ ...s, tonGiaoId: v ?? 0 }))} placeholder="Go ten ton giao..." emptyText="Khong tim thay ton giao" /> : <input className="input" type="number" value={form.tonGiaoId} onChange={(e) => setForm((s) => ({ ...s, tonGiaoId: Number(e.target.value) }))} />}</div>
              </div>
            </div>

            {/* Only this section is new: multi-degree list below old fields */}
            <div className="stack8" style={{ marginTop: 14 }}>
              <label className="muted" style={{ fontSize: 13 }}>Bang cap (co the them nhieu)</label>
              <div className="muted" style={{ fontSize: 12 }}>Moi dong la mot bang cap. Chon "Chinh" cho bang cap dai dien.</div>
              {degreeRows.map((row, idx) => (
                <div key={`${row.id ?? 'new'}-${idx}`} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 240px' }}>
                    {lookups.bangcap.length ? (
                      <Combobox
                        items={lookups.bangcap}
                        valueId={row.bangCapId || null}
                        onChange={(v) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, bangCapId: v ?? 0 } : r)))}
                        placeholder="Go ten bang cap..."
                        emptyText="Khong tim thay bang cap"
                      />
                    ) : (
                      <input
                        className="input"
                        type="number"
                        value={row.bangCapId ?? ''}
                        onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, bangCapId: Number(e.target.value) } : r)))}
                      />
                    )}
                  </div>
                  <input className="input" style={{ width: 180 }} placeholder="Chuyen nganh" value={row.chuyenNganh ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, chuyenNganh: e.target.value } : r)))} />
                  <input className="input" style={{ width: 170 }} placeholder="Noi dao tao" value={row.noiDaoTao ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, noiDaoTao: e.target.value } : r)))} />
                  <input className="input" style={{ width: 110 }} placeholder="Nam TN" value={row.namTotNghiep ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, namTotNghiep: e.target.value ? Number(e.target.value) : null } : r)))} />
                  <input className="input" style={{ width: 120 }} placeholder="Xep loai" value={row.xepLoai ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, xepLoai: e.target.value } : r)))} />
                  <label className="row" style={{ gap: 6 }}>
                    <input type="checkbox" checked={Boolean(row.laBangCapChinh)} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => ({ ...r, laBangCapChinh: i === idx ? e.target.checked : false })))} />
                    Chinh
                  </label>
                  <button className="btn" type="button" onClick={() => setDegreeRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)))}>Xoa</button>
                </div>
              ))}
              <div>
                <button className="btn" type="button" onClick={() => setDegreeRows((prev) => [...prev, { bangCapId: lookups.bangcap[0]?.id ?? 1, laBangCapChinh: false }])}>
                  + Them bang cap
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
