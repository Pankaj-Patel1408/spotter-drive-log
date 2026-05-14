import { useState, useRef, useEffect } from 'react'
import type { TripFormData, TripFormValues } from '../../types'
import LocationInput from '../shared/LocationInput'
import './TripForm.css'

interface TripFormProps {
  onSubmit: (data: TripFormData) => void
  loading: boolean
}

const initialForm: TripFormValues = {
  current_location: '',
  pickup_location: '',
  dropoff_location: '',
  current_cycle_used: '',
  departure_time: '',
}

export default function TripForm({ onSubmit, loading }: TripFormProps) {
  const [form, setForm] = useState<TripFormValues>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof TripFormValues, string>>>({})
  const [infoOpen, setInfoOpen] = useState(false)
  const minDateTime = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)
  const infoRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
        setInfoOpen(false)
      }
    }
    if (infoOpen) document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [infoOpen])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name as keyof TripFormValues]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  function handleLocationChange(name: string, value: string) {
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name as keyof TripFormValues]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  function validate(): Partial<Record<keyof TripFormValues, string>> {
    const newErrors: Partial<Record<keyof TripFormValues, string>> = {}
    if (!form.current_location.trim()) newErrors.current_location = 'Required'
    if (!form.pickup_location.trim()) newErrors.pickup_location = 'Required'
    if (!form.dropoff_location.trim()) newErrors.dropoff_location = 'Required'

    const cycle = parseFloat(form.current_cycle_used)
    if (isNaN(cycle) || cycle < 0 || cycle > 70) {
      newErrors.current_cycle_used = 'Must be between 0 and 70 hours'
    }
    return newErrors
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    onSubmit({
      ...form,
      current_cycle_used: parseFloat(form.current_cycle_used),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="trip-form">
      <div className="form-heading">
        <h2>Plan Your Trip</h2>
        <div
          className="info-icon-wrapper"
          ref={infoRef}
          onMouseEnter={() => setInfoOpen(true)}
          onMouseLeave={(e) => {
            if (!infoRef.current?.contains(e.relatedTarget as Node)) setInfoOpen(false)
          }}
        >
          <button
            type="button"
            className="info-icon-btn"
            onClick={() => setInfoOpen(prev => !prev)}
            aria-label="How to test this feature"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
          {infoOpen && (
            <div className="info-tooltip" role="tooltip">
              <p className="info-tooltip-title">How to test this feature</p>
              <ol className="info-tooltip-list">
                <li><strong>Current Location:</strong> Chicago, IL</li>
                <li><strong>Pickup Location:</strong> Memphis, TN</li>
                <li><strong>Dropoff Location:</strong> Dallas, TX</li>
                <li><strong>Cycle Used:</strong> 24 hours</li>
                <li>Click <em>Generate Trip Plan</em></li>
              </ol>
              <p className="info-tooltip-note">The planner will calculate stops, HOS logs, and fuel breaks based on FMCSA 70-hr / 8-day rules.</p>
            </div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label>Current Location</label>
        <LocationInput
          name="current_location"
          value={form.current_location}
          onChange={handleLocationChange}
          placeholder="e.g. Chicago, IL"
          disabled={loading}
        />
        {errors.current_location && <span className="error">{errors.current_location}</span>}
      </div>

      <div className="form-group">
        <label>Pickup Location</label>
        <LocationInput
          name="pickup_location"
          value={form.pickup_location}
          onChange={handleLocationChange}
          placeholder="e.g. Memphis, TN"
          disabled={loading}
        />
        {errors.pickup_location && <span className="error">{errors.pickup_location}</span>}
      </div>

      <div className="form-group">
        <label>Dropoff Location</label>
        <LocationInput
          name="dropoff_location"
          value={form.dropoff_location}
          onChange={handleLocationChange}
          placeholder="e.g. Dallas, TX"
          disabled={loading}
        />
        {errors.dropoff_location && <span className="error">{errors.dropoff_location}</span>}
      </div>

      <div className="form-group">
        <label>Departure Date &amp; Time</label>
        <input
          name="departure_time"
          type="datetime-local"
          value={form.departure_time}
          min={minDateTime}
          onChange={handleChange}
          disabled={loading}
        />
        <small>Leave blank to use current date and time</small>
      </div>

      <div className="form-group">
        <label>Current Cycle Used (hours)</label>
        <input
          name="current_cycle_used"
          type="number"
          min="0"
          max="70"
          step="0.5"
          value={form.current_cycle_used}
          onChange={handleChange}
          placeholder="e.g. 24"
          disabled={loading}
        />
        <small>Hours used in your current 70-hr / 8-day cycle</small>
        {errors.current_cycle_used && (
          <span className="error">{errors.current_cycle_used}</span>
        )}
      </div>

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? 'Calculating...' : 'Generate Trip Plan'}
      </button>
    </form>
  )
}
