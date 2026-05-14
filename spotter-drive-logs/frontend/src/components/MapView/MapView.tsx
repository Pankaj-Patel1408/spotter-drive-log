import { useEffect } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import type { LatLngTuple } from 'leaflet'
import type { TripData, Locations, GeoJsonGeometry } from '../../types'
import 'leaflet/dist/leaflet.css'
import './MapView.css'

function geoJsonToLatLng(geometry: GeoJsonGeometry): LatLngTuple[] {
  return geometry.coordinates.map(([lng, lat]) => [lat, lng])
}

function makeColorMarker(color: string, label: string): L.DivIcon {
  return L.divIcon({
    className: '',
    iconAnchor: [7, 7],
    popupAnchor: [0, -10],
    html: `
      <div style="text-align:center;cursor:default">
        <div style="
          width:14px;height:14px;border-radius:50%;
          background:${color};border:2px solid white;
          box-shadow:0 1px 4px rgba(0,0,0,0.3);margin:0 auto;
        "></div>
        <div style="
          font-size:11px;font-weight:600;color:${color};
          background:white;padding:1px 4px;border-radius:3px;
          margin-top:2px;white-space:nowrap;
          box-shadow:0 1px 3px rgba(0,0,0,0.2);
        ">${label}</div>
      </div>
    `,
  })
}

function FitBounds({ locations }: { locations: Locations }): null {
  const map = useMap()
  useEffect(() => {
    const lats = [locations.current.lat, locations.pickup.lat, locations.dropoff.lat]
    const lngs = [locations.current.lng, locations.pickup.lng, locations.dropoff.lng]
    map.fitBounds(
      [
        [Math.min(...lats) - 0.5, Math.min(...lngs) - 0.5],
        [Math.max(...lats) + 0.5, Math.max(...lngs) + 0.5],
      ],
      { padding: [60, 60] }
    )
  }, [locations, map])
  return null
}

interface MapViewProps {
  tripData: TripData
}

export default function MapView({ tripData }: MapViewProps) {
  const { locations, route } = tripData

  const leg1Positions = geoJsonToLatLng(route.leg1_geometry)
  const leg2Positions = geoJsonToLatLng(route.leg2_geometry)

  return (
    <div className="map-container">
      <MapContainer
        center={[39.5, -98.5]}
        zoom={4}
        style={{ width: '100%', height: '500px' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polyline
          positions={leg1Positions}
          pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.85 }}
        />
        <Polyline
          positions={leg2Positions}
          pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.85 }}
        />

        <Marker
          position={[locations.current.lat, locations.current.lng]}
          icon={makeColorMarker('#16a34a', 'Start')}
        >
          <Popup>Start: {locations.current.label}</Popup>
        </Marker>

        <Marker
          position={[locations.pickup.lat, locations.pickup.lng]}
          icon={makeColorMarker('#2563eb', 'Pickup')}
        >
          <Popup>Pickup: {locations.pickup.label}</Popup>
        </Marker>

        <Marker
          position={[locations.dropoff.lat, locations.dropoff.lng]}
          icon={makeColorMarker('#dc2626', 'Dropoff')}
        >
          <Popup>Dropoff: {locations.dropoff.label}</Popup>
        </Marker>

        <FitBounds locations={locations} />
      </MapContainer>
    </div>
  )
}
