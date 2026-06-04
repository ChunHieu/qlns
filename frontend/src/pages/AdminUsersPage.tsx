import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CreateIdentityUser, IdentityUser, UpdateIdentityUser } from '../lib/identityUsersApi'
import { createIdentityUser, deleteIdentityUser, listIdentityUsers, updateIdentityUser } from '../lib/identityUsersApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { getEmployee } from '../lib/employeesApi'

const emptyCreate: CreateIdentityUser = {
  nhanVienId: 0,
  tenDangNhap: '',
  password: '',
  quyen: 0,
  emailId: '',
  sdtId: '',
  diaChiId: '',
}

const roleOptions = [
  { value: 0, label: 'Nhân viên' },
  { value: 1, label: 'Quan tri vien' },
  { value: 2, label: 'Nhan su / Quan ly' },
]

function getRoleLabel(quyen: number | null | undefined): string {
  const matched = roleOptions.find((it) => it.value === quyen)
  return matched ? matched.label : `Khong ro (${quyen ?? ''})`
}

function buildUsername(nhanVienId: number) {
  return nhanVienId > 0 ? `nv${String(nhanVienId).padStart(4, '0')}` : ''
}

function norm(v: string | null | undefined) {
  const t = String(v ?? '').trim()
  return t ? t : null
}

export function AdminUsersPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: IdentityUser[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [employees, setEmployees] = useState<LookupItem[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<IdentityUser | null>(null)
  const [createForm, setCreateForm] = useState<CreateIdentityUser>(emptyCreate)
  const [updateForm, setUpdateForm] = useState<UpdateIdentityUser>({
    nhanVienId: 0,
    tenDangNhap: '',
    newPassword: '',
    quyen: 0,
    emailId: '',
    sdtId: '',
    diaChiId: '',
  })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listIdentityUsers({ keyword: keyword.trim() || undefined, page, size })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc danh sach')
      toast.error('Tai danh sach that bai', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, page, size, toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        setEmployees(await getLookup('nhanvien'))
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong tai duoc danh sach nhan vien')
        toast.error('Tai du lieu chon that bai', msg)
      }
    })()
  }, [toast])

  const employeeNameById = useMemo(() => {
    const m = new Map<number, string>()
    for (const it of employees) m.set(it.id, it.name)
    return m
  }, [employees])
  const selectedEmployeeId = editing ? updateForm.nhanVienId : createForm.nhanVienId
  const selectedEmployeeName = selectedEmployeeId ? employeeNameById.get(selectedEmployeeId) ?? '' : ''
  const selectedRole = editing ? updateForm.quyen : createForm.quyen

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])
  const canSubmit = useMemo(() => {
    const roleValid = roleOptions.some((it) => it.value === selectedRole)
    if (!selectedEmployeeId || !roleValid) return false
    const username = (editing ? updateForm.tenDangNhap : createForm.tenDangNhap).trim()
    if (!username) return false
    if (!editing) return createForm.password.trim().length >= 6
    return true
  }, [selectedEmployeeId, selectedRole, editing, updateForm.tenDangNhap, createForm.tenDangNhap, createForm.password])

  function startCreate() {
    setEditing(null)
    setCreateForm({ ...emptyCreate })
    setOpen(true)
  }

  function startEdit(u: IdentityUser) {
    setEditing(u)
    setUpdateForm({
      nhanVienId: u.nhanVienId,
      tenDangNhap: u.tenDangNhap,
      newPassword: '',
      quyen: u.quyen,
      emailId: u.emailId ?? '',
      sdtId: u.sdtId ?? '',
      diaChiId: u.diaChiId ?? '',
    })
    setOpen(true)
  }

  async function onSave() {
    const currentNhanVienId = editing ? updateForm.nhanVienId : createForm.nhanVienId
    const currentQuyen = editing ? updateForm.quyen : createForm.quyen
    if (!currentNhanVienId) {
      toast.error('Thieu thong tin', 'Vui long chon nhan vien truoc khi luu tai khoan.')
      return
    }
    if (!roleOptions.some((it) => it.value === currentQuyen)) {
      toast.error('Thieu thong tin', 'Vui long chon quyen hop le cho tai khoan.')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        const payload: UpdateIdentityUser = {
          ...updateForm,
          tenDangNhap: updateForm.tenDangNhap.trim(),
          newPassword: norm(updateForm.newPassword),
          emailId: norm(updateForm.emailId),
          sdtId: norm(updateForm.sdtId),
          diaChiId: norm(updateForm.diaChiId),
        }
        await updateIdentityUser(editing.id, payload)
        toast.success('Cap nhat thanh cong', 'Tai khoan da duoc cap nhat.')
      } else {
        const payload: CreateIdentityUser = {
          ...createForm,
          tenDangNhap: createForm.tenDangNhap.trim(),
          password: createForm.password.trim(),
          emailId: norm(createForm.emailId),
          sdtId: norm(createForm.sdtId),
          diaChiId: norm(createForm.diaChiId),
        }
        await createIdentityUser(payload)
        toast.success('Them thanh cong', 'Tai khoan moi da duoc tao.')
      }
      setOpen(false)
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Luu that bai')
      toast.error('Luu that bai', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!confirm('Xoa tai khoan nay?')) return
    try {
      await deleteIdentityUser(id)
      toast.success('Da xoa', 'Tai khoan da duoc xoa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xoa that bai')
      toast.error('Xoa that bai', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Tai khoan nguoi dung</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quan ly tai khoan dang nhap (identity-service).
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Dang tai...' : 'Tai lai'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Them tai khoan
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
              placeholder="Tim theo ten dang nhap / email / sdt / NhanVienID..."
              style={{ maxWidth: 520 }}
            />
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

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Ten dang nhap</th>
                <th>Nhân viên</th>
                <th>Quyen</th>
                <th>Email</th>
                <th>SDT</th>
                <th style={{ width: 220 }}>Thao tac</th>
              </tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    Khong co du lieu
                  </td>
                </tr>
              ) : (
                data.content.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td style={{ fontWeight: 900 }}>{u.tenDangNhap}</td>
                    <td>
                      {employeeNameById.get(u.nhanVienId) ? (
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
                              setKeyword(String(u.nhanVienId))
                              setPage(0)
                            }}
                          >
                            {employeeNameById.get(u.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {u.nhanVienId})</span>
                        </>
                      ) : (
                        <span>{u.nhanVienId}</span>
                      )}
                    </td>
                    <td>
                      <span style={{ fontWeight: 800 }}>{getRoleLabel(u.quyen)}</span>
                      <span className="muted"> ({u.quyen})</span>
                    </td>
                    <td>{u.emailId ?? ''}</td>
                    <td>{u.sdtId ?? ''}</td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => startEdit(u)}>
                          Sua
                        </button>
                        <button className="btn" onClick={() => onDelete(u.id)}>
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
              <div className="stack8" style={{ gap: 4 }}>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cap nhat tai khoan' : 'Them tai khoan'}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {selectedEmployeeId
                    ? selectedEmployeeName
                      ? `${editing ? 'Dang sua' : 'Dang tao'} tai khoan cho: ${selectedEmployeeName} (ID: ${selectedEmployeeId})`
                      : `${editing ? 'Dang sua' : 'Dang tao'} tai khoan cho nhan vien ID: ${selectedEmployeeId}`
                    : 'Chua chon nhan vien.'}
                </div>
              </div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Dong
                </button>
                <button className="btn btnPrimary" onClick={onSave} disabled={saving || !canSubmit}>
                  {saving ? 'Dang luu...' : 'Luu'}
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
                    valueId={selectedEmployeeId || null}
                    onChange={async (v) => {
                      const id = v ?? 0
                      const username = buildUsername(id)
                      if (editing) {
                        setUpdateForm((s) => ({ ...s, nhanVienId: id, tenDangNhap: username || s.tenDangNhap }))
                        if (id) {
                          try {
                            const emp = await getEmployee(id)
                            setUpdateForm((s) => ({
                              ...s,
                              emailId: emp.email || '',
                              sdtId: emp.sdt || '',
                              diaChiId: emp.diaChi || '',
                            }))
                          } catch {}
                        }
                      } else {
                        setCreateForm((s) => ({ ...s, nhanVienId: id, tenDangNhap: username }))
                        if (id) {
                          try {
                            const emp = await getEmployee(id)
                            setCreateForm((s) => ({
                              ...s,
                              emailId: emp.email || '',
                              sdtId: emp.sdt || '',
                              diaChiId: emp.diaChi || '',
                            }))
                          } catch {}
                        }
                      }
                    }}
                    placeholder="Go ten nhan vien roi chon..."
                    emptyText="Khong tim thay nhan vien"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Quyen truy cap
                  </label>
                  <select
                    className="input"
                    value={selectedRole}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      if (editing) setUpdateForm((s) => ({ ...s, quyen: v }))
                      else setCreateForm((s) => ({ ...s, quyen: v }))
                    }}
                  >
                    {roleOptions.map((it) => (
                      <option key={it.value} value={it.value}>
                        {it.label} ({it.value})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Ten dang nhap
                  </label>
                  <input
                    className="input"
                    value={editing ? updateForm.tenDangNhap : createForm.tenDangNhap}
                    onChange={(e) => {
                      const v = e.target.value
                      if (editing) setUpdateForm((s) => ({ ...s, tenDangNhap: v }))
                      else setCreateForm((s) => ({ ...s, tenDangNhap: v }))
                    }}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    {editing ? 'Mat khau moi (bo trong neu khong doi)' : 'Mat khau'}
                  </label>
                  <input
                    className="input"
                    type="password"
                    value={editing ? String(updateForm.newPassword ?? '') : createForm.password}
                    onChange={(e) => {
                      const v = e.target.value
                      if (editing) setUpdateForm((s) => ({ ...s, newPassword: v }))
                      else setCreateForm((s) => ({ ...s, password: v }))
                    }}
                  />
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Email
                  </label>
                  <input
                    className="input"
                    value={editing ? String(updateForm.emailId ?? '') : String(createForm.emailId ?? '')}
                    onChange={(e) => {
                      const v = e.target.value
                      if (editing) setUpdateForm((s) => ({ ...s, emailId: v }))
                      else setCreateForm((s) => ({ ...s, emailId: v }))
                    }}
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    SDT
                  </label>
                  <input
                    className="input"
                    value={editing ? String(updateForm.sdtId ?? '') : String(createForm.sdtId ?? '')}
                    onChange={(e) => {
                      const v = e.target.value
                      if (editing) setUpdateForm((s) => ({ ...s, sdtId: v }))
                      else setCreateForm((s) => ({ ...s, sdtId: v }))
                    }}
                  />
                </div>
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>
                  Dia chi
                </label>
                <input
                  className="input"
                  value={editing ? String(updateForm.diaChiId ?? '') : String(createForm.diaChiId ?? '')}
                  onChange={(e) => {
                    const v = e.target.value
                    if (editing) setUpdateForm((s) => ({ ...s, diaChiId: v }))
                    else setCreateForm((s) => ({ ...s, diaChiId: v }))
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

