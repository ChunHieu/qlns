const MESSAGE_MAP: Record<string, string> = {
  'Khong tai duoc danh sach': 'Không tải được danh sách',
  'Khong tai duoc danh sach nhan vien': 'Không tải được danh sách nhân viên',
  'Khong tim thay nhan vien': 'Không tìm thấy nhân viên',
  'Khong tim thay bang cap nhan vien': 'Không tìm thấy bằng cấp nhân viên',
  'Khong tim thay hoi thoai': 'Không tìm thấy hội thoại',
  'Ban ghi dang duoc su dung, khong the xoa': 'Bản ghi đang được sử dụng, không thể xóa',
  'Request body khong hop le': 'Dữ liệu gửi lên không hợp lệ',
  'Server error': 'Lỗi máy chủ',
  'Xoa that bai': 'Xóa thất bại',
  'Luu that bai': 'Lưu thất bại',
  'Ban khong co quyen truy cap thong tin cua nhan vien nay.': 'Bạn không có quyền truy cập thông tin của nhân viên này.',
  'Ban khong co quyen truy cap thong tin tong so nhan vien.': 'Bạn không có quyền truy cập thông tin tổng số nhân viên.',
  'Ban co the hoi ve thong tin ca nhan, bang luong, ngay cong, hop dong va lich cong tac cua chinh minh. Vi du: "luong thang nay cua toi", "ngay cong thang nay cua toi", "hop dong cua toi".':
    'Bạn có thể hỏi về thông tin cá nhân, bảng lương, ngày công, hợp đồng và lịch công tác của chính mình. Ví dụ: "lương tháng này của tôi", "ngày công tháng này của tôi", "hợp đồng của tôi".',
  'Ban co the tra cuu nhan vien, bang luong, ngay cong, hop dong, lich cong tac va cac thong ke tong hop. Vi du: "top 10 luong cao nhat thang 04/2026", "hop dong sap het han trong 60 ngay", "nhan vien theo phong ban IT".':
    'Bạn có thể tra cứu nhân viên, bảng lương, ngày công, hợp đồng, lịch công tác và các thống kê tổng hợp. Ví dụ: "top 10 lương cao nhất tháng 04/2026", "hợp đồng sắp hết hạn trong 60 ngày", "nhân viên theo phòng ban IT".',
  'Login thất bại': 'Đăng nhập thất bại',
  'Login that bai': 'Đăng nhập thất bại',
}

const PHRASE_MAP: Array<[RegExp, string]> = [
  [/\bKhong\b/g, 'Không'],
  [/\bkhong\b/g, 'không'],
  [/\bduoc\b/g, 'được'],
  [/\bDuoc\b/g, 'Được'],
  [/\bdang\b/g, 'đang'],
  [/\bDang\b/g, 'Đang'],
  [/\bthat bai\b/g, 'thất bại'],
  [/\bthanh cong\b/g, 'thành công'],
  [/\bnhan vien\b/g, 'nhân viên'],
  [/\bNhan vien\b/g, 'Nhân viên'],
  [/\btai khoan\b/g, 'tài khoản'],
  [/\bTai khoan\b/g, 'Tài khoản'],
  [/\bdanh sach\b/g, 'danh sách'],
  [/\bdu lieu\b/g, 'dữ liệu'],
  [/\bthong tin\b/g, 'thông tin'],
  [/\bThong tin\b/g, 'Thông tin'],
  [/\bMinh\b/g, 'Mình'],
  [/\bminh\b/g, 'mình'],
  [/\bchua\b/g, 'chưa'],
  [/\bChua\b/g, 'Chưa'],
  [/\btim thay\b/g, 'tìm thấy'],
  [/\bbang luong\b/g, 'bảng lương'],
  [/\bBang luong\b/g, 'Bảng lương'],
  [/\bngay cong\b/g, 'ngày công'],
  [/\bNgay cong\b/g, 'Ngày công'],
  [/\bhop dong\b/g, 'hợp đồng'],
  [/\bHop dong\b/g, 'Hợp đồng'],
  [/\blich cong tac\b/g, 'lịch công tác'],
  [/\bLich cong tac\b/g, 'Lịch công tác'],
  [/\bnhan vien\b/g, 'nhân viên'],
  [/\bNhan vien\b/g, 'Nhân viên'],
  [/\bTen\b/g, 'Tên'],
  [/\bNgay sinh\b/g, 'Ngày sinh'],
  [/\bGioi tinh\b/g, 'Giới tính'],
  [/\bSo dien thoai\b/g, 'Số điện thoại'],
  [/\bDia chi\b/g, 'Địa chỉ'],
  [/\bcua ban\b/g, 'của bạn'],
  [/\bcua\b/g, 'của'],
  [/\bdu lieu\b/g, 'dữ liệu'],
  [/\bluc nay\b/g, 'lúc này'],
  [/\bthu lai\b/g, 'thử lại'],
  [/\bkiem tra\b/g, 'kiểm tra'],
  [/\bchinh minh\b/g, 'chính mình'],
  [/\bky\b/g, 'kỳ'],
  [/\bcu the\b/g, 'cụ thể'],
  [/\btheo mau\b/g, 'theo mẫu'],
  [/\bVui long\b/g, 'Vui lòng'],
  [/\bchon\b/g, 'chọn'],
  [/\bquyen\b/g, 'quyền'],
  [/\bhop le\b/g, 'hợp lệ'],
  [/\btruoc\b/g, 'trước'],
  [/\bluu\b/g, 'lưu'],
  [/\bxoa\b/g, 'xóa'],
]

export function normalizeMessage(message: unknown, fallback = 'Có lỗi xảy ra'): string {
  let text = String(message ?? fallback)
  text = MESSAGE_MAP[text] ?? text
  for (const [pattern, replacement] of PHRASE_MAP) {
    text = text.replace(pattern, replacement)
  }
  return text
}

