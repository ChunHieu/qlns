import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

type SignaturePadProps = {
  label: string
  value?: string | null
  onChange: (value: string) => void
  disabled?: boolean
  light?: boolean
}

const CANVAS_WIDTH = 640
const CANVAS_HEIGHT = 220

export function SignaturePad({ label, value, onChange, disabled = false, light = false }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const [hasStroke, setHasStroke] = useState(Boolean(value))
  const inputId = useId()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.lineWidth = 2.5
    context.strokeStyle = '#111827'

    if (!value) {
      setHasStroke(false)
      return
    }

    if (!value.startsWith('data:image/')) {
      setHasStroke(true)
      return
    }

    const image = new Image()
    image.onload = () => {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      context.drawImage(image, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      setHasStroke(true)
    }
    image.src = value
  }, [value])

  function getPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const scaleX = CANVAS_WIDTH / rect.width
    const scaleY = CANVAS_HEIGHT / rect.height
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    }
  }

  function commit() {
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    onChange(dataUrl)
    setHasStroke(true)
  }

  function startDrawing(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (disabled) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const point = getPoint(event)
    if (!canvas || !context || !point) return
    drawingRef.current = true
    lastPointRef.current = point
    context.beginPath()
    context.moveTo(point.x, point.y)
    context.lineTo(point.x, point.y)
    context.stroke()
    canvas.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  function draw(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (disabled || !drawingRef.current) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const point = getPoint(event)
    const lastPoint = lastPointRef.current
    if (!canvas || !context || !point || !lastPoint) return
    context.beginPath()
    context.moveTo(lastPoint.x, lastPoint.y)
    context.lineTo(point.x, point.y)
    context.stroke()
    lastPointRef.current = point
    event.preventDefault()
  }

  function stopDrawing(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (disabled || !drawingRef.current) return
    drawingRef.current = false
    lastPointRef.current = null
    try {
      canvasRef.current?.releasePointerCapture(event.pointerId)
    } catch {
      // ignore browsers that do not hold capture
    }
    commit()
    event.preventDefault()
  }

  function clearSignature() {
    if (disabled) return
    onChange('')
    setHasStroke(false)
  }

  return (
    <div className="stack8">
      <div className="row spaceBetween" style={{ gap: 8, flexWrap: 'wrap' }}>
        <label className={light ? 'contractPreviewMuted' : 'muted'} htmlFor={inputId} style={{ fontSize: 13 }}>
          {label}
        </label>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={clearSignature} disabled={disabled || !hasStroke}>
            Xóa chữ ký
          </button>
          <button type="button" className="btn" onClick={clearSignature} disabled={disabled || !hasStroke}>
            Ký lại
          </button>
        </div>
      </div>
      <canvas
        id={inputId}
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerLeave={stopDrawing}
        onPointerCancel={stopDrawing}
        style={{
          width: '100%',
          maxWidth: 420,
          minHeight: 180,
          border: '1px dashed #94a3b8',
          borderRadius: 12,
          background: '#ffffff',
          cursor: disabled ? 'not-allowed' : 'crosshair',
          touchAction: 'none',
        }}
      />
      <div className={light ? 'contractPreviewMuted' : 'muted'} style={{ fontSize: 12 }}>
        Ký trực tiếp bằng chuột hoặc cảm ứng. Chữ ký sẽ được lưu cùng hợp đồng.
      </div>
      {hasStroke ? (
        <div className={light ? 'contractPreviewMuted' : 'muted'} style={{ fontSize: 12 }}>
          Nếu cần thay chữ ký hiện tại, bấm `Ký lại` rồi ký đè chữ ký mới.
        </div>
      ) : null}
    </div>
  )
}
