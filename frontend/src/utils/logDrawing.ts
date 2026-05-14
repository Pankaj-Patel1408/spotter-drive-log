import type { LogSegment, StatusType } from '../types'

const ROW_LABELS = ['Off duty', 'Sleeper berth', 'Driving', 'On duty\n(not driving)']

const STATUS_TO_ROW: Record<StatusType, number> = {
  off_duty: 0,
  sleeper: 1,
  driving: 2,
  on_duty: 3,
}

const ROW_COLORS: Record<StatusType, string> = {
  off_duty: '#93c5fd',
  sleeper: '#6ee7b7',
  driving: '#fcd34d',
  on_duty: '#fdba74',
}

export function drawLogGrid(canvas: HTMLCanvasElement, logSegments: LogSegment[]): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = canvas.width
  const H = canvas.height

  const LABEL_W = 110
  const GRID_W = W - LABEL_W - 20
  const TOP_OFFSET = 32
  const ROW_H = 44
  const NUM_ROWS = 4
  const TOTAL_ROWS_H = ROW_H * NUM_ROWS

  ctx.clearRect(0, 0, W, H)

  // Hour labels
  ctx.fillStyle = '#374151'
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'center'
  const hourLabels = [
    'Mid', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11',
    'Noon', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', 'Mid',
  ]
  hourLabels.forEach((label, i) => {
    const x = LABEL_W + (i / 24) * GRID_W
    ctx.fillText(label, x, TOP_OFFSET - 8)
  })

  // Row backgrounds and labels
  for (let row = 0; row < NUM_ROWS; row++) {
    const y = TOP_OFFSET + row * ROW_H

    ctx.fillStyle = row % 2 === 0 ? '#f9fafb' : '#f3f4f6'
    ctx.fillRect(LABEL_W, y, GRID_W, ROW_H)

    ctx.fillStyle = '#374151'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'right'
    const lines = ROW_LABELS[row].split('\n')
    lines.forEach((line, li) => {
      ctx.fillText(line, LABEL_W - 6, y + ROW_H / 2 - (lines.length - 1) * 7 + li * 14)
    })
  }

  // Vertical grid lines
  for (let min = 0; min <= 1440; min += 15) {
    const x = LABEL_W + (min / 1440) * GRID_W
    ctx.strokeStyle = min % 60 === 0 ? '#9ca3af' : '#e5e7eb'
    ctx.lineWidth = min % 60 === 0 ? 0.8 : 0.4
    ctx.beginPath()
    ctx.moveTo(x, TOP_OFFSET)
    ctx.lineTo(x, TOP_OFFSET + TOTAL_ROWS_H)
    ctx.stroke()
  }

  // Horizontal row borders
  ctx.strokeStyle = '#9ca3af'
  ctx.lineWidth = 0.8
  for (let row = 0; row <= NUM_ROWS; row++) {
    const y = TOP_OFFSET + row * ROW_H
    ctx.beginPath()
    ctx.moveTo(LABEL_W, y)
    ctx.lineTo(LABEL_W + GRID_W, y)
    ctx.stroke()
  }

  // Status segments
  logSegments.forEach(segment => {
    const rowIndex = STATUS_TO_ROW[segment.type]
    if (rowIndex === undefined) return

    const startX = LABEL_W + (segment.start_minute / 1440) * GRID_W
    const endX = LABEL_W + (segment.end_minute / 1440) * GRID_W
    const segW = Math.max(endX - startX, 2)
    const y = TOP_OFFSET + rowIndex * ROW_H

    ctx.fillStyle = ROW_COLORS[segment.type] || '#e5e7eb'
    ctx.fillRect(startX, y + 2, segW, ROW_H - 4)

    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 1.5
    ctx.strokeRect(startX, y + 2, segW, ROW_H - 4)
  })

  drawStepConnectors(ctx, logSegments, LABEL_W, GRID_W, TOP_OFFSET, ROW_H)
}

function drawStepConnectors(
  ctx: CanvasRenderingContext2D,
  segments: LogSegment[],
  LABEL_W: number,
  GRID_W: number,
  TOP_OFFSET: number,
  ROW_H: number
): void {
  if (segments.length < 2) return

  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 2

  for (let i = 0; i < segments.length - 1; i++) {
    const current = segments[i]
    const next = segments[i + 1]
    const currentRow = STATUS_TO_ROW[current.type]
    const nextRow = STATUS_TO_ROW[next.type]

    if (currentRow === undefined || nextRow === undefined) continue
    if (currentRow === nextRow) continue

    const x = LABEL_W + (current.end_minute / 1440) * GRID_W
    const y1 = TOP_OFFSET + currentRow * ROW_H + ROW_H / 2
    const y2 = TOP_OFFSET + nextRow * ROW_H + ROW_H / 2

    ctx.beginPath()
    ctx.moveTo(x, y1)
    ctx.lineTo(x, y2)
    ctx.stroke()
  }
}
