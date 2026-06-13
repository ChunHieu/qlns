import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getIdentityMe, getMyAccount, type MyAccount } from '../lib/authApi'
import { getReportsOverview, type ReportsOverview } from '../lib/reportsApi'
import { getServicesHealth, type ServiceHealth } from '../lib/healthApi'
import { getRole } from '../lib/token'
import { getMyEmployee, listMyBusinessTrips, listMyPayroll } from '../lib/selfHrmApi'
import { type BusinessTrip } from '../lib/businessTripsApi'
import { type Payroll, listPayroll } from '../lib/payrollApi'
import { getContractWorkflowOverview, type ContractWorkflowOverview } from '../lib/contractsApi'
import { type Employee, listEmployees } from '../lib/employeesApi'
import { listLeaveRequests, type LeaveRequest } from '../lib/leaveRequestsApi'
import { useToast } from '../components/toast'

type MePayload = { principal?: string | number }

type DashboardAlert = {
  title: string
  description: string
  count: number
  route: string
  tone: 'danger' | 'warning' | 'info' | 'success'
}

type DashboardChecklistItem = {
  title: string
  hint: string
  ok: boolean
  route: string
}

type DashboardQuickAction = {
  title: string
  description: string
  route: string
}

function IconUsers() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
}

function IconBriefcase() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /></svg>
}

function IconFileText() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /></svg>
}

function IconWallet() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2" /><path d="M4 6v12c0 1.1.9 2 2 2h14v-4" /></svg>
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7)
}

function formatCompactNumber(value?: number | null): string {
  return Number(value ?? 0).toLocaleString('vi-VN')
}

export function DashboardPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const role = getRole()
  const isUser = role === 'USER'
  const isAdmin = role === 'ADMIN'

  const [identityMe, setIdentityMe] = useState<MePayload | null>(null)
  const [overview, setOverview] = useState<ReportsOverview | null>(null)
  const [services, setServices] = useState<ServiceHealth[]>([])
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [account, setAccount] = useState<MyAccount | null>(null)
  const [latestPayroll, setLatestPayroll] = useState<Payroll | null>(null)
  const [upcomingTrips, setUpcomingTrips] = useState<BusinessTrip[]>([])
  const [alerts, setAlerts] = useState<DashboardAlert[]>([])
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([])
  const [contractWorkflow, setContractWorkflow] = useState<ContractWorkflowOverview | null>(null)
  const [loading, setLoading] = useState(false)

  const greetingName = employee?.tenNv || String(identityMe?.principal || (isUser ? 'Nhân viên' : 'Admin'))
  const summary = overview?.summary
  const upCount = services.filter((service) => service.status === 'UP').length
  const healthScore = services.length === 0 ? 0 : Math.round((upCount / services.length) * 100)
  const healthLabel = healthScore === 100 ? 'Ổn định' : healthScore >= 50 ? 'Suy giảm' : 'Sự cố'
  const waitingEmployeeSignCount = contractWorkflow?.waitingEmployeeSignCount ?? 0
  const expiringSoonCount = contractWorkflow?.expiringSoonCount ?? 0
  const employeesWithoutContractCount = contractWorkflow?.employeesWithoutContractCount ?? 0
  const completedMissingWorkHistoryCount = contractWorkflow?.completedMissingWorkHistoryCount ?? 0
  const payrollMissingCount = alerts.find((item) => item.title === 'Chưa có bảng lương tháng này')?.count ?? 0

  const quickActions = useMemo<DashboardQuickAction[]>(
    () =>
      isAdmin
        ? [
            { title: 'Tạo nhân viên', description: 'Mở danh sách nhân sự để thêm hồ sơ mới', route: '/hrm/employees' },
            { title: 'Tạo hợp đồng', description: 'Khởi tạo hợp đồng hoặc gia hạn theo nhân viên', route: '/hrm/contracts' },
            { title: 'Lập bảng lương', description: 'Rà tháng công và chốt bảng lương', route: '/hrm/payroll' },
            { title: 'Rà quá trình công tác', description: 'Kiểm tra đồng bộ hợp đồng và công tác', route: '/hrm/work-history?focus=missing-contract-sync' },
          ]
        : [
            { title: 'Duyệt đơn', description: 'Xử lý các đơn nghỉ phép đang chờ', route: '/hrm/leave-requests?focus=pending-approval' },
            { title: 'Xử lý hợp đồng', description: 'Theo dõi hợp đồng đã gửi nhân viên ký', route: '/hrm/contracts?status=SENT_TO_EMPLOYEE&focus=waiting-sign' },
            { title: 'Kiểm tra thời gian làm việc', description: 'Rà dữ liệu tháng công hiện tại', route: '/hrm/work-time' },
            { title: 'Theo dõi lịch công tác', description: 'Xem các đợt công tác đang mở', route: '/hrm/business-trips' },
          ],
    [isAdmin],
  )

  const checklistItems = useMemo<DashboardChecklistItem[]>(
    () => [
      {
        title: 'Hợp đồng chờ ký',
        hint: waitingEmployeeSignCount > 0 ? `${waitingEmployeeSignCount} hợp đồng đang chờ nhân viên ký` : 'Không còn hợp đồng chờ ký',
        ok: waitingEmployeeSignCount === 0,
        route: '/hrm/contracts?status=SENT_TO_EMPLOYEE&focus=waiting-sign',
      },
      {
        title: 'Gia hạn sắp đến hạn',
        hint: expiringSoonCount > 0 ? `${expiringSoonCount} hợp đồng cần xử lý trong 30 ngày` : 'Chưa có hợp đồng sắp hết hạn',
        ok: expiringSoonCount === 0,
        route: '/hrm/contracts?status=COMPLETED&focus=expiring-soon',
      },
      {
        title: 'Nhân viên đã có hợp đồng',
        hint: employeesWithoutContractCount > 0 ? `${employeesWithoutContractCount} nhân viên chưa có hợp đồng` : 'Tất cả nhân viên đã có hợp đồng',
        ok: employeesWithoutContractCount === 0,
        route: '/hrm/employees?focus=no-contract',
      },
      {
        title: 'Quá trình công tác đã đồng bộ',
        hint:
          completedMissingWorkHistoryCount > 0
            ? `${completedMissingWorkHistoryCount} hợp đồng hoàn thành còn thiếu quá trình công tác`
            : 'Quá trình công tác đã đồng bộ với hợp đồng',
        ok: completedMissingWorkHistoryCount === 0,
        route: '/hrm/work-history?focus=missing-contract-sync',
      },
      {
        title: 'Bảng lương tháng hiện tại',
        hint: payrollMissingCount > 0 ? `${payrollMissingCount} nhân viên chưa có bảng lương tháng này` : 'Bảng lương tháng hiện tại đã đầy đủ',
        ok: payrollMissingCount === 0,
        route: '/hrm/payroll?focus=missing-current-month',
      },
      {
        title: 'Đơn chờ duyệt',
        hint: pendingLeaves.length > 0 ? `${pendingLeaves.length} đơn đang chờ duyệt` : 'Không còn đơn chờ duyệt',
        ok: pendingLeaves.length === 0,
        route: '/hrm/leave-requests?focus=pending-approval',
      },
    ],
    [
      completedMissingWorkHistoryCount,
      employeesWithoutContractCount,
      expiringSoonCount,
      payrollMissingCount,
      pendingLeaves.length,
      waitingEmployeeSignCount,
    ],
  )

  const resourceItems = useMemo(
    () => [
      { label: 'Khen thưởng', val: summary?.khenThuong ?? 0, color: 'var(--primary)' },
      { label: 'Công tác', val: summary?.congTac ?? 0, color: 'var(--primary2)' },
      { label: 'Phụ cấp', val: summary?.phucap ?? 0, color: 'var(--ok)' },
      { label: 'Khoản trừ', val: summary?.khoantru ?? 0, color: 'var(--danger)' },
    ],
    [summary],
  )
  const maxResource = Math.max(1, ...resourceItems.map((item) => item.val))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [id, emp] = await Promise.all([getIdentityMe().catch(() => null), getMyEmployee().catch(() => null)])
      setIdentityMe(id as MePayload | null)
      setEmployee(emp)

      if (isUser) {
        const [acc, payrollPage, tripPage] = await Promise.all([
          getMyAccount(),
          listMyPayroll({ page: 0, size: 1 }),
          listMyBusinessTrips({ page: 0, size: 5, status: false }),
        ])
        setAccount(acc)
        setLatestPayroll(payrollPage.content[0] ?? null)
        setUpcomingTrips(tripPage.content)
        return
      }

      const [rep, leavePage, employeePage, payrollPage, contractWorkflowOverview] = await Promise.all([
        getReportsOverview(),
        listLeaveRequests({ status: 'PENDING', page: 0, size: 20 }),
        listEmployees({ page: 0, size: 1 }),
        listPayroll({ page: 0, size: 500 }),
        getContractWorkflowOverview({ days: 30, limit: 4 }),
      ])
      setOverview(rep)
      setPendingLeaves(leavePage.content)
      setContractWorkflow(contractWorkflowOverview)

      const payrollThisMonth = payrollPage.content.filter((row) => String(row.ngayThanhToan || '').startsWith(currentMonthKey())).length
      const missingPayroll = Math.max(0, employeePage.totalElements - payrollThisMonth)
      setAlerts([
        {
          title: 'Đơn nghỉ phép chờ duyệt',
          description: 'Cần HR hoặc quản lý xử lý để cập nhật ngày công.',
          count: leavePage.totalElements,
          route: '/hrm/leave-requests?focus=pending-approval',
          tone: leavePage.totalElements > 0 ? 'warning' : 'success',
        },
        {
          title: 'Hợp đồng chờ ký',
          description: 'Đã gửi nhưng nhân viên chưa hoàn tất ký.',
          count: contractWorkflowOverview.waitingEmployeeSignCount,
          route: '/hrm/contracts?status=SENT_TO_EMPLOYEE&focus=waiting-sign',
          tone: contractWorkflowOverview.waitingEmployeeSignCount > 0 ? 'warning' : 'success',
        },
        {
          title: 'Chưa có bảng lương tháng này',
          description: 'Nhân viên chưa có bản ghi lương của tháng hiện tại.',
          count: missingPayroll,
          route: '/hrm/payroll?focus=missing-current-month',
          tone: missingPayroll > 0 ? 'info' : 'success',
        },
        {
          title: 'Hợp đồng sắp hết hạn',
          description: 'Cần chuẩn bị gia hạn trong 30 ngày tới.',
          count: contractWorkflowOverview.expiringSoonCount,
          route: '/hrm/contracts?status=COMPLETED&focus=expiring-soon',
          tone: contractWorkflowOverview.expiringSoonCount > 0 ? 'danger' : 'success',
        },
      ])

      if (isAdmin) {
        setServices(await getServicesHealth())
      } else {
        setServices([])
      }
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được dữ liệu dashboard')
      toast.error('Tải dữ liệu thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [isAdmin, isUser, toast])

  useEffect(() => {
    void load()
  }, [load])

  if (isUser) {
    return (
      <div className="dashboardContainer">
        <div className="dashHero">
          <div className="row spaceBetween">
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Xin chào, {greetingName}!</h1>
              <p className="muted" style={{ fontSize: 16 }}>Tổng quan thông tin cá nhân và công việc của bạn.</p>
            </div>
            <button className="btn btnPrimary" onClick={() => void load()} disabled={loading} style={{ height: 48, padding: '0 24px', borderRadius: 12 }}>
              {loading ? 'Đang cập nhật...' : 'Làm mới dữ liệu'}
            </button>
          </div>
        </div>

        <div className="statsGrid">
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/profile')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(110,231,255,.1)', color: 'var(--primary)' }}><IconUsers /></div>
            <div className="statValueLarge">{employee?.maNv ?? '—'}</div>
            <div className="statLabelSub">{employee?.tenNv ?? 'Thông tin cá nhân'}</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/payroll')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(251,113,133,.1)', color: 'var(--danger)' }}><IconWallet /></div>
            <div className="statValueLarge">{Math.round((latestPayroll?.tongThuNhap ?? 0) / 1_000_000).toLocaleString('vi-VN')}</div>
            <div className="statLabelSub">Thực lĩnh gần nhất (triệu)</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/business-trips')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(34,197,94,.1)', color: 'var(--ok)' }}><IconBriefcase /></div>
            <div className="statValueLarge">{upcomingTrips.length}</div>
            <div className="statLabelSub">Lịch công tác chưa hoàn thành</div>
          </div>
          <div className="glowCard" role="button" tabIndex={0} onClick={() => navigate('/me/account')} style={{ cursor: 'pointer' }}>
            <div className="statGlow" style={{ background: 'rgba(167,139,250,.1)', color: '#a78bfa' }}><IconFileText /></div>
            <div className="statValueLarge">{account?.tenDangNhap ?? '—'}</div>
            <div className="statLabelSub">Tài khoản đăng nhập</div>
          </div>
        </div>

        <div className="dashboardLayout">
          <div className="card chartCard">
            <div className="chartHeader">
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 900 }}>Lương gần nhất</h2>
                <p className="muted" style={{ fontSize: 12 }}>Thông tin kỳ lương mới nhất của bạn</p>
              </div>
            </div>
            <div className="stack12">
              <div className="row spaceBetween"><span className="muted">Ngày thanh toán</span><strong>{formatDate(latestPayroll?.ngayThanhToan)}</strong></div>
              <div className="row spaceBetween"><span className="muted">Tổng thu nhập</span><strong>{(latestPayroll?.tongThuNhap ?? 0).toLocaleString('vi-VN')}</strong></div>
              <div className="row spaceBetween"><span className="muted">Phương thức</span><strong>{latestPayroll?.phuongThucThanhToan ?? '—'}</strong></div>
            </div>
          </div>
          <div className="stack20">
            <div className="statusCard">
              <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Lịch công tác sắp tới</h2>
              <div className="stack12">
                {upcomingTrips.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>Không có lịch công tác chưa hoàn thành.</div>
                ) : upcomingTrips.map((trip) => (
                  <div key={trip.id} className="row spaceBetween">
                    <span className="muted" style={{ fontSize: 13 }}>{trip.diaDiem}</span>
                    <strong style={{ fontSize: 13 }}>{formatDate(trip.ngayBatDau)} - {formatDate(trip.ngayKetThuc)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="card" style={{ padding: 24, borderRadius: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 900, marginBottom: 16 }}>Thông tin tài khoản</h2>
              <div className="stack12">
                <div className="row spaceBetween"><span className="muted">Username</span><strong>{account?.tenDangNhap ?? '—'}</strong></div>
                <div className="row spaceBetween"><span className="muted">Mã quyền</span><strong>{account?.quyen ?? '—'}</strong></div>
                <div className="row spaceBetween"><span className="muted">ID nhân viên</span><strong>{account?.nhanVienId ?? '—'}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboardContainer">
      <div className="dashHero">
        <div className="row spaceBetween">
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Xin chào, {greetingName}!</h1>
            <p className="muted" style={{ fontSize: 16 }}>
              Hệ thống đang vận hành với <span style={{ color: 'var(--primary)', fontWeight: 800 }}>{summary?.nhanVien ?? 0}</span> nhân sự đang được theo dõi.
            </p>
            <div className="dashboardHeroMeta">
              <span className="pill">Chờ ký: {waitingEmployeeSignCount}</span>
              <span className="pill">Sắp hết hạn: {expiringSoonCount}</span>
              <span className="pill">Thiếu bảng lương: {payrollMissingCount}</span>
            </div>
          </div>
          <div className="dashboardHeroActions">
            <button className="btn" onClick={() => navigate('/hrm/contracts?status=SENT_TO_EMPLOYEE&focus=waiting-sign')}>Xử lý hợp đồng</button>
            <button className="btn" onClick={() => navigate('/hrm/leave-requests?focus=pending-approval')}>Duyệt đơn</button>
            <button className="btn" onClick={() => navigate('/hrm/payroll?focus=missing-current-month')}>Chốt lương</button>
            <button className="btn btnPrimary" onClick={() => void load()} disabled={loading} style={{ height: 48, padding: '0 24px', borderRadius: 12 }}>
              {loading ? 'Đang cập nhật...' : 'Làm mới dữ liệu'}
            </button>
          </div>
        </div>
      </div>

      <div className="statsGrid dashboardMetricGrid">
        <div className="glowCard dashboardMetricCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/employees')} style={{ cursor: 'pointer' }}>
          <div className="statGlow" style={{ background: 'rgba(110, 231, 255, 0.1)', color: 'var(--primary)' }}><IconUsers /></div>
          <div className="statValueLarge">{summary?.nhanVien ?? 0}</div>
          <div className="statLabelSub">Tổng nhân sự</div>
          <div className="dashboardMetricMeta">Đang hoạt động theo hồ sơ hiện tại</div>
        </div>
        <div className="glowCard dashboardMetricCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/contracts?status=COMPLETED')} style={{ cursor: 'pointer' }}>
          <div className="statGlow" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--ok)' }}><IconFileText /></div>
          <div className="statValueLarge">{overview?.hopDongDangHieuLuc ?? 0}</div>
          <div className="statLabelSub">Hợp đồng hiệu lực</div>
          <div className="dashboardMetricMeta">Sẵn sàng đồng bộ công và lương</div>
        </div>
        <div className="glowCard dashboardMetricCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/payroll')} style={{ cursor: 'pointer' }}>
          <div className="statGlow" style={{ background: 'rgba(251, 113, 133, 0.1)', color: 'var(--danger)' }}><IconWallet /></div>
          <div className="statValueLarge">{Math.round((overview?.quyLuongThangNay ?? 0) / 1_000_000).toLocaleString('vi-VN')}</div>
          <div className="statLabelSub">Quỹ lương tháng này</div>
          <div className="dashboardMetricMeta">Đơn vị triệu đồng</div>
        </div>
        <div className="glowCard dashboardMetricCard" role="button" tabIndex={0} onClick={() => navigate('/hrm/departments')} style={{ cursor: 'pointer' }}>
          <div className="statGlow" style={{ background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa' }}><IconBriefcase /></div>
          <div className="statValueLarge">{summary?.phongBan ?? 0}</div>
          <div className="statLabelSub">Phòng ban</div>
          <div className="dashboardMetricMeta">Cơ cấu tổ chức đang dùng</div>
        </div>
      </div>

      <div className="dashboardExecutiveGrid">
        <div className="dashboardMainColumn">
          <div className="card dashboardExecutiveCard" style={{ padding: 20 }}>
            <div className="row spaceBetween" style={{ gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>Việc cần xử lý</h2>
                <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Mỗi thẻ dẫn đến đúng ngữ cảnh cần xử lý, không còn gom mơ hồ vào cùng một màn.</p>
              </div>
              <button className="btn" type="button" onClick={() => void load()} disabled={loading}>{loading ? 'Đang tải...' : 'Cập nhật'}</button>
            </div>
            <div className="taskGrid">
              {alerts.map((alert) => (
                <button key={alert.title} className={`taskCard ${alert.tone}`} type="button" onClick={() => navigate(alert.route)}>
                  <span className="taskCount">{alert.count}</span>
                  <span className="taskTitle">{alert.title}</span>
                  <span className="taskDescription">{alert.description}</span>
                </button>
              ))}
            </div>

            <div className="taskPreviewGrid">
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 900, margin: '16px 0 8px' }}>Nhịp workflow hợp đồng</h3>
                <div className="stack8">
                  {contractWorkflow ? (
                    <>
                      <div className="taskItem"><span>Chờ nhân viên ký</span><strong>{contractWorkflow.waitingEmployeeSignCount}</strong></div>
                      <div className="taskItem"><span>Sắp hết hạn 30 ngày</span><strong>{contractWorkflow.expiringSoonCount}</strong></div>
                      <div className="taskItem"><span>Nhân viên chưa có hợp đồng</span><strong>{contractWorkflow.employeesWithoutContractCount}</strong></div>
                      <div className="taskItem"><span>Hoàn thành nhưng thiếu công tác</span><strong>{contractWorkflow.completedMissingWorkHistoryCount}</strong></div>
                    </>
                  ) : (
                    <div className="muted">Đang tải workflow hợp đồng...</div>
                  )}
                </div>
              </div>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 900, margin: '16px 0 8px' }}>Đơn chờ duyệt</h3>
                <div className="stack8">
                  {pendingLeaves.length === 0 ? (
                    <div className="muted">Không có đơn nghỉ phép chờ duyệt.</div>
                  ) : pendingLeaves.slice(0, 4).map((request) => (
                    <div key={request.id} className="taskItem">
                      <span>{request.maDon}</span>
                      <strong>{formatDate(request.tuNgay)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {contractWorkflow ? (
              <div className="dashboardActionStrip">
                <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => navigate('/hrm/contracts?status=SENT_TO_EMPLOYEE&focus=waiting-sign')}>
                  <span>Danh sách chờ ký</span>
                  <span className="muted">{contractWorkflow.waitingEmployeeSignContracts[0]?.employeeName ?? 'Xem chi tiết'}</span>
                </button>
                <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => navigate('/hrm/contracts?status=COMPLETED&focus=expiring-soon')}>
                  <span>Danh sách sắp hết hạn</span>
                  <span className="muted">{contractWorkflow.expiringSoonContracts[0] ? formatDate(contractWorkflow.expiringSoonContracts[0].ngayKetThuc) : 'Không có'}</span>
                </button>
                <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => navigate('/hrm/employees?focus=no-contract')}>
                  <span>Nhân viên chưa có hợp đồng</span>
                  <span className="muted">{contractWorkflow.employeesWithoutContracts[0]?.employeeName ?? 'Không có'}</span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="card dashboardExecutiveCard" style={{ padding: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>Checklist vận hành tháng</h2>
              <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Nhìn nhanh trạng thái hoàn chỉnh của luồng hợp đồng, công tác, công và lương.</p>
            </div>
            <div className="dashboardChecklist">
              {checklistItems.map((item) => (
                <button key={item.title} className={`dashboardChecklistItem ${item.ok ? 'ok' : 'warn'}`} onClick={() => navigate(item.route)}>
                  <div className="dashboardChecklistDot" />
                  <div className="dashboardChecklistBody">
                    <strong>{item.title}</strong>
                    <span className="muted">{item.hint}</span>
                  </div>
                  <span className="dashboardChecklistState">{item.ok ? 'Đạt' : 'Cần xử lý'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="dashboardSidebar">
          <div className="card dashboardExecutiveCard" style={{ padding: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>Quick actions</h2>
              <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Điểm vào nhanh cho các thao tác HR dùng thường xuyên.</p>
            </div>
            <div className="dashboardQuickActions">
              {quickActions.map((action) => (
                <button key={action.title} className="btn dashboardQuickAction" onClick={() => navigate(action.route)}>
                  <strong>{action.title}</strong>
                  <span className="muted">{action.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card dashboardExecutiveCard" style={{ padding: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>Tổng quan vận hành</h2>
              <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Nhìn nhanh các điểm nghẽn chính của tháng hiện tại.</p>
            </div>
            <div className="dashboardStatusList">
              <div className="taskItem"><span>Hợp đồng chờ ký</span><strong>{formatCompactNumber(waitingEmployeeSignCount)}</strong></div>
              <div className="taskItem"><span>Nhân viên chưa có hợp đồng</span><strong>{formatCompactNumber(employeesWithoutContractCount)}</strong></div>
              <div className="taskItem"><span>Thiếu quá trình công tác</span><strong>{formatCompactNumber(completedMissingWorkHistoryCount)}</strong></div>
              <div className="taskItem"><span>Thiếu bảng lương tháng này</span><strong>{formatCompactNumber(payrollMissingCount)}</strong></div>
              <div className="taskItem"><span>Đang hiệu lực</span><strong>{overview?.hopDongDangHieuLuc ?? 0}</strong></div>
              <div className="taskItem"><span>Sắp hết hạn (30 ngày)</span><strong>{overview?.hopDongSapHetHan30Ngay ?? 0}</strong></div>
              <div className="taskItem"><span>Đã hết hạn</span><strong>{overview?.hopDongHetHan ?? 0}</strong></div>
              <div className="taskItem"><span>Bảng lương tháng này</span><strong>{overview?.banGhiLuongThangNay ?? 0}</strong></div>
            </div>
          </div>

          {isAdmin ? (
            <div className="statusCard">
              <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20 }}>Sức khỏe hệ thống</h2>
              <div className="progressCircle">
                <svg viewBox="0 0 140 140"><circle className="circleBg" cx="70" cy="70" r="65" /><circle className="circleVal" cx="70" cy="70" r="65" style={{ strokeDashoffset: 408 - (408 * healthScore) / 100 }} /></svg>
                <div className="progressLabel"><div style={{ fontSize: 28, fontWeight: 900 }}>{healthScore}%</div><div className="muted" style={{ fontSize: 10, textTransform: 'uppercase' }}>{healthLabel}</div></div>
              </div>
              <div className="stack12" style={{ marginTop: 20 }}>
                {services.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Đang kiểm tra trạng thái...</div> : services.map((service) => {
                  const ok = service.status === 'UP'
                  return (
                    <div key={service.key} className="row spaceBetween">
                      <span className="muted" style={{ fontSize: 13 }}>{service.label}</span>
                      <span className="row" style={{ gap: 6, color: ok ? 'var(--ok)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}>
                        <div className="statusIndicator" style={{ color: ok ? 'var(--ok)' : 'var(--danger)' }} />
                        {ok ? 'Mượt mà' : 'Gián đoạn'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="card dashboardExecutiveCard chartCard">
        <div className="chartHeader">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900 }}>Phân bổ tài nguyên</h2>
            <p className="muted" style={{ fontSize: 12 }}>Theo tổng số bản ghi hiện có</p>
          </div>
          <div className="pill" style={{ background: 'rgba(110, 231, 255, 0.05)' }}>Tổng quan</div>
        </div>
        <div className="barChart">
          {resourceItems.map((item) => (
            <div key={item.label} className="barItem">
              <div className="barLabelRow"><span>{item.label}</span><span style={{ color: item.color }}>{item.val} bản ghi</span></div>
              <div className="barTrack"><div className="barFill" style={{ width: `${Math.round((item.val / maxResource) * 100)}%`, background: item.color }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
