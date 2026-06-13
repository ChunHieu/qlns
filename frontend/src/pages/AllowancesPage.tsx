import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Allowance, UpsertAllowance } from '../lib/allowancesApi'
import { createAllowance, deleteAllowance, listAllowances, updateAllowance } from '../lib/allowancesApi'
import { useToast } from '../components/toast'
import { exportToExcel } from '../lib/excelExport'
import { useConfirm } from '../components/confirm'

const emptyForm: UpsertAllowance = { tenPhuCap: '', soTienPhuCap: 0 }

function parseAmount(v: string) {
  if (v.trim() === '') return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function AllowancesPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: Allowance[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Allowance | null>(null)
  const [form, setForm] = useState<UpsertAllowance>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listAllowances({ keyword: keyword.trim() || undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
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

  function startEdit(a: Allowance) {
    setEditing(a)
    setForm({ tenPhuCap: a.tenPhuCap, soTienPhuCap: a.soTienPhuCap })
    setOpen(true)
  }

  async function onSave() {
    setSaving(true)
    try {
      if (editing) {
        await updateAllowance(editing.id, form)
        toast.success('Cập nhật thành công', 'Phụ cấp đã được cập nhật.')
      } else {
        await createAllowance(form)
        toast.success('Thêm thành công', 'Phụ cấp mới đã được tạo.')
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
      title: 'Xóa phụ cấp?',
      message: 'Phụ cấp này sẽ bị xóa. Nếu đang được dùng trong bảng lương, hệ thống có thể từ chối xóa.',
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteAllowance(id)
      toast.success('Đã xóa', 'Phụ cấp đã được xóa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xóa thất bại')
      toast.error('Xóa thất bại', msg)
    }
  }

  async function exportAllRows() {
    setLoading(true)
    try {
      const first = await listAllowances({ keyword: keyword.trim() || undefined, page: 0, size: 500 })
      const rows = [...first.content]
      for (let nextPage = 1; nextPage < first.totalPages; nextPage += 1) {
        const next = await listAllowances({ keyword: keyword.trim() || undefined, page: nextPage, size: 500 })
        rows.push(...next.content)
      }
      if (rows.length === 0) {
        toast.info('Thông báo', 'Không có dữ liệu để xuất.')
        return
      }
      exportToExcel(
        rows.map((row) => ({
          id: row.id,
          tenPhuCap: row.tenPhuCap,
          soTienPhuCap: row.soTienPhuCap,
        })),
        `Phu_Cap_${Date.now()}`,
        'PhuCap',
      )
      toast.success('Xuất Excel thành công', `Đã xuất ${rows.length} phụ cấp.`)
    } catch (e: any) {
      toast.error('Xuất Excel thất bại', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được toàn bộ dữ liệu'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Phụ cấp</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Danh mục phụ cấp theo tên và số tiền.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => void exportAllRows()} disabled={loading}>Xuất Excel</button>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm phụ cấp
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
              placeholder="Tìm theo tên phụ cấp..."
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

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên phụ cấp</th>
                <th>Số tiền</th>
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
                data.content.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td style={{ fontWeight: 800 }}>{a.tenPhuCap}</td>
                    <td>{a.soTienPhuCap.toLocaleString('vi-VN')}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(a)}>
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(a.id)}>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật phụ cấp' : 'Thêm phụ cấp'}</div>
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
                <div className="stack8" style={{ flex: '1 1 420px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tên phụ cấp
                  </label>
                  <input
                    className="input"
                    value={form.tenPhuCap}
                    onChange={(e) => setForm((s) => ({ ...s, tenPhuCap: e.target.value }))}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Số tiền phụ cấp
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={form.soTienPhuCap}
                    onChange={(e) => setForm((s) => ({ ...s, soTienPhuCap: parseAmount(e.target.value) }))}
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

