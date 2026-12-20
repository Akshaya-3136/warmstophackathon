import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ShelterRecord } from '../types.ts';

interface ShelterMapProps {
  shelters: ShelterRecord[];
  selectedId: string | null;
  userCoords: { lat: number; lng: number } | null;
  onSelectShelter: (shelter: ShelterRecord) => void;
}

function createPinIcon(isSelected: boolean, isVerified: boolean, isClosed: boolean): L.DivIcon {
  const fill = isClosed ? '#34495E' : isSelected ? '#183451' : isVerified ? '#416F9D' : '#6A93BC';
  const ring = isSelected ? '#F5E5D0' : '#FFFFFF';
  const size = isSelected ? 22 : 16;
  return L.divIcon({
    className: 'warmstop-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:3px solid ${ring};box-shadow:0 4px 12px rgba(24,52,81,0.32);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function ShelterMap({
  shelters,
  selectedId,
  userCoords,
  onSelectShelter,
}: ShelterMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    if (userCoords) {
      const userMarker = L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 9,
        color: '#183451',
        fillColor: '#B8E5F5',
        fillOpacity: 0.9,
        weight: 3,
      });
      userMarker.bindTooltip('Your detected location');
      userMarker.addTo(group);
      bounds.push([userCoords.lat, userCoords.lng]);
    }

    const withCoords = shelters.filter(
      (s) => typeof s.static.latitude === 'number' && typeof s.static.longitude === 'number'
    );

    for (const shelter of withCoords) {
      const lat = shelter.static.latitude as number;
      const lng = shelter.static.longitude as number;
      const isSelected = shelter.static.id === selectedId;
      const isVerified = shelter.static.verificationStatus === 'verified';
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(isSelected, isVerified, shelter.live.isTemporarilyClosed),
      });

      const safeTitle = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = shelter.static.name;
      const meta = document.createElement('div');
      meta.style.marginTop = '4px';
      meta.style.fontSize = '12px';
      meta.style.color = '#34495E';
      meta.textContent = `${shelter.static.city}, ${shelter.static.state} · ${
        shelter.live.availableBeds !== null
          ? `${shelter.live.availableBeds} reported beds`
          : 'Availability unknown'
      }`;
      safeTitle.appendChild(strong);
      safeTitle.appendChild(meta);

      marker.bindPopup(safeTitle);
      marker.on('click', () => onSelectShelter(shelter));
      marker.addTo(group);
      bounds.push([lat, lng]);
    }

    if (selectedId) {
      const selected = withCoords.find((s) => s.static.id === selectedId);
      if (selected) {
        map.flyTo([selected.static.latitude as number, selected.static.longitude as number], 13, {
          duration: 0.6,
        });
        return;
      }
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 12);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 12 });
    }
  }, [shelters, selectedId, userCoords, onSelectShelter]);

  return (
    <div
      ref={containerRef}
      className="h-[380px] w-full overflow-hidden rounded-xl border border-[#DCE3EA] sm:h-[440px]"
    />
  );
}
