import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { Contract, ContractSuggestion, UpsertContract } from '../lib/contractsApi'
import { createContract, deleteContract, getContractSuggestion, listContracts, resendContractToEmployee, updateContract } from '../lib/contractsApi'
import { getMyAccount } from '../lib/authApi'
import { getEmployee } from '../lib/employeesApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { getContractStatusLabel } from '../lib/statusLabels'
import { getNhanVienId } from '../lib/token'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { useConfirm } from '../components/confirm'
import { SignaturePad } from '../components/SignaturePad'

function toDateInput(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

function fromDateInput(value: string): string {
  if (!value) return ''
  return `${value}T00:00:00`
}

function toDisplayDate(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

function isImageSource(value?: string | null): boolean {
  if (!value) return false
  const normalized = value.trim().toLowerCase()
  return normalized.startsWith('data:image/') || normalized.startsWith('http://') || normalized.startsWith('https://')
}

function renderSignaturePreview(label: string, value?: string | null) {
  if (!value) {
    return <strong>-</strong>
  }
  if (!isImageSource(value)) {
    return <strong style={{ wordBreak: 'break-word' }}>{value}</strong>
  }
  return (
    <div className="stack8">
      <img
        src={value}
        alt={label}
        style={{
          width: '100%',
          maxWidth: 240,
          minHeight: 90,
          objectFit: 'contain',
          border: '1px solid #dbe2ea',
          borderRadius: 10,
          background: '#fff',
          padding: 8,
        }}
      />
      <a href={value} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>
        Mở ảnh chữ ký
      </a>
    </div>
  )
}

const emptyForm: UpsertContract = {
  nhanVienId: 0,
  ngayVaoLam: '',
  ngayKetThuc: '',
  moTa: '',
  ngayKy: '',
  phongBanId: 0,
  chucVuId: 0,
  diaDiemLamViec: '',
  trangThai: 'DRAFT',
  ngayGui: null,
  signedFileUrl: '',
  nguoiKyAdmin: '',
  ngayKyAdmin: null,
  chuKyAdminUrl: '',
  nguoiKyNhanVien: '',
  ngayKyNhanVien: null,
  chuKyNhanVienUrl: '',
}

function toLocalDateValue(date: Date): string {
  const tz = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - tz).toISOString().slice(0, 10)
}

function getFirstDayOfNextMonth(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date()
    fallback.setMonth(fallback.getMonth() + 1, 1)
    return toLocalDateValue(fallback)
  }
  const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1)
  return toLocalDateValue(nextMonth)
}

function buildEndDateFromTerm(startValue: string, months: number): string {
  const start = new Date(startValue)
  if (Number.isNaN(start.getTime()) || months <= 0) return ''
  const endExclusive = new Date(start.getFullYear(), start.getMonth() + months, start.getDate())
  endExclusive.setDate(endExclusive.getDate() - 1)
  return `${toLocalDateValue(endExclusive)}T00:00:00`
}

function inferTermPreset(startValue?: string | null, endValue?: string | null): '6' | '12' | '24' | 'custom' {
  if (!startValue || !endValue) return '12'
  const normalizedStart = fromDateInput(toDateInput(startValue))
  const normalizedEnd = fromDateInput(toDateInput(endValue))
  if (buildEndDateFromTerm(normalizedStart, 6) === normalizedEnd) return '6'
  if (buildEndDateFromTerm(normalizedStart, 12) === normalizedEnd) return '12'
  if (buildEndDateFromTerm(normalizedStart, 24) === normalizedEnd) return '24'
  return 'custom'
}

function termPresetFromMonths(months?: number | null): '6' | '12' | '24' | 'custom' {
  if (months === 6) return '6'
  if (months === 12) return '12'
  if (months === 24) return '24'
  return 'custom'
}

function buildDefaultContractForm(): UpsertContract {
  const now = new Date()
  const end = new Date(now)
  end.setFullYear(end.getFullYear() + 1)
  return {
    nhanVienId: 0,
    ngayVaoLam: `${toLocalDateValue(now)}T00:00:00`,
    ngayKetThuc: `${toLocalDateValue(end)}T00:00:00`,
    moTa: '',
    ngayKy: `${toLocalDateValue(now)}T00:00:00`,
    phongBanId: 0,
    chucVuId: 0,
    diaDiemLamViec: '',
    trangThai: 'DRAFT',
    ngayGui: null,
    signedFileUrl: '',
    nguoiKyAdmin: '',
    ngayKyAdmin: `${toLocalDateValue(now)}T00:00:00`,
    chuKyAdminUrl: '',
    nguoiKyNhanVien: '',
    ngayKyNhanVien: `${toLocalDateValue(now)}T00:00:00`,
    chuKyNhanVienUrl: '',
  }
}

export function ContractsPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const paramEmployeeId = searchParams.get('employeeId')
  const paramStatus = searchParams.get('status') ?? ''
  const focus = searchParams.get('focus')
  const autoCreate = searchParams.get('create') === '1'

  const [keyword, setKeyword] = useState('')
  const [employeeId, setEmployeeId] = useState<string>(paramEmployeeId ?? '')
  const [statusFilter, setStatusFilter] = useState(paramStatus)
  const [page, setPage] = useState(0)
  const [size] = useState(10)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<{ content: Contract[]; totalPages: number; totalElements: number }>({
    content: [],
    totalPages: 0,
    totalElements: 0,
  })

  const [employees, setEmployees] = useState<LookupItem[]>([])
  const [departments, setDepartments] = useState<LookupItem[]>([])
  const [positions, setPositions] = useState<LookupItem[]>([])
  const [currentRepresentativeName, setCurrentRepresentativeName] = useState('')
  const employeeNameById = useMemo(() => new Map(employees.map((x) => [x.id, x.name])), [employees])
  const departmentNameById = useMemo(() => new Map(departments.map((x) => [x.id, x.name])), [departments])
  const positionNameById = useMemo(() => new Map(positions.map((x) => [x.id, x.name])), [positions])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Contract | null>(null)
  const [detailContract, setDetailContract] = useState<Contract | null>(null)
  const [form, setForm] = useState<UpsertContract>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [contractSuggestion, setContractSuggestion] = useState<ContractSuggestion | null>(null)
  const [termPreset, setTermPreset] = useState<'6' | '12' | '24' | 'custom'>('12')
  const focusMessage = useMemo(() => {
    if (focus === 'waiting-sign') return 'Đang tập trung vào các hợp đồng đã gửi nhân viên ký nhưng chưa hoàn tất.'
    if (focus === 'expiring-soon') return 'Đang rà các hợp đồng sắp hết hạn để chuẩn bị gia hạn.'
    return ''
  }, [focus])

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
    setEmployeeId(paramEmployeeId ?? '')
  }, [paramEmployeeId])

  useEffect(() => {
    setStatusFilter(paramStatus)
  }, [paramStatus])

  useEffect(() => {
    ;(async () => {
      try {
        const [employeeRows, departmentRows, positionRows, myAccount] = await Promise.all([
          getLookup('nhanvien'),
          getLookup('phongban'),
          getLookup('chucvu'),
          getMyAccount().catch(() => null),
        ])
        setEmployees(employeeRows)
        setDepartments(departmentRows)
        setPositions(positionRows)
        const currentNhanVienId = getNhanVienId()
        if (currentNhanVienId) {
          const currentEmployee = await getEmployee(currentNhanVienId).catch(() => null)
          setCurrentRepresentativeName(
            currentEmployee?.tenNv?.trim()
              ? currentEmployee.tenNv.trim()
              : myAccount?.tenDangNhap
                ? String(myAccount.tenDangNhap)
                : '',
          )
        } else {
          setCurrentRepresentativeName(myAccount?.tenDangNhap ? String(myAccount.tenDangNhap) : '')
        }
      } catch (e: any) {
        const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu chọn')
        toast.error('Tải dữ liệu chọn thất bại', msg)
      }
    })()
  }, [toast])

  const prefillEmployeeContext = useCallback(async (selectedEmployeeId: number) => {
    if (!selectedEmployeeId) return
    try {
      const suggestion = await getContractSuggestion(selectedEmployeeId)
      const nextPreset = termPresetFromMonths(suggestion.suggestedTermMonths)
      setContractSuggestion(suggestion)
      setTermPreset(nextPreset)
      setForm((current) => {
        const shouldApplySuggestion = !editing
        return {
          ...current,
          nhanVienId: selectedEmployeeId,
          phongBanId: shouldApplySuggestion ? (suggestion.suggestedPhongBanId ?? current.phongBanId) : current.phongBanId,
          chucVuId: shouldApplySuggestion ? (suggestion.suggestedChucVuId ?? current.chucVuId) : current.chucVuId,
          ngayKy: shouldApplySuggestion ? suggestion.suggestedNgayKy : current.ngayKy,
          ngayVaoLam: shouldApplySuggestion ? suggestion.suggestedNgayVaoLam : current.ngayVaoLam,
          ngayKetThuc: shouldApplySuggestion ? suggestion.suggestedNgayKetThuc : current.ngayKetThuc,
          diaDiemLamViec: shouldApplySuggestion ? (suggestion.suggestedDiaDiemLamViec ?? current.diaDiemLamViec) : current.diaDiemLamViec,
          moTa: shouldApplySuggestion ? (suggestion.suggestedMoTa ?? current.moTa) : current.moTa,
        }
      })
    } catch {
      setContractSuggestion(null)
    }
  }, [editing])

  useEffect(() => {
    if (!autoCreate) return
    const id = paramEmployeeId ? Number(paramEmployeeId) : 0
    if (!id || !Number.isFinite(id)) return
    setEditing(null)
    setForm({ ...buildDefaultContractForm(), nhanVienId: id })
    setOpen(true)
    void prefillEmployeeContext(id)
    const next = new URLSearchParams(searchParams)
    next.delete('create')
    setSearchParams(next, { replace: true })
  }, [autoCreate, paramEmployeeId, prefillEmployeeContext, searchParams, setSearchParams])

  useEffect(() => {
    if (termPreset === 'custom') return
    if (!form.ngayVaoLam) return
    const computedEnd = buildEndDateFromTerm(form.ngayVaoLam, Number(termPreset))
    if (!computedEnd || computedEnd === form.ngayKetThuc) return
    setForm((current) => ({
      ...current,
      ngayKetThuc: computedEnd,
    }))
  }, [form.ngayVaoLam, form.ngayKetThuc, termPreset])

  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])
  const selectedEmployeeName = form.nhanVienId ? employeeNameById.get(form.nhanVienId) ?? `ID: ${form.nhanVienId}` : ''
  const selectedDepartmentName = form.phongBanId ? departmentNameById.get(form.phongBanId) ?? `ID: ${form.phongBanId}` : ''
  const selectedPositionName = form.chucVuId ? positionNameById.get(form.chucVuId) ?? `ID: ${form.chucVuId}` : ''
  const employeeNeedsToSign = form.trangThai === 'SENT_TO_EMPLOYEE' || form.trangThai === 'COMPLETED'
  const isCompletedContract = editing?.trangThai === 'COMPLETED' || form.trangThai === 'COMPLETED'
  const displayWorkflowStatus = isCompletedContract ? 'COMPLETED' : form.trangThai || 'DRAFT'

  function computeAdminStatus(mode: 'draft' | 'send') {
    if (isCompletedContract) return 'COMPLETED'
    return mode === 'send' ? 'SENT_TO_EMPLOYEE' : 'DRAFT'
  }

  useEffect(() => {
    if (!open || !currentRepresentativeName) return
    setForm((current) => ({
      ...current,
      nguoiKyAdmin: currentRepresentativeName,
    }))
  }, [currentRepresentativeName, open])

  useEffect(() => {
    if (!open || !selectedEmployeeName) return
    setForm((current) => ({
      ...current,
      nguoiKyNhanVien: selectedEmployeeName,
    }))
  }, [open, selectedEmployeeName])

  function startCreate() {
    setEditing(null)
    setContractSuggestion(null)
    setTermPreset('12')
    const selectedEmployeeId = employeeId ? Number(employeeId) : 0
    const defaultForm = buildDefaultContractForm()
    setForm({
      ...defaultForm,
      nhanVienId: selectedEmployeeId || 0,
      nguoiKyAdmin: currentRepresentativeName || defaultForm.nguoiKyAdmin,
      nguoiKyNhanVien: selectedEmployeeId ? employeeNameById.get(selectedEmployeeId) ?? '' : '',
    })
    setOpen(true)
    if (selectedEmployeeId) {
      void prefillEmployeeContext(selectedEmployeeId)
    }
  }

  function startEdit(c: Contract) {
    if (c.trangThai === 'COMPLETED') {
      setDetailContract(c)
      toast.error('Không thể sửa trực tiếp', 'Hợp đồng đã hoàn thành. Nếu cần thao tác lại, hãy dùng nút Gửi ký lại.')
      return
    }
    setEditing(c)
    setContractSuggestion(null)
    setTermPreset(inferTermPreset(c.ngayVaoLam, c.ngayKetThuc))
    setForm({
      nhanVienId: c.nhanVienId,
      ngayVaoLam: c.ngayVaoLam,
      ngayKetThuc: c.ngayKetThuc,
      moTa: c.moTa ?? '',
      ngayKy: c.ngayKy,
      phongBanId: c.phongBanId,
      chucVuId: c.chucVuId,
      diaDiemLamViec: c.diaDiemLamViec ?? '',
      trangThai: c.trangThai,
      ngayGui: c.ngayGui,
      signedFileUrl: c.signedFileUrl ?? '',
      nguoiKyAdmin: c.nguoiKyAdmin ?? '',
      ngayKyAdmin: c.ngayKyAdmin ?? null,
      chuKyAdminUrl: c.chuKyAdminUrl ?? '',
      nguoiKyNhanVien: c.nguoiKyNhanVien ?? '',
      ngayKyNhanVien: c.ngayKyNhanVien ?? null,
      chuKyNhanVienUrl: c.chuKyNhanVienUrl ?? '',
    })
    setOpen(true)
  }

  function openDetail(c: Contract) {
    setDetailContract(c)
  }

  async function onSave(mode: 'draft' | 'send') {
    const targetStatus = computeAdminStatus(mode)
    const start = fromDateInput(toDateInput(form.ngayVaoLam))
    const end = fromDateInput(toDateInput(form.ngayKetThuc))
    const signedAt = fromDateInput(toDateInput(form.ngayKy))
    const sentAt = targetStatus === 'SENT_TO_EMPLOYEE'
      ? fromDateInput(toLocalDateValue(new Date()))
      : form.ngayGui ? fromDateInput(toDateInput(form.ngayGui)) : null
    const signedAtAdmin = form.ngayKyAdmin ? fromDateInput(toDateInput(form.ngayKyAdmin)) : null
    const signedAtEmployee = form.ngayKyNhanVien ? fromDateInput(toDateInput(form.ngayKyNhanVien)) : null
    if (!form.nhanVienId || form.nhanVienId <= 0) {
      toast.error('Lưu thất bại', 'Vui lòng chọn nhân viên')
      return
    }
    if (!form.phongBanId || !form.chucVuId) {
      toast.error('Lưu thất bại', 'Vui lòng chọn phòng ban và chức vụ áp dụng cho hợp đồng')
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
    if (targetStatus === 'SENT_TO_EMPLOYEE' && !sentAt) {
      toast.error('Lưu thất bại', 'Hợp đồng ở trạng thái chờ nhân viên ký phải có ngày gửi')
      return
    }
    if (targetStatus === 'SENT_TO_EMPLOYEE' || targetStatus === 'COMPLETED') {
      if (!String(form.nguoiKyAdmin ?? '').trim() || !signedAtAdmin) {
        toast.error('Lưu thất bại', 'Hợp đồng phải có phần ký của bên công ty')
        return
      }
      if (!String(form.chuKyAdminUrl ?? '').trim()) {
        toast.error('Lưu thất bại', 'Hợp đồng phải có chữ ký trực tiếp của bên công ty')
        return
      }
    }
    if (targetStatus === 'COMPLETED') {
      if (!String(form.nguoiKyNhanVien ?? '').trim() || !signedAtEmployee) {
        toast.error('Lưu thất bại', 'Hợp đồng hoàn thành phải có phần ký của nhân viên')
        return
      }
      if (!String(form.chuKyNhanVienUrl ?? '').trim()) {
        toast.error('Lưu thất bại', 'Hợp đồng hoàn thành phải có chữ ký trực tiếp của nhân viên')
        return
      }
    }

    setSaving(true)
    try {
      const payload: UpsertContract = {
        ...form,
        moTa: form.moTa ? String(form.moTa) : null,
        diaDiemLamViec: form.diaDiemLamViec ? String(form.diaDiemLamViec) : null,
        signedFileUrl: form.signedFileUrl ? String(form.signedFileUrl) : null,
        trangThai: targetStatus,
        ngayVaoLam: start,
        ngayKetThuc: end,
        ngayKy: signedAt,
        ngayGui: sentAt,
        nguoiKyAdmin: form.nguoiKyAdmin ? String(form.nguoiKyAdmin) : null,
        ngayKyAdmin: signedAtAdmin,
        chuKyAdminUrl: form.chuKyAdminUrl ? String(form.chuKyAdminUrl) : null,
        nguoiKyNhanVien: targetStatus === 'COMPLETED' ? (form.nguoiKyNhanVien ? String(form.nguoiKyNhanVien) : null) : null,
        ngayKyNhanVien: targetStatus === 'COMPLETED' ? signedAtEmployee : null,
        chuKyNhanVienUrl: targetStatus === 'COMPLETED' ? (form.chuKyNhanVienUrl ? String(form.chuKyNhanVienUrl) : null) : null,
      }
      if (editing) {
        await updateContract(editing.id, payload)
        toast.success('Cập nhật thành công', 'Hợp đồng đã được cập nhật.')
      } else {
        await createContract(payload)
        toast.success('Thêm thành công', targetStatus === 'SENT_TO_EMPLOYEE' ? 'Hợp đồng đã được công ty ký và gửi cho nhân viên.' : 'Hợp đồng nháp đã được tạo.')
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

  async function onResendToEmployee(contract: Contract) {
    const ok = await confirm({
      title: 'Gửi ký lại hợp đồng?',
      message: 'Hệ thống sẽ mở lại bước ký của nhân viên, xóa chữ ký nhân viên hiện tại và đặt ngày gửi mới.',
      confirmText: 'Gửi ký lại',
      tone: 'primary',
    })
    if (!ok) return
    try {
      await resendContractToEmployee(contract.id)
      toast.success('Đã gửi ký lại', 'Hợp đồng đã được chuyển lại sang bước chờ nhân viên ký.')
      if (detailContract?.id === contract.id) {
        setDetailContract(null)
      }
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Gửi ký lại thất bại')
      toast.error('Gửi ký lại thất bại', msg)
    }
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Hợp đồng</div>
          <div className="contractPreviewMuted" style={{ marginTop: 6 }}>
            Quản lý vòng đời hợp đồng và tự động đồng bộ quá trình công tác khi hợp đồng được ký.
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={() => navigate('/hrm/employees')} title="Quay lại danh sách nhân viên">
            ← Quay lại danh sách nhân viên
          </button>
          <button className="btn" onClick={() => { void load() }} disabled={loading}>
            {loading ? 'Đang tải...' : 'Tải lại'}
          </button>
          <button className="btn btnPrimary" onClick={startCreate}>
            Thêm hợp đồng
          </button>
        </div>
      </div>

      {focusMessage ? (
        <div
          className="card"
          style={{
            padding: 16,
            borderRadius: 16,
            border: '1px solid rgba(110,231,255,.16)',
            background: 'rgba(110,231,255,.04)',
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: 4 }}>Đang mở theo ngữ cảnh dashboard</div>
          <div className="muted" style={{ fontSize: 13 }}>{focusMessage}</div>
        </div>
      ) : null}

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
            <option value="DRAFT">Nháp</option>
            <option value="COMPANY_SIGNED">Công ty đã ký</option>
            <option value="SENT_TO_EMPLOYEE">Chờ nhân viên ký</option>
            <option value="COMPLETED">Hoàn thành</option>
            <option value="EXPIRED">Hết hạn</option>
            <option value="TERMINATED">Đã chấm dứt</option>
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
            <thead>
              <tr>
                <th>Mã</th>
                <th>Nhân viên</th>
                <th>Trạng thái</th>
                <th>Phòng ban / Chức vụ</th>
                <th>Ngày ký</th>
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
                    <td>{c.maHopDong}</td>
                    <td>{employeeNameById.get(c.nhanVienId) ?? `ID: ${c.nhanVienId}`}</td>
                    <td>{getContractStatusLabel(c.trangThai)}</td>
                    <td>
                      <div>{departmentNameById.get(c.phongBanId) ?? c.phongBanId}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{positionNameById.get(c.chucVuId) ?? c.chucVuId}</div>
                    </td>
                    <td>{toDisplayDate(c.ngayKy)}</td>
                    <td>{toDisplayDate(c.ngayKetThuc)}</td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => openDetail(c)}>
                          Chi tiết
                        </button>
                        <button
                          className="btn"
                          style={{ padding: '8px 10px', fontSize: 12 }}
                          onClick={() => startEdit(c)}
                          disabled={c.trangThai === 'COMPLETED'}
                          title={c.trangThai === 'COMPLETED' ? 'Hợp đồng hoàn thành không sửa trực tiếp' : undefined}
                        >
                          Sửa
                        </button>
                        {c.trangThai === 'COMPLETED' ? (
                          <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => void onResendToEmployee(c)}>
                            Gửi ký lại
                          </button>
                        ) : null}
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => onDelete(c.id)}>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật hợp đồng' : 'Thêm hợp đồng'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>
                  Đóng
                </button>
                <button className="btn" onClick={() => void onSave('draft')} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu nháp'}
                </button>
                <button
                  className="btn btnPrimary"
                  onClick={() => void onSave('send')}
                  disabled={saving || isCompletedContract}
                  title={isCompletedContract ? 'Hợp đồng này đã hoàn thành, không thể gửi ký lại từ màn này.' : undefined}
                >
                  {saving ? 'Đang lưu...' : 'Ký và gửi nhân viên'}
                </button>
              </div>
            </div>

            <div className="stack12 modalBody" style={{ maxWidth: 980 }}>
              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Nhân viên</label>
                  <Combobox
                    items={employees}
                    valueId={form.nhanVienId || null}
                    onChange={(v) => {
                      const nextEmployeeId = v ?? 0
                      setForm((s) => ({ ...s, nhanVienId: nextEmployeeId }))
                      if (nextEmployeeId) void prefillEmployeeContext(nextEmployeeId)
                      else setContractSuggestion(null)
                    }}
                    placeholder="Gõ tên nhân viên để tìm..."
                    emptyText="Không tìm thấy nhân viên"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Trạng thái hiện tại</label>
                  <div
                    className="card"
                    style={{
                      minHeight: 44,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                    }}
                  >
                    <strong>{getContractStatusLabel(displayWorkflowStatus)}</strong>
                    <span className="contractPreviewMuted" style={{ fontSize: 12 }}>
                      {isCompletedContract ? 'Đã hoàn thành' : 'Trạng thái sẽ đổi theo thao tác lưu'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Ngày ký</label>
                  <input
                    className="input"
                    type="date"
                    value={toDateInput(form.ngayKy)}
                    onChange={(e) =>
                      setForm((s) => {
                        const nextStart =
                          contractSuggestion?.hasPreviousContract && e.target.value
                            ? `${getFirstDayOfNextMonth(fromDateInput(e.target.value))}T00:00:00`
                            : s.ngayVaoLam
                        return {
                          ...s,
                          ngayKy: fromDateInput(e.target.value),
                          ngayVaoLam: nextStart,
                          ngayKetThuc:
                            termPreset !== 'custom' && nextStart
                              ? buildEndDateFromTerm(nextStart, Number(termPreset))
                              : s.ngayKetThuc,
                        }
                      })
                    }
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Ngày vào làm</label>
                  <input
                    className="input"
                    type="date"
                    value={toDateInput(form.ngayVaoLam)}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        ngayVaoLam: fromDateInput(e.target.value),
                        ngayKetThuc:
                          termPreset !== 'custom' && e.target.value
                            ? buildEndDateFromTerm(fromDateInput(e.target.value), Number(termPreset))
                            : s.ngayKetThuc,
                      }))
                    }
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Kỳ hạn hợp đồng</label>
                  <select
                    className="input"
                    value={termPreset}
                    onChange={(e) => {
                      const nextPreset = e.target.value as '6' | '12' | '24' | 'custom'
                      setTermPreset(nextPreset)
                      if (nextPreset !== 'custom') {
                        setForm((s) => ({
                          ...s,
                          ngayKetThuc: s.ngayVaoLam ? buildEndDateFromTerm(s.ngayVaoLam, Number(nextPreset)) : s.ngayKetThuc,
                        }))
                      }
                    }}
                  >
                    <option value="6">6 tháng</option>
                    <option value="12">1 năm</option>
                    <option value="24">2 năm</option>
                    <option value="custom">Tùy chỉnh</option>
                  </select>
                </div>
                <div className="stack8" style={{ flex: '1 1 240px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Ngày kết thúc</label>
                  <input
                    className="input"
                    type="date"
                    value={toDateInput(form.ngayKetThuc)}
                    onChange={(e) => {
                      setTermPreset('custom')
                      setForm((s) => ({ ...s, ngayKetThuc: fromDateInput(e.target.value) }))
                    }}
                  />
                </div>
              </div>

              <div className="contractPreviewMuted" style={{ fontSize: 13 }}>
                Ngày gửi sẽ được hệ thống tự điền khi bạn bấm `Ký và gửi nhân viên`.
              </div>
              {contractSuggestion?.hasPreviousContract && contractSuggestion.latestContract ? (
                <div className="contractPreviewMuted" style={{ fontSize: 13 }}>
                  Nhân viên này đã có hợp đồng trước đó bắt đầu từ {toDisplayDate(contractSuggestion.latestContract.ngayVaoLam)}.
                  Hệ thống đã tự gợi ý ngày vào làm mới từ đầu tháng kế tiếp là {toDisplayDate(form.ngayVaoLam)}.
                </div>
              ) : form.nhanVienId ? (
                <div className="contractPreviewMuted" style={{ fontSize: 13 }}>
                  Đây là hợp đồng đầu tiên của nhân viên này. Ngày vào làm được giữ theo ngày bắt đầu thực tế bạn chọn.
                </div>
              ) : null}
              {contractSuggestion?.hints?.length ? (
                <div className="stack8">
                  {contractSuggestion.hints.map((hint, index) => (
                    <div key={`${hint}-${index}`} className="contractPreviewMuted" style={{ fontSize: 13 }}>
                      {hint}
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="contractPreviewMuted" style={{ fontSize: 13 }}>
                Nếu đây là hợp đồng thay thế do tăng chức, ngày vào làm của hợp đồng mới phải rơi vào ngày đầu tháng mới.
              </div>

              <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Phòng ban áp dụng</label>
                  <Combobox
                    items={departments}
                    valueId={form.phongBanId || null}
                    onChange={(v) => setForm((s) => ({ ...s, phongBanId: v ?? 0 }))}
                    placeholder="Chọn phòng ban..."
                    emptyText="Không tìm thấy phòng ban"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 320px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Chức vụ áp dụng</label>
                  <Combobox
                    items={positions}
                    valueId={form.chucVuId || null}
                    onChange={(v) => setForm((s) => ({ ...s, chucVuId: v ?? 0 }))}
                    placeholder="Chọn chức vụ..."
                    emptyText="Không tìm thấy chức vụ"
                  />
                </div>
                <div className="stack8" style={{ flex: '1 1 220px' }}>
                  <label className="muted" style={{ fontSize: 13 }}>Địa điểm làm việc</label>
                  <input
                    className="input"
                    value={String(form.diaDiemLamViec ?? '')}
                    onChange={(e) => setForm((s) => ({ ...s, diaDiemLamViec: e.target.value }))}
                    placeholder="VD: Trụ sở chính"
                  />
                </div>
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>Đường dẫn/file hợp đồng đã ký</label>
                <input
                  className="input"
                  value={String(form.signedFileUrl ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, signedFileUrl: e.target.value }))}
                  placeholder="Có thể dán link file hoặc tên file hợp đồng đã ký"
                />
              </div>

              <div className="stack8">
                <label className="muted" style={{ fontSize: 13 }}>Mô tả</label>
                <textarea
                  className="input"
                  rows={5}
                  value={String(form.moTa ?? '')}
                  onChange={(e) => setForm((s) => ({ ...s, moTa: e.target.value }))}
                />
              </div>

              <div className="card contractPreviewSurface" style={{ padding: 18, background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)', border: '1px solid #dbe2ea' }}>
                <div className="row spaceBetween" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 20 }}>Mẫu hồ sơ hợp đồng</div>
                    <div className="contractPreviewMuted" style={{ marginTop: 4 }}>
                      Tự động hiển thị theo thông tin đã chọn phía trên.
                    </div>
                  </div>
                  <div className="pill">{getContractStatusLabel(displayWorkflowStatus)}</div>
                </div>

                {!form.nhanVienId ? (
                  <div className="contractPreviewMuted" style={{ marginTop: 14 }}>
                    Chọn nhân viên để hiển thị hồ sơ hợp đồng và khu vực ký của hai bên.
                  </div>
                ) : (
                  <div className="stack12" style={{ marginTop: 16 }}>
                    <div
                      style={{
                        border: '1px solid #dbe2ea',
                        borderRadius: 16,
                        background: '#fff',
                        padding: 18,
                        boxShadow: '0 12px 30px rgba(15, 23, 42, 0.06)',
                      }}
                    >
                      <div style={{ textAlign: 'center', marginBottom: 16 }}>
                        <div style={{ fontWeight: 900, fontSize: 22 }}>HỢP ĐỒNG LAO ĐỘNG</div>
                        <div className="contractPreviewMuted" style={{ marginTop: 6 }}>
                          Hồ sơ thỏa thuận làm việc giữa doanh nghiệp và nhân viên
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                          gap: 12,
                          marginBottom: 18,
                        }}
                      >
                        <div><span className="muted">Nhân viên</span><div style={{ fontWeight: 700 }}>{selectedEmployeeName}</div></div>
                        <div><span className="muted">Phòng ban</span><div style={{ fontWeight: 700 }}>{selectedDepartmentName || '-'}</div></div>
                        <div><span className="muted">Chức vụ</span><div style={{ fontWeight: 700 }}>{selectedPositionName || '-'}</div></div>
                        <div><span className="muted">Địa điểm làm việc</span><div style={{ fontWeight: 700 }}>{form.diaDiemLamViec || '-'}</div></div>
                        <div><span className="muted">Ngày ký</span><div style={{ fontWeight: 700 }}>{toDisplayDate(form.ngayKy)}</div></div>
                        <div><span className="muted">Ngày vào làm</span><div style={{ fontWeight: 700 }}>{toDisplayDate(form.ngayVaoLam)}</div></div>
                        <div><span className="muted">Ngày kết thúc</span><div style={{ fontWeight: 700 }}>{toDisplayDate(form.ngayKetThuc)}</div></div>
                        <div><span className="muted">Ngày gửi</span><div style={{ fontWeight: 700 }}>{toDisplayDate(form.ngayGui)}</div></div>
                      </div>

                      <div
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: 12,
                          padding: 14,
                          background: '#f8fafc',
                          lineHeight: 1.7,
                        }}
                      >
                        <div style={{ fontWeight: 800, marginBottom: 8 }}>Nội dung hồ sơ</div>
                        <div>
                          Hai bên xác nhận thỏa thuận tiếp nhận <strong>{selectedEmployeeName}</strong> làm việc tại{' '}
                          <strong>{selectedDepartmentName || 'đơn vị được phân công'}</strong> với chức vụ{' '}
                          <strong>{selectedPositionName || 'đang cập nhật'}</strong>, địa điểm làm việc tại{' '}
                          <strong>{form.diaDiemLamViec || 'đang cập nhật'}</strong>. Thời gian hiệu lực của hợp đồng tính từ{' '}
                          <strong>{toDisplayDate(form.ngayVaoLam)}</strong> đến <strong>{toDisplayDate(form.ngayKetThuc)}</strong>.
                        </div>
                        <div style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>
                          {String(form.moTa ?? '').trim() || 'Chưa có mô tả bổ sung cho hợp đồng này.'}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                          gap: 16,
                          marginTop: 18,
                        }}
                      >
                        <div className="stack8" style={{ padding: 14, border: '1px solid #dbe2ea', borderRadius: 14 }}>
                          <div style={{ fontWeight: 800 }}>Bên công ty</div>
                          <label className="contractPreviewMuted" style={{ fontSize: 13 }}>Đại diện</label>
                          <input
                            className="input contractLightInput"
                            value={String(form.nguoiKyAdmin ?? '')}
                            readOnly
                            disabled
                            placeholder="Tên đại diện bên công ty"
                          />
                          <label className="contractPreviewMuted" style={{ fontSize: 13 }}>Ngày ký</label>
                          <input
                            className="input contractLightInput"
                            type="date"
                            value={toDateInput(form.ngayKyAdmin)}
                            onChange={(e) => setForm((s) => ({ ...s, ngayKyAdmin: fromDateInput(e.target.value) || null }))}
                          />
                          <SignaturePad
                            label="Chữ ký admin"
                            value={form.chuKyAdminUrl ?? ''}
                            onChange={(value) => setForm((s) => ({ ...s, chuKyAdminUrl: value }))}
                            disabled={saving}
                            light
                          />
                          <div className="contractPreviewMuted" style={{ fontSize: 12 }}>
                            Sau khi bên công ty ký xong, bấm `Ký và gửi nhân viên` để chuyển hợp đồng sang bước ký của nhân viên.
                          </div>
                        </div>

                        <div className="stack8" style={{ padding: 14, border: '1px solid #dbe2ea', borderRadius: 14 }}>
                          <div style={{ fontWeight: 800 }}>Bên nhân viên</div>
                          <label className="contractPreviewMuted" style={{ fontSize: 13 }}>Đại diện</label>
                          <input
                            className="input contractLightInput"
                            value={String(form.nguoiKyNhanVien ?? '')}
                            readOnly
                            disabled
                            placeholder="Tên nhân viên đã chọn"
                          />
                          <label className="contractPreviewMuted" style={{ fontSize: 13 }}>Ngày ký</label>
                          <input
                            className="input contractLightInput"
                            type="date"
                            value={toDateInput(form.ngayKyNhanVien)}
                            readOnly
                            disabled
                          />
                          {employeeNeedsToSign && form.chuKyNhanVienUrl ? (
                            renderSignaturePreview('Chữ ký nhân viên', form.chuKyNhanVienUrl)
                          ) : (
                            <div className="card" style={{ padding: 16, border: '1px dashed #94a3b8', background: '#fff' }}>
                              <div className="contractPreviewMuted" style={{ fontSize: 13 }}>
                                Nhân viên sẽ ký tại màn `Hợp đồng của tôi` sau khi hợp đồng được gửi đi.
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {detailContract ? (
        <div className="modalOverlay" onMouseDown={() => setDetailContract(null)}>
          <div className="card modalCard" style={{ maxWidth: 900 }} onMouseDown={(e) => e.stopPropagation()}>
            <div className="row spaceBetween" style={{ marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Chi tiết hợp đồng</div>
                <div className="contractPreviewMuted" style={{ marginTop: 6 }}>
                  {detailContract.maHopDong} · {employeeNameById.get(detailContract.nhanVienId) || `ID: ${detailContract.nhanVienId}`}
                </div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {detailContract.trangThai === 'COMPLETED' ? (
                  <button className="btn" onClick={() => void onResendToEmployee(detailContract)}>
                    Gửi ký lại
                  </button>
                ) : null}
                <button className="btn" onClick={() => setDetailContract(null)}>
                  Đóng
                </button>
              </div>
            </div>

            <div className="modalBody stack16">
              <div className="detailGrid">
                <div><span className="muted">Trạng thái</span><strong>{getContractStatusLabel(detailContract.trangThai)}</strong></div>
                <div><span className="muted">Người tạo</span><strong>{detailContract.createdByUserId ? `User #${detailContract.createdByUserId}` : 'Chưa có'}</strong></div>
                <div><span className="muted">Phòng ban</span><strong>{departmentNameById.get(detailContract.phongBanId) || detailContract.phongBanId}</strong></div>
                <div><span className="muted">Chức vụ</span><strong>{positionNameById.get(detailContract.chucVuId) || detailContract.chucVuId}</strong></div>
                <div><span className="muted">Ngày gửi</span><strong>{toDisplayDate(detailContract.ngayGui)}</strong></div>
                <div><span className="muted">Ngày ký</span><strong>{toDisplayDate(detailContract.ngayKy)}</strong></div>
                <div><span className="muted">Ngày vào làm</span><strong>{toDisplayDate(detailContract.ngayVaoLam)}</strong></div>
                <div><span className="muted">Ngày kết thúc</span><strong>{toDisplayDate(detailContract.ngayKetThuc)}</strong></div>
                <div><span className="muted">Địa điểm làm việc</span><strong>{detailContract.diaDiemLamViec || '-'}</strong></div>
                <div><span className="muted">File đã ký</span><strong>{detailContract.signedFileUrl || '-'}</strong></div>
                <div><span className="muted">Tạo lúc</span><strong>{toDisplayDate(detailContract.createdAt)}</strong></div>
                <div><span className="muted">Cập nhật lúc</span><strong>{toDisplayDate(detailContract.updatedAt)}</strong></div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Xác nhận ký hợp đồng</div>
                <div className="detailGrid">
                <div><span className="muted">Người ký admin</span><strong>{detailContract.nguoiKyAdmin || '-'}</strong></div>
                <div><span className="muted">Ngày ký admin</span><strong>{toDisplayDate(detailContract.ngayKyAdmin)}</strong></div>
                <div><span className="muted">Chữ ký admin</span>{renderSignaturePreview('Chữ ký admin', detailContract.chuKyAdminUrl)}</div>
                <div><span className="muted">Người ký nhân viên</span><strong>{detailContract.nguoiKyNhanVien || '-'}</strong></div>
                <div><span className="muted">Ngày ký nhân viên</span><strong>{toDisplayDate(detailContract.ngayKyNhanVien)}</strong></div>
                <div><span className="muted">Chữ ký nhân viên</span>{renderSignaturePreview('Chữ ký nhân viên', detailContract.chuKyNhanVienUrl)}</div>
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






