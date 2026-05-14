import { useEffect, useRef } from 'react'
import { drawLogGrid } from '../../utils/logDrawing'
import type { LogSegment } from '../../types'

interface LogGridProps {
  logSegments: LogSegment[]
}

export default function LogGrid({ logSegments }: LogGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !logSegments) return
    drawLogGrid(canvasRef.current, logSegments)
  }, [logSegments])

  return (
    <canvas
      ref={canvasRef}
      width={900}
      height={240}
      style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 4 }}
    />
  )
}
