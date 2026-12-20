import QRCode from 'qrcode'

interface QrCodeProps {
  value: string
  size?: number
}

export function QrCode({ value, size = 168 }: QrCodeProps) {
  const qr = QRCode.create(value, { errorCorrectionLevel: 'M' })
  const modules = qr.modules.size
  const pad = 2
  const dim = modules + pad * 2
  const cells: { x: number; y: number }[] = []

  for (let y = 0; y < modules; y += 1) {
    for (let x = 0; x < modules; x += 1) {
      if (qr.modules.get(x, y)) cells.push({ x, y })
    }
  }

  return (
    <svg
      viewBox={`0 0 ${dim} ${dim}`}
      width={size}
      height={size}
      role="img"
      aria-label="Digital VIP pass QR code"
      className="rounded-xl"
    >
      <rect width={dim} height={dim} fill="#f7f1e3" />
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + pad}
          y={cell.y + pad}
          width={1}
          height={1}
          fill="#0b1224"
        />
      ))}
    </svg>
  )
}
