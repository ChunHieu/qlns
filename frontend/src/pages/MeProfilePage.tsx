import { useCallback, useEffect, useState } from 'react'
import type { Employee } from '../lib/employeesApi'
import { getMyEmployee } from '../lib/selfHrmApi'
import { getLookup, type LookupItem } from '../lib/lookupsApi'
import { useToast } from '../components/toast'

function fmtDt(v?: string | null): string {
  if (!v) return '-'
  const date = new Date(v)
  if (Number.isNaN(date.getTime())) return v
  return date.toLocaleDateString('vi-VN')
}

function resolveName(list: LookupItem[], id: number): string {
  return list.find((x) => x.id === id)?.name ?? `ID ${id}`
}

export function MeProfilePage() {
  const toast = useToast()
  const [data, setData] = useState<Employee | null>(null)
  const [lookups, setLookups] = useState<{
    phongban: LookupItem[]
    chucvu: LookupItem[]
    dantoc: LookupItem[]
    quoctich: LookupItem[]
    tongiao: LookupItem[]
    bangcap: LookupItem[]
    chuyenmon: LookupItem[]
    trinhdo: LookupItem[]
  }>({
    phongban: [],
    chucvu: [],
    dantoc: [],
    quoctich: [],
    tongiao: [],
    bangcap: [],
    chuyenmon: [],
    trinhdo: [],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await getMyEmployee())
    } catch (e: any) {
      const msg = String(e?.response?.data?.message ?? e?.message ?? 'Không tải được hồ sơ')
      setError(msg)
      toast.error('Tải hồ sơ thất bại', msg)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    ;(async () => {
      try {
        const [phongban, chucvu, dantoc, quoctich, tongiao, bangcap, chuyenmon, trinhdo] = await Promise.all([
          getLookup('phongban'),
          getLookup('chucvu'),
          getLookup('dantoc'),
          getLookup('quoctich'),
          getLookup('tongiao'),
          getLookup('bangcap'),
          getLookup('chuyenmon'),
          getLookup('trinhdo'),
        ])
        setLookups({ phongban, chucvu, dantoc, quoctich, tongiao, bangcap, chuyenmon, trinhdo })
      } catch {
        // ignore lookup errors, fallback to ID labels
      }
    })()
  }, [])

  return (
    <div className="stack16">
      <div className="row spaceBetween">
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>Thông tin cá nhân</div>
          <div className="muted" style={{ marginTop: 6 }}>
            Hồ sơ nhân viên của bạn (chỉ xem).
          </div>
        </div>
        <button className="btn" onClick={load} disabled={loading}>
          {loading ? 'Đang tải...' : 'Tải lại'}
        </button>
      </div>

      {error ? (
        <div className="muted" style={{ color: 'rgba(251,113,133,0.95)' }}>
          {error}
        </div>
      ) : null}

      {data ? (
        <div className="card" style={{ padding: 16 }}>
          <div className="row" style={{ gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Mã NV</div>
              <div style={{ fontWeight: 900 }}>{data.maNv}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Ho ten</div>
              <div style={{ fontWeight: 900 }}>{data.tenNv}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Giới tính</div>
              <div>{data.gioiTinh}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Ngày sinh</div>
              <div>{fmtDt(data.ngaySinh)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Email</div>
              <div>{data.email}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>SĐT</div>
              <div>{data.sdt}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>CCCD</div>
              <div>{data.cccd}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Ngày cấp</div>
              <div>{fmtDt(data.ngayCap)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 100%' }}>
              <div className="muted" style={{ fontSize: 13 }}>Nơi sinh</div>
              <div>{data.noiSinh}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 100%' }}>
              <div className="muted" style={{ fontSize: 13 }}>Nơi cấp</div>
              <div>{data.noiCap}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 100%' }}>
              <div className="muted" style={{ fontSize: 13 }}>Địa chỉ</div>
              <div>{data.diaChi}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 200px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Phòng ban</div>
              <div>{resolveName(lookups.phongban, data.phongBanId)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 200px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Chức vụ</div>
              <div>{resolveName(lookups.chucvu, data.chucVuId)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 200px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Dân tộc</div>
              <div>{resolveName(lookups.dantoc, data.danTocId)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 200px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Quốc tịch</div>
              <div>{resolveName(lookups.quoctich, data.quocTichId)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 200px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Tôn giáo</div>
              <div>{resolveName(lookups.tongiao, data.tonGiaoId)}</div>
            </div>
            <div className="stack8" style={{ flex: '1 1 280px' }}>
              <div className="muted" style={{ fontSize: 13 }}>Bằng cấp / Chuyên môn / Trình độ</div>
              <div>
                {resolveName(lookups.bangcap, data.bangCapId)} / {resolveName(lookups.chuyenmon, data.chuyenMonId)} / {resolveName(lookups.trinhdo, data.trinhDoId)}
              </div>
            </div>
          </div>
        </div>
      ) : !error && !loading ? (
        <div className="card muted" style={{ padding: 16 }}>
          Chưa có dữ liệu
        </div>
      ) : null}
    </div>
  )
}

