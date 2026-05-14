import axios from 'axios'
import type { TripData, TripFormData } from '../types'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

export async function planTrip(formData: TripFormData): Promise<TripData> {
  const response = await api.post<TripData>('/trips/plan/', formData)
  return response.data
}

export async function getTrip(tripId: string): Promise<TripData> {
  const response = await api.get<TripData>(`/trips/${tripId}/`)
  return response.data
}
