export function PlaceholderPage({
  title,
  subtitle,
}: {
  title: string
  subtitle?: string
}) {
  return (
    <div className="stack16">
      <div>
        <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>{title}</div>
        {subtitle ? (
          <div className="muted" style={{ marginTop: 6 }}>
            {subtitle}
          </div>
        ) : null}
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 800 }}>Đang cập nhật</div>
        <div className="muted" style={{ marginTop: 6 }}>
          Chức năng đang được hoàn thiện.
        </div>
      </div>
    </div>
  )
}


