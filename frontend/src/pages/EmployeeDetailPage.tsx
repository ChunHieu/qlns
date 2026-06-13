import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getEmployee, listEmployeeDegrees, type Employee, type EmployeeDegree } from '../lib/employeesApi'
import { listContracts, type Contract } from '../lib/contractsApi'
import { listPayroll, type Payroll } from '../lib/payrollApi'
import { listWorkTime, type WorkTime } from '../lib/workTimeApi'
import { listBusinessTrips, type BusinessTrip } from '../lib/businessTripsApi'
import { listWorkHistory, type WorkHistory } from '../lib/workHistoryApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { getContractStatusLabel, getEmployeeStatusLabel } from '../lib/statusLabels'
import { useToast } from '../components/toast'

function formatDate(value?: string | null): string {
  if (!value) return 'Chưa có'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

function formatMoney(value?: number | null): string {
  return `${(value ?? 0).toLocaleString('vi-VN')} đ`
}

function valueOrDash(value?: string | number | null): string {
  if (value === null || value === undefined || value === '') return 'Chưa có'
  return String(value)
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="row spaceBetween" style={{ gap: 12, alignItems: 'flex-start' }}>
      <div>
        <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>{title}</h2>
        {subtitle ? <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{subtitle}</div> : null}
      </div>
    </div>
  )
}

export function EmployeeDetailPage() {
  const { id } = useParams()
  const employeeId = Number(id)
  const navigate = useNavigate()
  const toast = useToast()

  const [employee, setEmployee] = useState<Employee | null>(null)
  const [degrees, setDegrees] = useState<EmployeeDegree[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [payroll, setPayroll] = useState<Payroll[]>([])
  const [workTime, setWorkTime] = useState<WorkTime[]>([])
  const [trips, setTrips] = useState<BusinessTrip[]>([])
  const [history, setHistory] = useState<WorkHistory[]>([])
  const [loading, setLoading] = useState(false)
  const [lookups, setLookups] = useState<Record<string, LookupItem[]>>({})
  const [loadedAt, setLoadedAt] = useState(0)

  const lookupName = useCallback(
    (type: string, lookupId?: number | null) => {
      if (!lookupId) return 'Chưa có'
      return lookups[type]?.find((item) => item.id === lookupId)?.name ?? String(lookupId)
    },
    [lookups],
  )

  const latestPayroll = useMemo(() => payroll[0] ?? null, [payroll])
  const activeContract = useMemo(() => {
    return contracts.find((contract) => new Date(contract.ngayKetThuc).getTime() >= loadedAt) ?? contracts[0] ?? null
  }, [contracts, loadedAt])
  const currentWorkTime = useMemo(() => workTime[0] ?? null, [workTime])

  const load = useCallback(async () => {
    if (!Number.isFinite(employeeId)) return
    setLoading(true)
    try {
      const [emp, degreeRows, contractPage, payrollPage, workTimePage, tripPage, historyPage, lookupRows] = await Promise.all([
        getEmployee(employeeId),
        listEmployeeDegrees(employeeId).catch(() => []),
        listContracts({ employeeId, page: 0, size: 20 }),
        listPayroll({ employeeId, page: 0, size: 20 }),
        listWorkTime({ employeeId, page: 0, size: 20 }),
        listBusinessTrips({ employeeId, page: 0, size: 20 }),
        listWorkHistory({ employeeId, page: 0, size: 20 }),
        Promise.all([
          getLookup('phongban'),
          getLookup('chucvu'),
          getLookup('bangcap'),
          getLookup('chuyenmon'),
          getLookup('trinhdo'),
          getLookup('dantoc'),
          getLookup('quoctich'),
          getLookup('tongiao'),
        ]),
      ])
      setEmployee(emp)
      setDegrees(degreeRows)
      setContracts(contractPage.content)
      setPayroll(payrollPage.content)
      setWorkTime(workTimePage.content)
      setTrips(tripPage.content)
      setHistory(historyPage.content)
      setLookups({
        phongban: lookupRows[0],
        chucvu: lookupRows[1],
        bangcap: lookupRows[2],
        chuyenmon: lookupRows[3],
        trinhdo: lookupRows[4],
        dantoc: lookupRows[5],
        quoctich: lookupRows[6],
        tongiao: lookupRows[7],
      })
      setLoadedAt(Date.now())
    } catch (e: any) {
      toast.error('Không tải được hồ sơ', String(e?.response?.data?.message ?? e?.message ?? 'Vui lòng thử lại.'))
    } finally {
      setLoading(false)
    }
  }, [employeeId, toast])

  useEffect(() => {
    void load()
  }, [load])

  if (!Number.isFinite(employeeId)) {
    return <div className="card" style={{ padding: 20 }}>Mã nhân viên không hợp lệ.</div>
  }

  return (
    <div className="stack16">
      <div className="row spaceBetween" style={{ gap: 12, flexWrap: 'wrap' }}>
        <div>
          <button className="btn" type="button" onClick={() => navigate('/hrm/employees')} style={{ marginBottom: 12 }}>
            Quay lại danh sách
          </button>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.2 }}>
            {employee?.tenNv ?? 'Hồ sơ nhân viên'}
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            {employee ? `${employee.maNv} · #${employee.id}` : 'Đang tải dữ liệu hồ sơ...'}
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" type="button" onClick={load} disabled={loading}>
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
          <button className="btn btnPrimary" type="button" onClick={() => navigate('/hrm/employees')}>
            Sửa tại danh sách
          </button>
        </div>
      </div>

      <div className="statsGrid">
        <div className="glowCard">
          <div className="statValueLarge">{lookupName('phongban', employee?.phongBanId)}</div>
          <div className="statLabelSub">Phòng ban</div>
        </div>
        <div className="glowCard">
          <div className="statValueLarge">{lookupName('chucvu', employee?.chucVuId)}</div>
          <div className="statLabelSub">Chức vụ</div>
        </div>
        <div className="glowCard">
          <div className="statValueLarge">{activeContract ? formatDate(activeContract.ngayKetThuc) : 'Chưa có'}</div>
          <div className="statLabelSub">Hợp đồng gần nhất</div>
        </div>
        <div className="glowCard">
          <div className="statValueLarge">{latestPayroll ? formatMoney(latestPayroll.tongThuNhap) : 'Chưa có'}</div>
          <div className="statLabelSub">Lương gần nhất</div>
        </div>
      </div>

      <div className="dashboardLayout">
        <div className="stack16">
          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Thông tin cá nhân" subtitle="Thông tin định danh và liên hệ của nhân viên." />
            <div className="detailGrid" style={{ marginTop: 16 }}>
              <div><span className="muted">Ngày sinh</span><strong>{formatDate(employee?.ngaySinh)}</strong></div>
              <div><span className="muted">Giới tính</span><strong>{valueOrDash(employee?.gioiTinh)}</strong></div>
              <div><span className="muted">Email</span><strong>{valueOrDash(employee?.email)}</strong></div>
              <div><span className="muted">Số điện thoại</span><strong>{valueOrDash(employee?.sdt)}</strong></div>
              <div><span className="muted">CCCD</span><strong>{valueOrDash(employee?.cccd)}</strong></div>
              <div><span className="muted">Ngày cấp</span><strong>{formatDate(employee?.ngayCap)}</strong></div>
              <div><span className="muted">Nơi cấp</span><strong>{valueOrDash(employee?.noiCap)}</strong></div>
              <div><span className="muted">Nơi sinh</span><strong>{valueOrDash(employee?.noiSinh)}</strong></div>
              <div><span className="muted">Địa chỉ</span><strong>{valueOrDash(employee?.diaChi)}</strong></div>
              <div><span className="muted">Dân tộc</span><strong>{lookupName('dantoc', employee?.danTocId)}</strong></div>
              <div><span className="muted">Quốc tịch</span><strong>{lookupName('quoctich', employee?.quocTichId)}</strong></div>
              <div><span className="muted">Tôn giáo</span><strong>{lookupName('tongiao', employee?.tonGiaoId)}</strong></div>
              <div><span className="muted">Trạng thái hồ sơ</span><strong>{getEmployeeStatusLabel(employee?.trangThai)}</strong></div>
              <div><span className="muted">Người tạo</span><strong>{employee?.createdByUserId ? `User #${employee.createdByUserId}` : 'Chưa có'}</strong></div>
              <div><span className="muted">Thời điểm tạo</span><strong>{formatDate(employee?.createdAt)}</strong></div>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Bằng cấp" />
            <div style={{ marginTop: 12, overflow: 'auto' }}>
              <table className="table">
                <thead><tr><th>Bằng cấp</th><th>Chuyên ngành</th><th>Nơi đào tạo</th><th>Năm TN</th><th>Xếp loại</th><th>Chính</th></tr></thead>
                <tbody>
                  {degrees.length === 0 ? (
                    <tr><td colSpan={6} className="muted">Chưa có dữ liệu bằng cấp.</td></tr>
                  ) : degrees.map((row) => (
                    <tr key={row.id}>
                      <td>{lookupName('bangcap', row.bangCapId)}</td>
                      <td>{valueOrDash(row.chuyenNganh)}</td>
                      <td>{valueOrDash(row.noiDaoTao)}</td>
                      <td>{valueOrDash(row.namTotNghiep)}</td>
                      <td>{valueOrDash(row.xepLoai)}</td>
                      <td>{row.laBangCapChinh ? 'Có' : 'Không'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Quá trình công tác" />
            <div style={{ marginTop: 12, overflow: 'auto' }}>
              <table className="table">
                <thead><tr><th>Từ ngày</th><th>Đến ngày</th><th>Phòng ban</th><th>Chức vụ</th><th>Địa điểm</th><th>Mô tả</th></tr></thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr><td colSpan={6} className="muted">Chưa có quá trình công tác.</td></tr>
                  ) : history.map((row) => (
                    <tr key={row.id}>
                      <td>{formatDate(row.tuNgay)}</td>
                      <td>{formatDate(row.denNgay)}</td>
                      <td>{lookupName('phongban', row.phongBanId)}</td>
                      <td>{lookupName('chucvu', row.chucVuId)}</td>
                      <td>{valueOrDash(row.diaDiem)}</td>
                      <td>{valueOrDash(row.moTa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="stack16">
          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Lương và ngày công" />
            <div className="stack12" style={{ marginTop: 16 }}>
              <div className="row spaceBetween"><span className="muted">Thu nhập gần nhất</span><strong>{latestPayroll ? formatMoney(latestPayroll.tongThuNhap) : 'Chưa có'}</strong></div>
              <div className="row spaceBetween"><span className="muted">Ngày thanh toán</span><strong>{formatDate(latestPayroll?.ngayThanhToan)}</strong></div>
              <div className="row spaceBetween"><span className="muted">Phương thức</span><strong>{valueOrDash(latestPayroll?.phuongThucThanhToan)}</strong></div>
              <div className="row spaceBetween"><span className="muted">Ngày công tính lương</span><strong>{currentWorkTime?.soNgayCongTinhLuong ?? 'Chưa có'}</strong></div>
              <div className="row spaceBetween"><span className="muted">Kỳ công</span><strong>{valueOrDash(currentWorkTime?.thangNam)}</strong></div>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Hợp đồng" />
            <div className="stack12" style={{ marginTop: 16 }}>
              {contracts.length === 0 ? <div className="muted">Chưa có hợp đồng.</div> : contracts.slice(0, 5).map((contract) => (
                <div key={contract.id} className="taskItem">
                  <div>
                    <strong>{contract.maHopDong}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>{formatDate(contract.ngayVaoLam)} - {formatDate(contract.ngayKetThuc)}</div>
                  </div>
                  <span className="pill">{getContractStatusLabel(contract.trangThai)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <SectionTitle title="Công tác" />
            <div className="stack12" style={{ marginTop: 16 }}>
              {trips.length === 0 ? <div className="muted">Chưa có lịch công tác.</div> : trips.slice(0, 5).map((trip) => (
                <div key={trip.id} className="taskItem">
                  <div>
                    <strong>{trip.diaDiem}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>{formatDate(trip.ngayBatDau)} - {formatDate(trip.ngayKetThuc)}</div>
                  </div>
                  <span className="pill">{trip.trangThai ? 'Hoàn thành' : 'Đang mở'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


