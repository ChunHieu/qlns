import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Payroll, PayrollItemType, UpsertPayroll } from '../lib/payrollApi'
import { createPayroll, deletePayroll, getEffectivePosition, listPayroll, updatePayroll } from '../lib/payrollApi'
import { useToast } from '../components/toast'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { Combobox } from '../components/Combobox'
import { exportToExcel } from '../lib/excelExport'

const emptyForm: UpsertPayroll = {
  nhanVienId: 0,
  chucVuId: 0,
  thoiGianLamViecId: 0,
  ngayThanhToan: '',
  phuongThucThanhToan: 'MOMO',
  items: [],
}

type DraftSelections = Record<PayrollItemType, number | null>

const itemTypeLabels: Record<PayrollItemType, string> = {
  PHU_CAP: 'Phu cap',
  KHEN_THUONG: 'Khen thuong',
  KHOAN_TRU: 'Khoan tru',
}

function nowLocalDateTimeInputValue() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toIsoLocalDateTime(v: string) {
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
    phucap: LookupItem[]
    khenthuong: LookupItem[]
    khoantru: LookupItem[]
  }>({
    nhanvien: [],
    chucvu: [],
    thoigianlamviec: [],
    phucap: [],
    khenthuong: [],
    khoantru: [],
  })

  const employeeNameById = useMemo(() => new Map(lookups.nhanvien.map((x) => [x.id, x.name])), [lookups.nhanvien])

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Payroll | null>(null)
  const [form, setForm] = useState<UpsertPayroll>(emptyForm)
  const [draftSelections, setDraftSelections] = useState<DraftSelections>({
    PHU_CAP: null,
    KHEN_THUONG: null,
    KHOAN_TRU: null,
  })
  const [saving, setSaving] = useState(false)
  const [effectivePositionName, setEffectivePositionName] = useState('')
  const workTimeOptions = useMemo(() => {
    if (!form.nhanVienId) return []
    const prefix = `NV ${form.nhanVienId} -`
    return lookups.thoigianlamviec.filter((x) => x.name.startsWith(prefix))
  }, [form.nhanVienId, lookups.thoigianlamviec])

  const itemLookupMap = useMemo(
    () => ({
      PHU_CAP: new Map(lookups.phucap.map((item) => [item.id, item])),
      KHEN_THUONG: new Map(lookups.khenthuong.map((item) => [item.id, item])),
      KHOAN_TRU: new Map(lookups.khoantru.map((item) => [item.id, item])),
    }),
    [lookups.phucap, lookups.khenthuong, lookups.khoantru],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const emp = employeeId.trim() ? Number(employeeId.trim()) : undefined
      const res = await listPayroll({
        keyword: keyword.trim() || undefined,
        employeeId: Number.isFinite(emp as any) ? emp : undefined,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc danh sach')
      setError(msg)
      toast.error('Tai danh sach that bai', msg)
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
        const [nhanvien, chucvu, thoigianlamviec, phucap, khenthuong, khoantru] = await Promise.all([
          getLookup('nhanvien'),
          getLookup('chucvu'),
          getLookup('thoigianlamviec'),
          getLookup('phucap'),
          getLookup('khenthuong'),
          getLookup('khoantru'),
        ])
        setLookups({ nhanvien, chucvu, thoigianlamviec, phucap, khenthuong, khoantru })
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc du lieu chon')
        toast.error('Tai du lieu chon that bai', msg)
      }
    })()
  }, [toast])

  useEffect(() => {
    if (!open || !form.nhanVienId || !form.thoiGianLamViecId) {
      setEffectivePositionName('')
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await getEffectivePosition({
          nhanVienId: form.nhanVienId,
          thoiGianLamViecId: form.thoiGianLamViecId,
        })
        if (!cancelled) {
          setEffectivePositionName(res.tenChucVu || `ID: ${res.chucVuId}`)
          setForm((s) => ({ ...s, chucVuId: res.chucVuId ?? 0 }))
        }
      } catch {
        if (!cancelled) setEffectivePositionName('')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, form.nhanVienId, form.thoiGianLamViecId])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])

  function startCreate() {
    setEditing(null)
    setEffectivePositionName('')
    setDraftSelections({ PHU_CAP: null, KHEN_THUONG: null, KHOAN_TRU: null })
    setForm({ ...emptyForm, ngayThanhToan: toIsoLocalDateTime(nowLocalDateTimeInputValue()) })
    setOpen(true)
  }

  function startEdit(p: Payroll) {
    setEditing(p)
    setEffectivePositionName('')
    setDraftSelections({ PHU_CAP: null, KHEN_THUONG: null, KHOAN_TRU: null })
    setForm({
      nhanVienId: p.nhanVienId,
      chucVuId: p.chucVuId,
      thoiGianLamViecId: p.thoiGianLamViecId,
      ngayThanhToan: p.ngayThanhToan,
      phuongThucThanhToan: p.phuongThucThanhToan,
      items: p.items.map((item) => ({ loai: item.loai, refId: item.refId })),
    })
    setOpen(true)
  }

  function handleExport() {
    if (data.content.length === 0) {
      toast.info('Thong bao', 'Khong co du lieu de xuat.')
      return
    }
    const exportData = data.content.map((p) => ({
      ID: p.id,
      'Nhan vien': employeeNameById.get(p.nhanVienId) || `ID: ${p.nhanVienId}`,
      'Tong thu nhap': p.tongThuNhap,
      'Ngay thanh toan': p.ngayThanhToan,
      'Phuong thuc': p.phuongThucThanhToan,
      'Phu cap': p.tenPhuCapId || '',
      'Khen thuong': p.lyDoKhenThuongId || '',
      'Khoan tru': p.tenKhoanTruId || '',
    }))
    exportToExcel(exportData, `Bang_Luong_HRM_${new Date().getTime()}`, 'BangLuong')
    toast.success('Thanh cong', 'File Excel da duoc tai xuong.')
  }

  function addItem(type: PayrollItemType) {
    const refId = draftSelections[type]
    if (!refId) return
    const exists = form.items.some((item) => item.loai === type && item.refId === refId)
    if (exists) {
      toast.info('Thong bao', `${itemTypeLabels[type]} da duoc chon.`)
      return
    }
    setForm((s) => ({
      ...s,
      items: [...s.items, { loai: type, refId }],
    }))
    setDraftSelections((s) => ({ ...s, [type]: null }))
  }

  function removeItem(type: PayrollItemType, refId: number) {
    setForm((s) => ({
      ...s,
      items: s.items.filter((item) => !(item.loai === type && item.refId === refId)),
    }))
  }

  async function onSave() {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await updatePayroll(editing.id, form)
        toast.success('Cap nhat thanh cong', 'Bang luong da duoc cap nhat.')
      } else {
        await createPayroll(form)
        toast.success('Them thanh cong', 'Bang luong moi da duoc tao.')
      }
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
    if (!confirm('Xoa dong luong nay?')) return
    setError(null)
    try {
      await deletePayroll(id)
      toast.success('Da xoa', 'Dong luong da duoc xoa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoa that bai')
      setError(msg)
      toast.error('Xoa that bai', msg)
    }
  }

  const previewItems = useMemo(() => {
    return form.items
      .map((item) => {
        const lookup = itemLookupMap[item.loai].get(item.refId)
        return {
          loai: item.loai,
          refId: item.refId,
          name: lookup?.name ?? `ID: ${item.refId}`,
        }
      })
      .sort((a, b) => a.loai.localeCompare(b.loai) || a.name.localeCompare(b.name))
  }, [form.items, itemLookupMap])

  const groupedPreview = useMemo(() => {
    const byType = {
      PHU_CAP: previewItems.filter((item) => item.loai === 'PHU_CAP'),
      KHEN_THUONG: previewItems.filter((item) => item.loai === 'KHEN_THUONG'),
      KHOAN_TRU: previewItems.filter((item) => item.loai === 'KHOAN_TRU'),
    }
    return byType
  }, [previewItems])

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Luong</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quan ly bang luong theo tung ky cong va danh sach khoan muc.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={handleExport} title="Xuat du lieu hien tai ra Excel">
            Xuat Excel
          </button>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Dang tai...' : 'Tai lai'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Them bang luong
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
              placeholder="Tim theo phuong thuc / phu cap / khen thuong / khoan tru..."
              style={{ maxWidth: 520 }}
            />
            <div style={{ width: 260 }}>
              <Combobox
                items={lookups.nhanvien}
                valueId={employeeId ? Number(employeeId) : null}
                onChange={(v) => {
                  setEmployeeId(v ? String(v) : '')
                  setPage(0)
                }}
                placeholder="Loc theo nhan vien..."
                emptyText="Khong tim thay nhan vien"
              />
            </div>
            <span className="pill">Tong: {data.totalElements}</span>
          </div>
          <div className="row">
            <button className="btn" disabled={!canPrev || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Truoc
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
                <th>Phu cap</th>
                <th>Khen thuong</th>
                <th>Khoan tru</th>
                <th>Tong thu nhap</th>
                <th>Ngay thanh toan</th>
                <th>Phuong thuc</th>
                <th style={{ width: 220 }}>Thao tac</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted">
                    Khong co du lieu
                  </td>
                </tr>
              ) : (
                data.content.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>
                      {employeeNameById.get(p.nhanVienId) ? (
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
                              setEmployeeId(String(p.nhanVienId))
                              setPage(0)
                            }}
                            title={`Xem tat ca luong cua ${employeeNameById.get(p.nhanVienId)}`}
                          >
                            {employeeNameById.get(p.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {p.nhanVienId})</span>
                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)' }}
                          onClick={() => {
                            setEmployeeId(String(p.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {p.nhanVienId}
                        </span>
                      )}
                    </td>
                    <td>{p.tenPhuCapId || '—'}</td>
                    <td>{p.lyDoKhenThuongId || '—'}</td>
                    <td>{p.tenKhoanTruId || '—'}</td>
                    <td style={{ fontWeight: 900 }}>{Number(p.tongThuNhap).toLocaleString('vi-VN')}</td>
                    <td>{String(p.ngayThanhToan)}</td>
                    <td>{p.phuongThucThanhToan}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(p)}>
                          Sua
                        </button>
                        <button className="btn" onClick={() => onDelete(p.id)}>
                          Xoa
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cap nhat bang luong' : 'Them bang luong'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Dong
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving}>
                  {saving ? 'Dang luu...' : 'Luu'}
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
                  <Combobox
                    items={lookups.nhanvien}
                    valueId={form.nhanVienId || null}
                    onChange={(v) =>
                      setForm((s) => ({
                        ...s,
                        nhanVienId: v ?? 0,
                        thoiGianLamViecId: 0,
                        chucVuId: 0,
                      }))
                    }
                    placeholder="Go ten nhan vien..."
                    emptyText="Khong tim thay nhan vien"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 160px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    ChucVuID
                  </label>
                  <input
                    className="input"
                    value={effectivePositionName || (form.chucVuId ? `ID: ${form.chucVuId}` : 'Tu dong theo thoi gian lam viec')}
                    readOnly
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    ThoiGianLamViecID
                  </label>
                  <Combobox
                    items={workTimeOptions}
                    valueId={form.thoiGianLamViecId || null}
                    onChange={(v) => setForm((s) => ({ ...s, thoiGianLamViecId: v ?? 0 }))}
                    placeholder="Go de tim so ngay cong..."
                    emptyText={form.nhanVienId ? 'Khong tim thay du lieu' : 'Chon nhan vien truoc'}
                  />
                </div>
              </div>

              {(['PHU_CAP', 'KHEN_THUONG', 'KHOAN_TRU'] as PayrollItemType[]).map((type) => (
                <div key={type} className="stack8">
                  <label className="muted" style={{ fontSize: 13 }}>
                    {itemTypeLabels[type]}
                  </label>
                  <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 360px' }}>
                      <Combobox
                        items={type === 'PHU_CAP' ? lookups.phucap : type === 'KHEN_THUONG' ? lookups.khenthuong : lookups.khoantru}
                        valueId={draftSelections[type]}
                        onChange={(v) => setDraftSelections((s) => ({ ...s, [type]: v }))}
                        placeholder={`Chon ${itemTypeLabels[type].toLowerCase()}...`}
                        emptyText="Khong tim thay du lieu"
                      />
                    </div>
                    <button className="btn" type="button" onClick={() => addItem(type)}>
                      Them muc
                    </button>
                  </div>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    {groupedPreview[type].length === 0 ? (
                      <span className="muted">Chua co muc nao</span>
                    ) : (
                      groupedPreview[type].map((item) => (
                        <div key={`${type}-${item.refId}`} className="pill" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span>{item.name}</span>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 8px', minHeight: 0 }}
                            onClick={() => removeItem(type, item.refId)}
                          >
                            X
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 260px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ngay thanh toan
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
                    Phuong thuc
                  </label>
                  <input
                    className="input"
                    value={form.phuongThucThanhToan}
                    onChange={(e) => setForm((s) => ({ ...s, phuongThucThanhToan: e.target.value }))}
                  />
                </div>
              </div>

              <div className="card" style={{ padding: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Tom tat khoan muc</div>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <span className="pill">Phu cap: {groupedPreview.PHU_CAP.length}</span>
                  <span className="pill">Khen thuong: {groupedPreview.KHEN_THUONG.length}</span>
                  <span className="pill">Khoan tru: {groupedPreview.KHOAN_TRU.length}</span>
                  <span className="pill">Tong muc: {form.items.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
