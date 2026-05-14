import { useState } from 'react'
import TripForm from './components/TripForm/TripForm'
import MapView from './components/MapView/MapView'
import LogSheet from './components/LogSheet/LogSheet'
import TripSummary from './components/TripSummary/TripSummary'
import LoadingSpinner from './components/shared/LoadingSpinner'
import ErrorMessage from './components/shared/ErrorMessage'
import { planTrip } from './api/tripApi'
import type { TripData, TripFormData } from './types'
import './App.css'

export default function App() {
  const [tripData, setTripData] = useState<TripData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFormSubmit(formData: TripFormData) {
    setLoading(true)
    setError(null)
    setTripData(null)

    try {
      const result = await planTrip(formData)
      setTripData(result)
      setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } catch (err) {
      const axiosErr = err as { response?: { data?: { error?: string } } }
      const message =
        axiosErr.response?.data?.error || 'Something went wrong. Please try again.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <h1>ELD Trip Planner</h1>
          <p>Enter your trip details to generate HOS-compliant log sheets</p>
        </div>
      </header>

      <main className="app-main">
        <section className="form-section">
          <TripForm onSubmit={handleFormSubmit} loading={loading} />
        </section>

        {loading && <LoadingSpinner message="Calculating your trip plan..." />}
        {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

        {tripData && (
          <section id="results" className="results-section">
            <TripSummary summary={tripData.summary} route={tripData.route} />

            <div className="section-block">
              <h2 className="section-title">Route Map</h2>
              <MapView tripData={tripData} />
            </div>

            <div className="section-block">
              <h2 className="section-title">
                Daily Log Sheets ({tripData.daily_logs.length}{' '}
                {tripData.daily_logs.length === 1 ? 'day' : 'days'})
              </h2>
              {tripData.daily_logs.map(dayData => (
                <LogSheet key={dayData.date} dayData={dayData} />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="app-footer">
        <p>ELD Trip Planner — HOS compliant under 70 hrs / 8-day cycle (property carrier)</p>
      </footer>
    </div>
  )
}