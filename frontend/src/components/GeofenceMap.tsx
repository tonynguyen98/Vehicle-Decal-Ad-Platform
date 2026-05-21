'use client';
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix default Leaflet marker icons broken by webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEFAULT_CENTER: [number, number] = [34.0522, -118.2437]; // LA

function MapClickHandler({
  editable,
  onPositionChange,
}: {
  editable: boolean;
  onPositionChange?: (lat: number, lng: number) => void;
}) {
  // Keep refs current so the Leaflet event listener never sees stale props
  const editableRef = useRef(editable);
  const callbackRef = useRef(onPositionChange);
  useEffect(() => { editableRef.current = editable; });
  useEffect(() => { callbackRef.current = onPositionChange; });

  useMapEvents({
    click(e) {
      if (editableRef.current && callbackRef.current)
        callbackRef.current(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng]); }, [lat, lng]);
  return null;
}

interface Props {
  lat: number | null;
  lng: number | null;
  radius: number;
  editable?: boolean;
  onPositionChange?: (lat: number, lng: number) => void;
}

export default function GeofenceMap({ lat, lng, radius, editable, onPositionChange }: Props) {
  const hasGeofence = lat != null && lng != null;
  const center: [number, number] = hasGeofence ? [lat!, lng!] : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={hasGeofence ? 13 : 10}
      style={{ height: '300px', width: '100%', borderRadius: '10px', cursor: editable ? 'crosshair' : 'grab' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler editable={!!editable} onPositionChange={onPositionChange} />
      {hasGeofence && <Recenter lat={lat!} lng={lng!} />}
      {hasGeofence && (
        <>
          <Circle
            center={[lat!, lng!]}
            radius={radius}
            pathOptions={{ color: '#6c63ff', fillColor: '#6c63ff', fillOpacity: 0.18, weight: 2 }}
          />
          <Marker position={[lat!, lng!]} />
        </>
      )}
    </MapContainer>
  );
}
