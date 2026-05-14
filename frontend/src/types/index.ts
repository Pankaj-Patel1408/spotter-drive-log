export type StatusType = 'off_duty' | 'sleeper' | 'driving' | 'on_duty'

export interface TripFormValues {
  current_location: string
  pickup_location: string
  dropoff_location: string
  current_cycle_used: string
  departure_time: string
}

export interface TripFormData {
  current_location: string
  pickup_location: string
  dropoff_location: string
  current_cycle_used: number
  departure_time: string
}

export interface Location {
  lat: number
  lng: number
  label: string
}

export interface Locations {
  current: Location
  pickup: Location
  dropoff: Location
}

export interface LogSegment {
  type: StatusType
  start_minute: number
  end_minute: number
  notes: string
  location: string
}

export interface Totals {
  off_duty: number
  sleeper: number
  driving: number
  on_duty: number
}

export interface DayData {
  date: string
  day_number: number
  log_segments: LogSegment[]
  totals: Totals
}

export interface GeoJsonGeometry {
  coordinates: [number, number][]
}

export interface Route {
  total_distance_miles: number
  leg1_geometry: GeoJsonGeometry
  leg2_geometry: GeoJsonGeometry
}

export interface TripSummaryData {
  total_days: number
  total_drive_hours: number
  total_on_duty_hours: number
  cycle_hours_remaining: number
}

export interface TripData {
  summary: TripSummaryData
  route: Route
  locations: Locations
  daily_logs: DayData[]
}