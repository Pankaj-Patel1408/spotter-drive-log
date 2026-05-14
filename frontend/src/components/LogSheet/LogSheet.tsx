import LogGrid from './LogGrid'
import type { DayData } from '../../types'
import './LogSheet.css'

interface LogSheetProps {
  dayData: DayData
  carrier?: string
}

export default function LogSheet({ dayData, carrier = 'Your Carrier Name' }: LogSheetProps) {
  const { date, day_number, log_segments, totals } = dayData

  const totalHours = (
    totals.off_duty + totals.sleeper + totals.driving + totals.on_duty
  ).toFixed(2)

  return (
    <div className="log-sheet">
      <div className="log-sheet-header">
        <div className="log-meta">
          <span className="log-title">Driver's Daily Log — Day {day_number}</span>
          <span className="log-date">
            {new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
        </div>
        <div className="log-carrier">{carrier}</div>
      </div>

      <LogGrid logSegments={log_segments} />

      <div className="log-totals">
        <div className="total-item">
          <span className="total-label">Off duty</span>
          <span className="total-value">{totals.off_duty.toFixed(2)} hrs</span>
        </div>
        <div className="total-item">
          <span className="total-label">Sleeper berth</span>
          <span className="total-value">{totals.sleeper.toFixed(2)} hrs</span>
        </div>
        <div className="total-item">
          <span className="total-label">Driving</span>
          <span className="total-value">{totals.driving.toFixed(2)} hrs</span>
        </div>
        <div className="total-item">
          <span className="total-label">On duty (not driving)</span>
          <span className="total-value">{totals.on_duty.toFixed(2)} hrs</span>
        </div>
        <div className="total-item total-sum">
          <span className="total-label">Total</span>
          <span className="total-value">{totalHours} hrs</span>
        </div>
      </div>

      <div className="log-remarks">
        <strong>Remarks:</strong>
        <ul>
          {log_segments.map((seg, i) => (
            <li key={i}>
              {seg.notes} — {seg.location}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
