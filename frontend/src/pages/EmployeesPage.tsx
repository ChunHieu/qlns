import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { Employee, EmployeeDocumentPreview, UpsertEmployee, UpsertEmployeeDegree } from '../lib/employeesApi'
import {
  createEmployee,
  createEmployeeDegree,
  deleteEmployee,
  deleteEmployeeDegree,
  getNextEmployeeCode,
  listEmployeeDegrees,
  listEmployees,
  previewEmployeeDocument,
  reconcileEmployeeWorkflow,
  updateEmployee,
  updateEmployeeDegree,
} from '../lib/employeesApi'
import type { LookupItem } from '../lib/lookupsApi'
import { getLookup } from '../lib/lookupsApi'
import { useToast } from '../components/toast'
import { Combobox } from '../components/Combobox'
import { listWorkHistory, type WorkHistory } from '../lib/workHistoryApi'
import { cellDateTime, cellNumber, cellString, downloadWorkbook, readExcelRows } from '../lib/excelImport'
import { exportToExcel } from '../lib/excelExport'
import { useConfirm } from '../components/confirm'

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

type ImportEmployeeDraft = {
  rowNumber: number
  payload: UpsertEmployee
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\d{9,11}$/
const CCCD_REGEX = /^\d{9,12}$/
const PREVIEW_FIELD_LABELS: Record<string, string> = {
  tenNv: 'Tên nhân viên',
  ngaySinh: 'Ngày sinh',
  noiSinh: 'Nơi sinh',
  gioiTinh: 'Giới tính',
  email: 'Email',
  sdt: 'SĐT',
  cccd: 'CCCD',
  ngayCap: 'Ngày cấp',
  noiCap: 'Nơi cấp',
  diaChi: 'Địa chỉ',
  danTocId: 'Dân tộc',
  trinhDoId: 'Trình độ',
  phongBanId: 'Phòng ban',
  chucVuId: 'Chức vụ',
  bangCapId: 'Bằng cấp',
  chuyenMonId: 'Chuyên môn',
  quocTichId: 'Quốc tịch',
  tonGiaoId: 'Tôn giáo',
}

function normalizeCellText(value: string) {
  return value.trim()
}

function normalizeEmailValue(value: string) {
  return normalizeCellText(value).toLowerCase()
}

function normalizeDigits(value: string) {
  return value.replace(/\D/g, '')
}

function parseImportGender(value: string): string | null {
  const raw = normalizeCellText(value).toLowerCase()
  if (!raw) return null
  if (raw === 'nam' || raw === 'male') return 'Nam'
  if (raw === 'nu' || raw === 'nữ' || raw === 'female') return 'Nữ'
  if (raw === 'khac' || raw === 'khác' || raw === 'other') return 'Khác'
  return null
}

function isValidDateTimeValue(value: string) {
  if (!value) return false
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?$/.test(value)) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime())
}

function isFutureDateTimeValue(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  return date.getTime() > Date.now()
}

function mergePreviewIntoForm(base: UpsertEmployee, preview?: EmployeeDocumentPreview | null): UpsertEmployee {
  if (!preview?.payload) return base
  const payload = preview.payload
  return {
    ...base,
    tenNv: payload.tenNv?.trim() || base.tenNv,
    hinhAnh: payload.hinhAnh?.trim() || base.hinhAnh,
    ngaySinh: payload.ngaySinh ? `${payload.ngaySinh}T00:00:00` : base.ngaySinh,
    noiSinh: payload.noiSinh?.trim() || base.noiSinh,
    gioiTinh: payload.gioiTinh?.trim() || base.gioiTinh,
    email: payload.email?.trim() || base.email,
    sdt: payload.sdt?.trim() || base.sdt,
    cccd: payload.cccd?.trim() || base.cccd,
    ngayCap: payload.ngayCap ? `${payload.ngayCap}T00:00:00` : base.ngayCap,
    noiCap: payload.noiCap?.trim() || base.noiCap,
    diaChi: payload.diaChi?.trim() || base.diaChi,
    danTocId: payload.danTocId ?? base.danTocId,
    trinhDoId: payload.trinhDoId ?? base.trinhDoId,
    phongBanId: payload.phongBanId ?? base.phongBanId,
    chucVuId: payload.chucVuId ?? base.chucVuId,
    bangCapId: payload.bangCapId ?? base.bangCapId,
    chuyenMonId: payload.chuyenMonId ?? base.chuyenMonId,
    quocTichId: payload.quocTichId ?? base.quocTichId,
    tonGiaoId: payload.tonGiaoId ?? base.tonGiaoId,
  }
}

function mapPreviewDegreesToRows(preview?: EmployeeDocumentPreview | null, fallbackBangCapId?: number): DegreeRow[] {
  const rows = (preview?.payload?.degrees ?? [])
    .map((degree) => ({
      bangCapId: degree.bangCapId ?? fallbackBangCapId ?? 1,
      chuyenNganh: degree.chuyenNganh ?? null,
      noiDaoTao: degree.noiDaoTao ?? null,
      namTotNghiep: degree.namTotNghiep ?? null,
      xepLoai: degree.xepLoai ?? null,
      laBangCapChinh: Boolean(degree.laBangCapChinh),
    }))
    .filter((degree) => degree.bangCapId || degree.chuyenNganh || degree.noiDaoTao || degree.namTotNghiep || degree.xepLoai)

  if (rows.length > 0) {
    if (!rows.some((row) => row.laBangCapChinh)) rows[0].laBangCapChinh = true
    return rows
  }
  if (preview?.payload?.bangCapId) {
    return [{ bangCapId: preview.payload.bangCapId, laBangCapChinh: true }]
  }
  return []
}

export function EmployeesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const confirm = useConfirm()
  const focus = searchParams.get('focus')
  const [keyword, setKeyword] = useState('')
  const [filterPhongBanId, setFilterPhongBanId] = useState('')
  const [filterChucVuId, setFilterChucVuId] = useState('')
  const [filterGioiTinh, setFilterGioiTinh] = useState('')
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
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const aiFileInputRef = useRef<HTMLInputElement | null>(null)
  const [aiSourceText, setAiSourceText] = useState('')
  const [aiSourceFile, setAiSourceFile] = useState<File | null>(null)
  const [aiPreview, setAiPreview] = useState<EmployeeDocumentPreview | null>(null)
  const [aiPreviewLoading, setAiPreviewLoading] = useState(false)
  const [aiSourcePreviewUrl, setAiSourcePreviewUrl] = useState<string | null>(null)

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
      const pb = filterPhongBanId ? Number(filterPhongBanId) : undefined
      const cv = filterChucVuId ? Number(filterChucVuId) : undefined
      const res = await listEmployees({
        keyword: keyword.trim() || undefined,
        phongBanId: Number.isFinite(pb as any) ? pb : undefined,
        chucVuId: Number.isFinite(cv as any) ? cv : undefined,
        gioiTinh: filterGioiTinh || undefined,
        page,
        size,
      })
      setData({ content: res.content, totalPages: res.totalPages, totalElements: res.totalElements })
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được danh sách')
      setError(msg)
      toast.error('Tải danh sách thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [keyword, filterPhongBanId, filterChucVuId, filterGioiTinh, page, size, toast])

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
        // Lookup labels are optional; raw ids are still shown if loading fails.
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!aiSourceFile) {
      setAiSourcePreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(aiSourceFile)
    setAiSourcePreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [aiSourceFile])

  const phongBanNameById = useMemo(() => new Map(lookups.phongban.map((x) => [x.id, x.name])), [lookups.phongban])
  const chucVuNameById = useMemo(() => new Map(lookups.chucvu.map((x) => [x.id, x.name])), [lookups.chucvu])
  const canPrev = useMemo(() => page > 0, [page])
  const canNext = useMemo(() => page + 1 < (data.totalPages || 0), [page, data.totalPages])
  const focusMessage = useMemo(() => {
    if (focus === 'no-contract') {
      return 'Đang rà nhân viên chưa có hợp đồng. Ưu tiên kiểm tra hồ sơ và tạo hợp đồng đầu tiên.'
    }
    return ''
  }, [focus])

  async function startCreate() {
    setLoading(true)
    try {
      const reconcile = await reconcileEmployeeWorkflow()
      toast.success(
        'Da ra soat workflow',
        `Da kiem tra ${reconcile.reconciledEmployees} nhan vien, sua ${reconcile.inferredContracts} hop dong cu va dong bo ${reconcile.signedContracts} hop dong da ky.`,
      )
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong the ra soat trang thai nhan vien hien co')
      toast.error('Ra soat workflow that bai', msg)
      setLoading(false)
      return
    }

    setEditing(null)
    setAiSourceText('')
    setAiSourceFile(null)
    setAiSourcePreviewUrl(null)
    setAiPreview(null)
    try {
      const code = await getNextEmployeeCode()
      setForm({ ...emptyForm, maNv: code, tenNv: '' })
    } catch {
      setForm({ ...emptyForm, maNv: '', tenNv: '' })
    }
    setDegreeRows([{ bangCapId: 1, laBangCapChinh: true }])
    setOpen(true)
    setLoading(false)
  }

  async function startEdit(e: Employee) {
    setEditing(e)
    setAiSourceText('')
    setAiSourceFile(null)
    setAiSourcePreviewUrl(null)
    setAiPreview(null)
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

  async function onAiPreview() {
    if (!aiSourceText.trim() && !aiSourceFile) {
      toast.info('Thong bao', 'Hay nhap noi dung ho so hoac chon anh/tep van ban truoc khi phan tich.')
      return
    }
    setAiPreviewLoading(true)
    try {
      const preview = await previewEmployeeDocument({ text: aiSourceText, file: aiSourceFile })
      setAiPreview(preview)
      setForm((current) => mergePreviewIntoForm(current, preview))
      const previewDegreeRows = mapPreviewDegreesToRows(preview, lookups.bangcap[0]?.id ?? 1)
      if (previewDegreeRows.length) {
        setDegreeRows(previewDegreeRows)
      }
      toast.success(
        'Da phan tich ho so',
        preview.warnings.length ? `Can kiem tra lai ${preview.warnings.length} muc truoc khi luu.` : 'Du lieu da duoc dua vao form preview.',
      )
    } catch (e: any) {
      toast.error('Phan tich ho so that bai', String(e?.response?.data?.message ?? e?.message ?? 'Khong phan tich duoc ho so'))
    } finally {
      setAiPreviewLoading(false)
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

      if (editing) toast.success('Cập nhật thành công', 'Thông tin nhân viên đã được cập nhật.')
      else toast.success('Thêm thành công', 'Nhân viên mới đã được tạo và đang chờ hợp đồng.')

      setOpen(false)
      await load()
      if (!editing) {
        const createContractNow = await confirm({
          title: 'Tạo hợp đồng ngay?',
          message: 'Nhân viên mới đang ở trạng thái chờ hợp đồng. Bạn có muốn chuyển sang màn hình tạo hợp đồng ngay bây giờ không?',
          confirmText: 'Tạo hợp đồng',
          cancelText: 'Để sau',
          tone: 'primary',
        })
        if (createContractNow) {
          navigate(`/hrm/contracts?employeeId=${employeeId}&create=1`)
        }
      }
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Lưu thất bại')
      setError(msg)
      toast.error('Lưu thất bại', msg)
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    const ok = await confirm({
      title: 'Xóa nhân viên?',
      message: 'Nhân viên sẽ bị xóa khỏi danh sách. Thao tác này không thể hoàn tác.',
      confirmText: 'Xóa',
      tone: 'danger',
    })
    if (!ok) return
    setError(null)
    try {
      await deleteEmployee(id)
      toast.success('Đã xóa', 'Nhân viên đã được xóa.')
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Xóa thất bại')
      setError(msg)
      toast.error('Xóa thất bại', msg)
    }
  }

  function downloadImportTemplate() {
    downloadWorkbook(
      [
        {
          name: 'NhanVien',
          rows: [
            {
              maNv: '',
              tenNv: 'Nguyễn Văn A',
              email: 'nguyenvana@example.com',
              sdt: '0900000001',
              cccd: '001200000001',
              ngaySinh: '2000-01-01',
              gioiTinh: 'Nam',
              noiSinh: 'Hà Nội',
              diaChi: 'Hà Nội',
              ngayCap: '2024-01-01',
              noiCap: 'Hà Nội',
              phongBanId: lookups.phongban[0]?.id ?? 1,
              chucVuId: lookups.chucvu[0]?.id ?? 1,
              danTocId: lookups.dantoc[0]?.id ?? 1,
              trinhDoId: lookups.trinhdo[0]?.id ?? 1,
              bangCapId: lookups.bangcap[0]?.id ?? 1,
              chuyenMonId: lookups.chuyenmon[0]?.id ?? 1,
              quocTichId: lookups.quoctich[0]?.id ?? 3,
              tonGiaoId: lookups.tongiao[0]?.id ?? 1,
            },
          ],
        },
        {
          name: 'HuongDan',
          rows: [
            {
              luuY: 'Nhap du lieu tai sheet NhanVien. Cac cot ID phai chon theo cac sheet danh muc di kem.',
            },
            {
              luuY: 'Co the de trong maNv de he thong tu sinh.',
            },
            {
              luuY: 'Ngay sinh va ngay cap dung dinh dang YYYY-MM-DD.',
            },
          ],
        },
        { name: 'PhongBan', rows: lookups.phongban.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'ChucVu', rows: lookups.chucvu.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'DanToc', rows: lookups.dantoc.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'TrinhDo', rows: lookups.trinhdo.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'BangCap', rows: lookups.bangcap.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'ChuyenMon', rows: lookups.chuyenmon.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'QuocTich', rows: lookups.quoctich.map((item) => ({ id: item.id, ten: item.name })) },
        { name: 'TonGiao', rows: lookups.tongiao.map((item) => ({ id: item.id, ten: item.name })) },
      ],
      'Mau_Import_Nhan_Vien',
    )
  }

  async function exportAllRows() {
    setLoading(true)
    try {
      const pb = filterPhongBanId ? Number(filterPhongBanId) : undefined
      const cv = filterChucVuId ? Number(filterChucVuId) : undefined
      const params = {
        keyword: keyword.trim() || undefined,
        phongBanId: Number.isFinite(pb as any) ? pb : undefined,
        chucVuId: Number.isFinite(cv as any) ? cv : undefined,
        gioiTinh: filterGioiTinh || undefined,
        size: 500,
      }
      const first = await listEmployees({ ...params, page: 0 })
      const rows = [...first.content]
      for (let nextPage = 1; nextPage < first.totalPages; nextPage += 1) {
        const next = await listEmployees({ ...params, page: nextPage })
        rows.push(...next.content)
      }
      if (rows.length === 0) {
        toast.info('Thông báo', 'Không có dữ liệu để xuất.')
        return
      }
      exportToExcel(
        rows.map((employee) => ({
          id: employee.id,
          maNv: employee.maNv,
          tenNv: employee.tenNv,
          email: employee.email,
          sdt: employee.sdt,
          cccd: employee.cccd,
          ngaySinh: employee.ngaySinh,
          gioiTinh: employee.gioiTinh,
          phongBanId: employee.phongBanId,
          phongBan: phongBanNameById.get(employee.phongBanId) ?? '',
          chucVuId: employee.chucVuId,
          chucVu: chucVuNameById.get(employee.chucVuId) ?? '',
          diaChi: employee.diaChi,
        })),
        `Nhan_Vien_${Date.now()}`,
        'NhanVien',
      )
      toast.success('Xuất Excel thành công', `Đã xuất ${rows.length} nhân viên.`)
    } catch (e: any) {
      toast.error('Xuất Excel thất bại', String(e?.response?.data?.message ?? e?.message ?? 'Không tải được toàn bộ dữ liệu'))
    } finally {
      setLoading(false)
    }
  }

  async function loadAllEmployeesForImport() {
    const first = await listEmployees({ page: 0, size: 500 })
    const rows = [...first.content]
    for (let nextPage = 1; nextPage < first.totalPages; nextPage += 1) {
      const next = await listEmployees({ page: nextPage, size: 500 })
      rows.push(...next.content)
    }
    return rows
  }

  async function onImportFileLegacy(file?: File) {
    if (!file) return
    setLoading(true)
    try {
      const rows = await readExcelRows(file)
      let success = 0
      const errors: string[] = []
      for (const [idx, row] of rows.entries()) {
        const maNv = cellString(row, ['maNv', 'Mã NV', 'Ma NV'])
        const payload: UpsertEmployee = {
          maNv: maNv || (await getNextEmployeeCode()),
          tenNv: cellString(row, ['tenNv', 'Tên NV', 'Ten NV', 'Họ tên', 'Ho ten']),
          hinhAnh: cellString(row, ['hinhAnh', 'Hình ảnh'], ''),
          ngaySinh: cellDateTime(row, ['ngaySinh', 'Ngày sinh'], emptyForm.ngaySinh),
          noiSinh: cellString(row, ['noiSinh', 'Nơi sinh'], ''),
          gioiTinh: cellString(row, ['gioiTinh', 'Giới tính'], 'Nam'),
          danTocId: cellNumber(row, ['danTocId', 'Dân tộc ID'], emptyForm.danTocId),
          email: cellString(row, ['email', 'Email']),
          sdt: cellString(row, ['sdt', 'SĐT', 'So dien thoai']),
          cccd: cellString(row, ['cccd', 'CCCD']),
          ngayCap: cellDateTime(row, ['ngayCap', 'Ngày cấp'], emptyForm.ngayCap),
          noiCap: cellString(row, ['noiCap', 'Nơi cấp'], ''),
          diaChi: cellString(row, ['diaChi', 'Địa chỉ'], ''),
          trinhDoId: cellNumber(row, ['trinhDoId', 'Trình độ ID'], emptyForm.trinhDoId),
          phongBanId: cellNumber(row, ['phongBanId', 'Phòng ban ID'], emptyForm.phongBanId),
          chucVuId: cellNumber(row, ['chucVuId', 'Chức vụ ID'], emptyForm.chucVuId),
          bangCapId: cellNumber(row, ['bangCapId', 'Bằng cấp ID'], emptyForm.bangCapId),
          chuyenMonId: cellNumber(row, ['chuyenMonId', 'Chuyên môn ID'], emptyForm.chuyenMonId),
          quocTichId: cellNumber(row, ['quocTichId', 'Quốc tịch ID'], emptyForm.quocTichId),
          tonGiaoId: cellNumber(row, ['tonGiaoId', 'Tôn giáo ID'], emptyForm.tonGiaoId),
        }
        if (!payload.tenNv) {
          errors.push(`Dòng ${idx + 2}: thiếu tên nhân viên`)
          continue
        }
        await createEmployee(payload)
        success += 1
      }
      toast.success('Import hoàn tất', `Đã thêm ${success} nhân viên.${errors.length ? ` Bỏ qua ${errors.length} dòng lỗi.` : ''}`)
      if (errors.length) toast.info('Dòng lỗi đầu tiên', errors[0])
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không đọc được file Excel')
      toast.error('Import thất bại', msg)
    } finally {
      setLoading(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  async function onImportFile(file?: File) {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const rows = await readExcelRows(file)
      if (rows.length === 0) {
        toast.info('Thong bao', 'File Excel khong co du lieu.')
        return
      }
      if (
        !lookups.dantoc.length ||
        !lookups.phongban.length ||
        !lookups.chucvu.length ||
        !lookups.bangcap.length ||
        !lookups.chuyenmon.length ||
        !lookups.trinhdo.length ||
        !lookups.quoctich.length ||
        !lookups.tongiao.length
      ) {
        throw new Error('Chua tai du danh muc tra cuu de kiem tra file import.')
      }

      const existingEmployees = await loadAllEmployeesForImport()
      const existingEmployeeCodes = new Set(existingEmployees.map((employee) => normalizeCellText(employee.maNv)).filter(Boolean))
      const existingEmails = new Set(existingEmployees.map((employee) => normalizeEmailValue(employee.email)).filter(Boolean))
      const existingPhones = new Set(existingEmployees.map((employee) => normalizeDigits(employee.sdt)).filter(Boolean))
      const existingCccds = new Set(existingEmployees.map((employee) => normalizeDigits(employee.cccd)).filter(Boolean))
      const lookupIdSets = {
        danTocId: new Set(lookups.dantoc.map((item) => item.id)),
        phongBanId: new Set(lookups.phongban.map((item) => item.id)),
        chucVuId: new Set(lookups.chucvu.map((item) => item.id)),
        bangCapId: new Set(lookups.bangcap.map((item) => item.id)),
        chuyenMonId: new Set(lookups.chuyenmon.map((item) => item.id)),
        trinhDoId: new Set(lookups.trinhdo.map((item) => item.id)),
        quocTichId: new Set(lookups.quoctich.map((item) => item.id)),
        tonGiaoId: new Set(lookups.tongiao.map((item) => item.id)),
      }

      const seenEmployeeCodes = new Set<string>()
      const seenEmails = new Set<string>()
      const seenPhones = new Set<string>()
      const seenCccds = new Set<string>()
      const errors: string[] = []
      const drafts: ImportEmployeeDraft[] = []

      for (const [idx, row] of rows.entries()) {
        const rowNumber = idx + 2
        const rowErrors: string[] = []
        const maNv = normalizeCellText(cellString(row, ['maNv', 'MÃ£ NV', 'Ma NV']))
        const tenNv = normalizeCellText(cellString(row, ['tenNv', 'TÃªn NV', 'Ten NV', 'Há» tÃªn', 'Ho ten']))
        const email = normalizeEmailValue(cellString(row, ['email', 'Email']))
        const sdtRaw = normalizeCellText(cellString(row, ['sdt', 'SÄT', 'So dien thoai']))
        const sdt = normalizeDigits(sdtRaw)
        const cccdRaw = normalizeCellText(cellString(row, ['cccd', 'CCCD']))
        const cccd = normalizeDigits(cccdRaw)
        const ngaySinh = cellDateTime(row, ['ngaySinh', 'NgÃ y sinh'], '')
        const ngayCap = cellDateTime(row, ['ngayCap', 'NgÃ y cáº¥p'], '')
        const noiSinh = normalizeCellText(cellString(row, ['noiSinh', 'NÆ¡i sinh'], ''))
        const noiCap = normalizeCellText(cellString(row, ['noiCap', 'NÆ¡i cáº¥p'], ''))
        const diaChi = normalizeCellText(cellString(row, ['diaChi', 'Äá»‹a chá»‰'], ''))
        const gioiTinh = parseImportGender(cellString(row, ['gioiTinh', 'Giá»›i tÃ­nh'], ''))

        const payload: UpsertEmployee = {
          maNv,
          tenNv,
          hinhAnh: normalizeCellText(cellString(row, ['hinhAnh', 'HÃ¬nh áº£nh'], '')),
          ngaySinh,
          noiSinh,
          gioiTinh: gioiTinh ?? '',
          danTocId: cellNumber(row, ['danTocId', 'DÃ¢n tá»™c ID'], 0),
          email,
          sdt,
          cccd,
          ngayCap,
          noiCap,
          diaChi,
          trinhDoId: cellNumber(row, ['trinhDoId', 'TrÃ¬nh Ä‘á»™ ID'], 0),
          phongBanId: cellNumber(row, ['phongBanId', 'PhÃ²ng ban ID'], 0),
          chucVuId: cellNumber(row, ['chucVuId', 'Chá»©c vá»¥ ID'], 0),
          bangCapId: cellNumber(row, ['bangCapId', 'Báº±ng cáº¥p ID'], 0),
          chuyenMonId: cellNumber(row, ['chuyenMonId', 'ChuyÃªn mÃ´n ID'], 0),
          quocTichId: cellNumber(row, ['quocTichId', 'Quá»‘c tá»‹ch ID'], 0),
          tonGiaoId: cellNumber(row, ['tonGiaoId', 'TÃ´n giÃ¡o ID'], 0),
        }

        if (!tenNv) rowErrors.push('thieu ten nhan vien')
        if (!email) rowErrors.push('thieu email')
        else if (!EMAIL_REGEX.test(email)) rowErrors.push(`email "${email}" khong dung dinh dang`)
        if (!sdt) rowErrors.push('thieu so dien thoai')
        else if (!PHONE_REGEX.test(sdt)) rowErrors.push(`so dien thoai "${sdtRaw}" khong hop le`)
        if (!cccd) rowErrors.push('thieu CCCD')
        else if (!CCCD_REGEX.test(cccd)) rowErrors.push(`CCCD "${cccdRaw}" khong hop le`)
        if (!noiSinh) rowErrors.push('thieu noi sinh')
        if (!noiCap) rowErrors.push('thieu noi cap')
        if (!diaChi) rowErrors.push('thieu dia chi')
        if (!gioiTinh) rowErrors.push('gioi tinh khong hop le')
        if (!ngaySinh) rowErrors.push('thieu ngay sinh')
        else if (!isValidDateTimeValue(ngaySinh)) rowErrors.push(`ngay sinh "${ngaySinh}" khong hop le`)
        else if (isFutureDateTimeValue(ngaySinh)) rowErrors.push('ngay sinh khong duoc lon hon hien tai')
        if (!ngayCap) rowErrors.push('thieu ngay cap CCCD')
        else if (!isValidDateTimeValue(ngayCap)) rowErrors.push(`ngay cap "${ngayCap}" khong hop le`)
        else if (isFutureDateTimeValue(ngayCap)) rowErrors.push('ngay cap CCCD khong duoc lon hon hien tai')

        const lookupChecks: Array<[number, Set<number>, string]> = [
          [payload.danTocId, lookupIdSets.danTocId, 'danTocId'],
          [payload.phongBanId, lookupIdSets.phongBanId, 'phongBanId'],
          [payload.chucVuId, lookupIdSets.chucVuId, 'chucVuId'],
          [payload.bangCapId, lookupIdSets.bangCapId, 'bangCapId'],
          [payload.chuyenMonId, lookupIdSets.chuyenMonId, 'chuyenMonId'],
          [payload.trinhDoId, lookupIdSets.trinhDoId, 'trinhDoId'],
          [payload.quocTichId, lookupIdSets.quocTichId, 'quocTichId'],
          [payload.tonGiaoId, lookupIdSets.tonGiaoId, 'tonGiaoId'],
        ]
        for (const [value, idSet, label] of lookupChecks) {
          if (!value || !idSet.has(value)) {
            rowErrors.push(`${label} ${value || '(trong)'} khong ton tai`)
          }
        }

        if (maNv) {
          if (existingEmployeeCodes.has(maNv)) rowErrors.push(`ma nhan vien "${maNv}" da ton tai`)
          else if (seenEmployeeCodes.has(maNv)) rowErrors.push(`ma nhan vien "${maNv}" bi trung trong file import`)
        }
        if (email) {
          if (existingEmails.has(email)) rowErrors.push(`email "${email}" da ton tai`)
          else if (seenEmails.has(email)) rowErrors.push(`email "${email}" bi trung trong file import`)
        }
        if (sdt) {
          if (existingPhones.has(sdt)) rowErrors.push(`so dien thoai "${sdt}" da ton tai`)
          else if (seenPhones.has(sdt)) rowErrors.push(`so dien thoai "${sdt}" bi trung trong file import`)
        }
        if (cccd) {
          if (existingCccds.has(cccd)) rowErrors.push(`CCCD "${cccd}" da ton tai`)
          else if (seenCccds.has(cccd)) rowErrors.push(`CCCD "${cccd}" bi trung trong file import`)
        }

        if (rowErrors.length > 0) {
          errors.push(`Dong ${rowNumber}: ${rowErrors.join(', ')}`)
          continue
        }

        if (maNv) seenEmployeeCodes.add(maNv)
        seenEmails.add(email)
        seenPhones.add(sdt)
        seenCccds.add(cccd)
        drafts.push({ rowNumber, payload })
      }

      let success = 0
      for (const draft of drafts) {
        const payload = { ...draft.payload }
        if (!payload.maNv) {
          payload.maNv = await getNextEmployeeCode()
        }
        try {
          await createEmployee(payload)
          success += 1
        } catch (e: any) {
          const msg = String(e?.response?.data?.message ?? e?.message ?? 'khong tao duoc nhan vien')
          errors.push(`Dong ${draft.rowNumber}: ${msg}`)
        }
      }

      if (errors.length > 0) {
        setError(errors.slice(0, 8).join('\n'))
        toast.info('Dong loi dau tien', errors[0])
      }
      if (success > 0) {
        toast.success('Import hoan tat', `Da them ${success} nhan vien.${errors.length ? ` Bo qua ${errors.length} dong loi.` : ''}`)
      } else if (errors.length > 0) {
        toast.error('Import that bai', `Co ${errors.length} dong loi. Kiem tra chi tiet tren man hinh.`)
      } else {
        toast.info('Thong bao', 'Khong co dong hop le de import.')
      }
      await load()
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Khong doc duoc file Excel')
      setError(msg)
      toast.error('Import that bai', msg)
    } finally {
      setLoading(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  void onImportFileLegacy

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Nhân viên</div>
          <div className="muted" style={{ marginTop: 6 }}>Quản lý danh sách nhân viên.</div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <input ref={importInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={(e) => void onImportFile(e.target.files?.[0])} />
          <button className="btn" onClick={downloadImportTemplate}>Tải mẫu</button>
          <button className="btn" onClick={() => importInputRef.current?.click()} disabled={loading}>Import Excel</button>
          <button className="btn" onClick={() => void exportAllRows()}>Xuất Excel</button>
          <button className="btn" onClick={load} disabled={loading}>{loading ? 'Đang tải...' : 'Tải lại'}</button>
          <button className="btn btnPrimary" onClick={() => void startCreate()}>Thêm nhân viên</button>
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

        <div className="filterGrid" style={{ marginTop: 12 }}>
          <Combobox
            items={lookups.phongban}
            valueId={filterPhongBanId ? Number(filterPhongBanId) : null}
            onChange={(v) => {
              setFilterPhongBanId(v ? String(v) : '')
              setPage(0)
            }}
            placeholder="Lọc theo phòng ban..."
            emptyText="Không tìm thấy phòng ban"
          />
          <Combobox
            items={lookups.chucvu}
            valueId={filterChucVuId ? Number(filterChucVuId) : null}
            onChange={(v) => {
              setFilterChucVuId(v ? String(v) : '')
              setPage(0)
            }}
            placeholder="Lọc theo chức vụ..."
            emptyText="Không tìm thấy chức vụ"
          />
          <select
            className="input"
            value={filterGioiTinh}
            onChange={(event) => {
              setFilterGioiTinh(event.target.value)
              setPage(0)
            }}
          >
            <option value="">Tất cả giới tính</option>
            <option value="Nam">Nam</option>
            <option value="Nữ">Nữ</option>
          </select>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setKeyword('')
              setFilterPhongBanId('')
              setFilterChucVuId('')
              setFilterGioiTinh('')
              setPage(0)
            }}
          >
            Xóa lọc
          </button>
        </div>

        {error ? <div className="muted" style={{ marginTop: 12, color: 'rgba(251,113,133,0.95)' }}>{error}</div> : null}

        <div style={{ marginTop: 12, overflow: 'auto' }}>
          <table className="table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup>
              <col style={{ width: '11%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '17%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '20%' }} />
            </colgroup>
            <thead>
              <tr><th>Mã NV</th><th>Tên</th><th>Email</th><th>SĐT</th><th>PB</th><th>CV</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {data.content.length === 0 ? (
                <tr><td colSpan={7} className="muted">Không có dữ liệu</td></tr>
              ) : (
                data.content.map((e) => (
                  <tr key={e.id}>
                    <td title={e.maNv}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {e.maNv}
                      </span>
                    </td>
                    <td style={{ fontWeight: 800 }}>
                      <span
                        onClick={() => void viewHistory(e)}
                        style={{
                          color: 'var(--primary)',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                          display: 'inline-block',
                          maxWidth: '100%',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          verticalAlign: 'bottom',
                        }}
                        title={e.tenNv}
                      >
                        {e.tenNv}
                      </span>
                    </td>
                    <td title={e.email}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {e.email}
                      </span>
                    </td>
                    <td>{e.sdt}</td>
                    <td title={String(phongBanNameById.get(e.phongBanId) ?? e.phongBanId)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {phongBanNameById.get(e.phongBanId) ?? e.phongBanId}
                      </span>
                    </td>
                    <td title={String(chucVuNameById.get(e.chucVuId) ?? e.chucVuId)}>
                      <span style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>
                        {chucVuNameById.get(e.chucVuId) ?? e.chucVuId}
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => navigate(`/hrm/employees/${e.id}`)}>Chi tiết</button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => void startEdit(e)}>Sửa</button>
                        <button className="btn" style={{ padding: '8px 10px', fontSize: 12 }} onClick={() => void onDelete(e.id)}>Xóa</button>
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
              <button className="btn" onClick={() => setHistoryOpen(false)}>Đóng</button>
              <div style={{ fontWeight: 900, fontSize: 20 }}>Qua trinh cong tac: {viewingEmployee.tenNv}</div>
            </div>
            <div style={{ maxHeight: '70vh', overflow: 'auto' }}>
              {historyLoading ? (
                <div className="muted" style={{ padding: 20 }}>Đang tải dữ liệu...</div>
              ) : (
                <table className="table">
                  <thead><tr><th>Thoi gian</th><th>Chức vụ</th><th>Phòng ban</th><th>Dia diem</th><th>Mo ta</th></tr></thead>
                  <tbody>
                    {historyData.length === 0 ? (
                      <tr><td colSpan={5} className="muted">Chưa có dữ liệu quá trình công tác</td></tr>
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
              <div style={{ fontWeight: 900, fontSize: 18 }}>{editing ? 'Cập nhật nhân viên' : 'Thêm nhân viên'}</div>
              <div className="row" style={{ gap: 10 }}>
                <button className="btn" onClick={() => setOpen(false)} disabled={saving}>Đóng</button>
                <button className="btn btnPrimary" onClick={() => void onSave()} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </div>

            <div className="modalBody stack12">

            {!editing ? (
              <div className="card" style={{ marginBottom: 14, padding: 14, borderRadius: 18, background: 'rgba(110, 231, 255, 0.05)', borderColor: 'rgba(110, 231, 255, 0.16)' }}>
                <div className="stack12">
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>AI đọc hồ sơ nhân viên</div>
                    <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>
                      Tải ảnh hồ sơ hoặc dán nội dung văn bản, hệ thống sẽ trích xuất dữ liệu để bạn kiểm tra trước khi thêm nhân viên.
                    </div>
                  </div>
                  <div className="stack8">
                    <label className="muted" style={{ fontSize: 13 }}>Nội dung văn bản</label>
                    <textarea
                      className="input"
                      rows={5}
                      value={aiSourceText}
                      onChange={(e) => setAiSourceText(e.target.value)}
                      placeholder="Dán nội dung CV, sơ yếu lý lịch hoặc thông tin hồ sơ tại đây..."
                    />
                  </div>
                  <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      ref={aiFileInputRef}
                      type="file"
                      accept="image/*,.pdf,.txt,.csv,.md"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        setAiSourceFile(e.target.files?.[0] ?? null)
                        setAiPreview(null)
                      }}
                    />
                    <button className="btn" type="button" onClick={() => aiFileInputRef.current?.click()} disabled={aiPreviewLoading}>
                      {aiSourceFile ? 'Đổi tệp/ảnh' : 'Chọn ảnh hoặc tệp'}
                    </button>
                    {aiSourceFile ? <div className="muted" style={{ fontSize: 13 }}>Đã chọn: {aiSourceFile.name}</div> : null}
                    <button className="btn btnPrimary" type="button" onClick={() => void onAiPreview()} disabled={aiPreviewLoading}>
                      {aiPreviewLoading ? 'Đang phân tích...' : 'Phân tích hồ sơ'}
                    </button>
                  </div>
                  {aiSourceFile && aiSourcePreviewUrl ? (
                    <div className="stack8">
                      <div style={{ fontWeight: 800, fontSize: 13 }}>Xem trước tệp đã chọn</div>
                      {aiSourceFile.type.startsWith('image/') ? (
                        <img
                          src={aiSourcePreviewUrl}
                          alt={aiSourceFile.name}
                          style={{
                            maxWidth: '100%',
                            maxHeight: 280,
                            objectFit: 'contain',
                            borderRadius: 14,
                            border: '1px solid rgba(255,255,255,0.10)',
                            background: 'rgba(255,255,255,0.03)',
                          }}
                        />
                      ) : aiSourceFile.type === 'application/pdf' || aiSourceFile.name.toLowerCase().endsWith('.pdf') ? (
                        <iframe
                          src={aiSourcePreviewUrl}
                          title={aiSourceFile.name}
                          style={{
                            width: '100%',
                            height: 320,
                            border: '1px solid rgba(255,255,255,0.10)',
                            borderRadius: 14,
                            background: 'rgba(255,255,255,0.03)',
                          }}
                        />
                      ) : (
                        <div className="muted" style={{ fontSize: 13 }}>
                          Tệp đã chọn: {aiSourceFile.name}. Loại tệp này không có preview trực quan, nhưng vẫn có thể phân tích nếu được hỗ trợ.
                        </div>
                      )}
                    </div>
                  ) : null}
                  {aiPreview ? (
                    <div className="stack8" style={{ padding: 12, borderRadius: 14, border: '1px solid rgba(255,255,255,0.10)', background: 'rgba(255,255,255,0.03)' }}>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <span className="pill" style={{ background: aiPreview.aiUsed ? 'rgba(34,197,94,0.16)' : 'rgba(251,191,36,0.16)' }}>
                          {aiPreview.aiUsed ? 'AI đã phân tích' : 'Fallback cơ bản'}
                        </span>
                        <span className="pill" style={{ background: 'rgba(255,255,255,0.08)' }}>Nguồn: {aiPreview.sourceType}</span>
                        <span className="pill" style={{ background: 'rgba(110,231,255,0.12)' }}>
                          Đã đọc: {aiPreview.extractedFields?.length ?? 0} trường
                        </span>
                      </div>
                      {aiPreview.providerMessage ? <div className="muted" style={{ fontSize: 13 }}>{aiPreview.providerMessage}</div> : null}
                      {aiPreview.extractedFields?.length ? (
                        <div className="stack8">
                          <div style={{ fontWeight: 800, fontSize: 13 }}>Trường đã nhận diện</div>
                          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                            {aiPreview.extractedFields.map((fieldKey) => (
                              <span key={fieldKey} className="pill" style={{ background: 'rgba(34,197,94,0.14)' }}>
                                {PREVIEW_FIELD_LABELS[fieldKey] ?? fieldKey}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {aiPreview.missingFields?.length ? (
                        <div className="stack8">
                          <div style={{ fontWeight: 800, fontSize: 13 }}>Trường còn thiếu</div>
                          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                            {aiPreview.missingFields.slice(0, 8).map((fieldKey) => (
                              <span key={fieldKey} className="pill" style={{ background: 'rgba(251,191,36,0.14)' }}>
                                {PREVIEW_FIELD_LABELS[fieldKey] ?? fieldKey}
                              </span>
                            ))}
                            {aiPreview.missingFields.length > 8 ? (
                              <span className="pill" style={{ background: 'rgba(255,255,255,0.08)' }}>
                                +{aiPreview.missingFields.length - 8} trường
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                      {aiPreview.resolvedLabels && Object.keys(aiPreview.resolvedLabels).length ? (
                        <div className="stack8">
                          <div style={{ fontWeight: 800, fontSize: 13 }}>Danh mục đã map</div>
                          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                            {Object.entries(aiPreview.resolvedLabels).map(([key, value]) => (
                              <span key={key} className="pill" style={{ background: 'rgba(167,139,250,0.14)' }}>
                                {(PREVIEW_FIELD_LABELS[`${key}Id`] ?? PREVIEW_FIELD_LABELS[key] ?? key)}: {value}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {aiPreview.warnings.length ? (
                        <div className="stack8">
                          <div style={{ fontWeight: 800, fontSize: 13 }}>Cần kiểm tra</div>
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {aiPreview.warnings.map((warning, index) => (
                              <li key={`${warning}-${index}`} className="muted" style={{ lineHeight: 1.45 }}>
                                {warning}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: 13 }}>Không có cảnh báo lớn. Bạn vẫn nên rà soát lại form trước khi lưu.</div>
                      )}
                      {aiPreview.sourcePreview ? (
                        <details>
                          <summary style={{ cursor: 'pointer', fontWeight: 800, fontSize: 13 }}>Xem nội dung nguồn đã đọc</summary>
                          <pre style={{ margin: '10px 0 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'inherit', fontSize: 13, lineHeight: 1.5 }}>
                            {aiPreview.sourcePreview}
                          </pre>
                        </details>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {error ? <div className="muted" style={{ marginBottom: 12, color: 'rgba(251,113,133,0.95)' }}>{error}</div> : null}

            <div className="row" style={{ alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}>
              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Mã NV</label><input className="input" value={form.maNv} disabled readOnly /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Tên NV</label><input className="input" value={form.tenNv} onChange={(e) => setForm((s) => ({ ...s, tenNv: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Email</label><input className="input" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>SĐT</label><input className="input" value={form.sdt} onChange={(e) => setForm((s) => ({ ...s, sdt: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>CCCD</label><input className="input" value={form.cccd} onChange={(e) => setForm((s) => ({ ...s, cccd: e.target.value }))} /></div>
              </div>

              <div className="stack12" style={{ flex: '1 1 360px' }}>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Ngày sinh</label><input className="input" type="date" value={toDateInput(form.ngaySinh)} onChange={(e) => setForm((s) => ({ ...s, ngaySinh: e.target.value }))} /></div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Giới tính</label><select className="input" value={form.gioiTinh} onChange={(e) => setForm((s) => ({ ...s, gioiTinh: e.target.value }))}><option value="Nam">Nam</option><option value="Nữ">Nữ</option></select></div>
                </div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Nơi sinh</label><input className="input" value={form.noiSinh} onChange={(e) => setForm((s) => ({ ...s, noiSinh: e.target.value }))} /></div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Địa chỉ</label><input className="input" value={form.diaChi} onChange={(e) => setForm((s) => ({ ...s, diaChi: e.target.value }))} /></div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Phòng ban</label>{lookups.phongban.length ? <Combobox items={lookups.phongban} valueId={form.phongBanId || null} onChange={(v) => setForm((s) => ({ ...s, phongBanId: v ?? 0 }))} placeholder="Gõ tên phòng ban..." emptyText="Không tìm thấy phòng ban" /> : <input className="input" type="number" value={form.phongBanId} onChange={(e) => setForm((s) => ({ ...s, phongBanId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Chức vụ</label>{lookups.chucvu.length ? <Combobox items={lookups.chucvu} valueId={form.chucVuId || null} onChange={(v) => setForm((s) => ({ ...s, chucVuId: v ?? 0 }))} placeholder="Gõ tên chức vụ..." emptyText="Không tìm thấy chức vụ" /> : <input className="input" type="number" value={form.chucVuId} onChange={(e) => setForm((s) => ({ ...s, chucVuId: Number(e.target.value) }))} />}</div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Ngày cấp CCCD</label><input className="input" type="date" value={toDateInput(form.ngayCap)} onChange={(e) => setForm((s) => ({ ...s, ngayCap: e.target.value }))} /></div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Nơi cấp</label><input className="input" value={form.noiCap} onChange={(e) => setForm((s) => ({ ...s, noiCap: e.target.value }))} /></div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Dân tộc</label>{lookups.dantoc.length ? <Combobox items={lookups.dantoc} valueId={form.danTocId || null} onChange={(v) => setForm((s) => ({ ...s, danTocId: v ?? 0 }))} placeholder="Gõ tên dân tộc..." emptyText="Không tìm thấy dân tộc" /> : <input className="input" type="number" value={form.danTocId} onChange={(e) => setForm((s) => ({ ...s, danTocId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Trình độ</label>{lookups.trinhdo.length ? <Combobox items={lookups.trinhdo} valueId={form.trinhDoId || null} onChange={(v) => setForm((s) => ({ ...s, trinhDoId: v ?? 0 }))} placeholder="Gõ tên trình độ..." emptyText="Không tìm thấy trình độ" /> : <input className="input" type="number" value={form.trinhDoId} onChange={(e) => setForm((s) => ({ ...s, trinhDoId: Number(e.target.value) }))} />}</div>
                </div>

                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Chuyên môn</label>{lookups.chuyenmon.length ? <Combobox items={lookups.chuyenmon} valueId={form.chuyenMonId || null} onChange={(v) => setForm((s) => ({ ...s, chuyenMonId: v ?? 0 }))} placeholder="Gõ tên chuyên môn..." emptyText="Không tìm thấy chuyên môn" /> : <input className="input" type="number" value={form.chuyenMonId} onChange={(e) => setForm((s) => ({ ...s, chuyenMonId: Number(e.target.value) }))} />}</div>
                  <div className="stack8" style={{ flex: '1 1 180px' }}><label className="muted" style={{ fontSize: 13 }}>Quốc tịch</label>{lookups.quoctich.length ? <Combobox items={lookups.quoctich} valueId={form.quocTichId || null} onChange={(v) => setForm((s) => ({ ...s, quocTichId: v ?? 0 }))} placeholder="Gõ tên quốc tịch..." emptyText="Không tìm thấy quốc tịch" /> : <input className="input" type="number" value={form.quocTichId} onChange={(e) => setForm((s) => ({ ...s, quocTichId: Number(e.target.value) }))} />}</div>
                </div>
                <div className="stack8"><label className="muted" style={{ fontSize: 13 }}>Tôn giáo</label>{lookups.tongiao.length ? <Combobox items={lookups.tongiao} valueId={form.tonGiaoId || null} onChange={(v) => setForm((s) => ({ ...s, tonGiaoId: v ?? 0 }))} placeholder="Gõ tên tôn giáo..." emptyText="Không tìm thấy tôn giáo" /> : <input className="input" type="number" value={form.tonGiaoId} onChange={(e) => setForm((s) => ({ ...s, tonGiaoId: Number(e.target.value) }))} />}</div>
              </div>
            </div>

            {/* Only this section is new: multi-degree list below old fields */}
            <div className="stack8" style={{ marginTop: 14 }}>
              <label className="muted" style={{ fontSize: 13 }}>Bằng cấp (có thể thêm nhiều)</label>
              <div className="muted" style={{ fontSize: 12 }}>Mỗi dòng là một bằng cấp. Chọn "Chính" cho bằng cấp đại diện.</div>
              {degreeRows.map((row, idx) => (
                <div key={`${row.id ?? 'new'}-${idx}`} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 240px' }}>
                    {lookups.bangcap.length ? (
                      <Combobox
                        items={lookups.bangcap}
                        valueId={row.bangCapId || null}
                        onChange={(v) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, bangCapId: v ?? 0 } : r)))}
                        placeholder="Gõ tên bằng cấp..."
                        emptyText="Không tìm thấy bằng cấp"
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
                  <input className="input" style={{ width: 180 }} placeholder="Chuyên ngành" value={row.chuyenNganh ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, chuyenNganh: e.target.value } : r)))} />
                  <input className="input" style={{ width: 170 }} placeholder="Nơi đào tạo" value={row.noiDaoTao ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, noiDaoTao: e.target.value } : r)))} />
                  <input className="input" style={{ width: 110 }} placeholder="Năm TN" value={row.namTotNghiep ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, namTotNghiep: e.target.value ? Number(e.target.value) : null } : r)))} />
                  <input className="input" style={{ width: 120 }} placeholder="Xếp loại" value={row.xepLoai ?? ''} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => (i === idx ? { ...r, xepLoai: e.target.value } : r)))} />
                  <label className="row" style={{ gap: 6 }}>
                    <input type="checkbox" checked={Boolean(row.laBangCapChinh)} onChange={(e) => setDegreeRows((prev) => prev.map((r, i) => ({ ...r, laBangCapChinh: i === idx ? e.target.checked : false })))} />
                    Chinh
                  </label>
                  <button className="btn" type="button" onClick={() => setDegreeRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)))}>Xóa</button>
                </div>
              ))}
              <div>
                <button className="btn" type="button" onClick={() => setDegreeRows((prev) => [...prev, { bangCapId: lookups.bangcap[0]?.id ?? 1, laBangCapChinh: false }])}>
                  + Thêm bằng cấp
                </button>
              </div>
            </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

