import type { TripSummaryData, Route } from '../../types'
import './TripSummary.css'

interface TripSummaryProps {
  summary: TripSummaryData
  route: Route
}

export default function TripSummary({ summary, route }: TripSummaryProps) {
  return (
    <div className="trip-summary">
      <h2>Trip Summary</h2>
      <div className="summary-grid">
        <div className="summary-card">
          <span className="card-value">{route.total_distance_miles.toLocaleString()}</span>
          <span className="card-label">Total Miles</span>
        </div>
        <div className="summary-card">
          <span className="card-value">{summary.total_days}</span>
          <span className="card-label">Days Required</span>
        </div>
        <div className="summary-card">
          <span className="card-value">{summary.total_drive_hours}</span>
          <span className="card-label">Driving Hours</span>
        </div>
        <div className="summary-card">
          <span className="card-value">{summary.total_on_duty_hours}</span>
          <span className="card-label">Total On-Duty Hours</span>
        </div>
        <div className="summary-card">
          <span className="card-value">
            {Math.max(0, summary.cycle_hours_remaining).toFixed(1)}
          </span>
          <span className="card-label">Cycle Hours Remaining</span>
        </div>
      </div>
    </div>
  )
}
