export function EmployeesPage() {
  return (
    <div className="stack16">
      <div>
        <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Nhân viên</div>
        <div className="muted" style={{ marginTop: 6 }}>
          Quản lý danh sách nhân viên.
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 800 }}>Đang chuẩn bị</div>
        <div className="muted" style={{ marginTop: 6 }}>
          Màn hình này sẽ có tìm kiếm, lọc, tạo/sửa nhân viên và xem chi tiết.
        </div>
      </div>
    </div>
  )
}

