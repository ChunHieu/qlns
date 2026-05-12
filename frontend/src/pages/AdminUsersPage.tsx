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
  { value: 1, label: 'Quản trị viên' },
  { value: 2, label: 'Nhân sự / Quản lý' },
]

function getRoleLabel(quyen: number | null | undefined): string {
  const matched = roleOptions.find((it) => it.value === quyen)
  return matched ? matched.label : `Không rõ (${quyen ?? ''})`
}

export function AdminUsersPage() {
  const toast = useToast()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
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
    setError(null)
    try {
      const res = await listIdentityUsers({ keyword: keyword.trim() || undefined, page, size })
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
    ;(async () => {
      try {
        setEmployees(await getLookup('nhanvien'))
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách nhân viên')
        toast.error('Tải dữ liệu chọn thất bại', msg)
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
      const msg = 'Vui lòng chọn nhân viên trước khi lưu tài khoản.'
      setError(msg)
      toast.error('Thiếu thông tin', msg)
      return
    }
    if (!roleOptions.some((it) => it.value === currentQuyen)) {
      const msg = 'Vui lòng chọn quyền hợp lệ cho tài khoản.'
      setError(msg)
      toast.error('Thiếu thông tin', msg)
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const payload: UpdateIdentityUser = {
          ...updateForm,
          newPassword: updateForm.newPassword ? String(updateForm.newPassword) : null,
          emailId: updateForm.emailId ? String(updateForm.emailId) : null,
          sdtId: updateForm.sdtId ? String(updateForm.sdtId) : null,
          diaChiId: updateForm.diaChiId ? String(updateForm.diaChiId) : null,
        }
        await updateIdentityUser(editing.id, payload)
        toast.success('Cập nhật thành công', 'Tài khoản đã được cập nhật.')
      } else {
        const payload: CreateIdentityUser = {
          ...createForm,
          emailId: createForm.emailId ? String(createForm.emailId) : null,
          sdtId: createForm.sdtId ? String(createForm.sdtId) : null,
          diaChiId: createForm.diaChiId ? String(createForm.diaChiId) : null,
        }
        await createIdentityUser(payload)
        toast.success('Thêm thành công', 'Tài khoản mới đã được tạo.')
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
    if (!confirm('Xoá tài khoản này?')) return
    setError(null)
    try {
      await deleteIdentityUser(id)
      toast.success('Đã xoá', 'Tài khoản đã được xoá.')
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
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Tài khoản người dùng</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Quản lý tài khoản đăng nhập (identity-service).
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm tài khoản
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
              placeholder="Tìm theo tên đăng nhập / email / sđt / NhanVienID..."
              style={{ maxWidth: 520 }}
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
                <th>Tên đăng nhập</th>
                <th>Nhân viên</th>
                <th>Quyền</th>
                <th>Email</th>
                <th>SĐT</th>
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
                            title={`Tìm tài khoản của ${employeeNameById.get(u.nhanVienId)}`}
                          >
                            {employeeNameById.get(u.nhanVienId)}
                          </span>
                          <span className="muted"> (ID: {u.nhanVienId})</span>
                        </>
                      ) : (
                        <span
                          style={{ cursor: 'pointer', color: 'var(--primary)' }}
                          onClick={() => {
                            setKeyword(String(u.nhanVienId))
                            setPage(0)
                          }}
                        >
                          {u.nhanVienId}
                        </span>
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
                          Sửa
                        </button>
                        <button className="btn" onClick={() => onDelete(u.id)}>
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
              <div className="stack8" style={{ gap: 4 }}>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật tài khoản' : 'Thêm tài khoản'}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {selectedEmployeeId
                    ? selectedEmployeeName
                      ? `Đang ${editing ? 'sửa' : 'tạo'} tài khoản cho nhân viên: ${selectedEmployeeName} (ID: ${selectedEmployeeId})`
                      : `Đang ${editing ? 'sửa' : 'tạo'} tài khoản cho nhân viên ID: ${selectedEmployeeId}`
                    : 'Chưa chọn nhân viên.'}
                </div>
              </div>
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
                <div className="stack8" style={{ flex: '1 1 420px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Nhân viên
                  </label>
                  <Combobox
                    items={employees}
                    valueId={(editing ? updateForm.nhanVienId : createForm.nhanVienId) || null}
                    onChange={async (v) => {
                      const id = v ?? 0
                      if (editing) {
                        setUpdateForm((s) => ({ ...s, nhanVienId: id }))
                        if (id) {
                          try {
                            const emp = await getEmployee(id)
                            setUpdateForm((s) => ({
                              ...s,
                              emailId: emp.email || s.emailId,
                              sdtId: emp.sdt || s.sdtId,
                              diaChiId: emp.diaChi || s.diaChiId,
                            }))
                          } catch (e) {
                            console.error('Auto-fill failed', e)
                          }
                        }
                      } else {
                        setCreateForm((s) => ({ ...s, nhanVienId: id }))
                        if (id) {
                          try {
                            const emp = await getEmployee(id)
                            setCreateForm((s) => ({
                              ...s,
                              emailId: emp.email || '',
                              sdtId: emp.sdt || '',
                              diaChiId: emp.diaChi || '',
                            }))
                          } catch (e) {
                            console.error('Auto-fill failed', e)
                          }
                        }
                      }
                    }}
                    placeholder="Bấm vào đây, gõ tên nhân viên rồi chọn từ danh sách..."
                    emptyText="Không tìm thấy nhân viên"
                  />
                  <div className="muted" style={{ fontSize: 12 }}>
                    {selectedEmployeeId
                      ? selectedEmployeeName
                        ? `Đã chọn: ${selectedEmployeeName} (ID: ${selectedEmployeeId})`
                        : `Đã chọn nhân viên ID: ${selectedEmployeeId}`
                      : 'Chưa chọn nhân viên. Hãy gõ tên rồi bấm vào nhân viên trong danh sách gợi ý.'}
                  </div>
                </div>
                <div className="stack8" style={{ flex: '1 1 180px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Quyền truy cập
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
                  <div className="muted" style={{ fontSize: 12 }}>
                    Quyền đang chọn: {getRoleLabel(selectedRole)}
                  </div>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>
                    Tên đăng nhập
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
                    {editing ? 'Mật khẩu mới (bỏ trống nếu không đổi)' : 'Mật khẩu'}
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
                    SĐT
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
                  Địa chỉ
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

