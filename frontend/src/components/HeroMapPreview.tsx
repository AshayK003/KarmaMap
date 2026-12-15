import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Circle, MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// Static preview of the real discovery map: your pin, nearby gig pins, and the
// route line between them (the product's signature detail). Non-interactive.
const YOU: [number, number] = [26.852, 80.912];
const GIG_PINS: [number, number][] = [
  [26.8625, 80.912],
  [26.858, 80.918],
  [26.844, 80.905],
];

const gigIcon = L.divIcon({
  className: '',
  html: `<div style="
    width: 26px; height: 26px;
    background: linear-gradient(135deg, #059669, #0d9488);
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    border: 2.5px solid white;
    box-shadow: 0 2px 8px rgba(5,150,105,0.4);
  "></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

const youIcon = L.divIcon({
  className: '',
  html: `<div style="position:relative; width:20px; height:20px;">
    <div style="
      position:absolute; inset:0;
      background:#059669; border-radius:50%;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(5,150,105,0.25);
    "></div>
  </div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export function HeroMapPreview() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none h-[380px] overflow-hidden rounded-3xl border border-slate-200 shadow-sm select-none dark:border-slate-700 lg:h-[440px]"
    >
      <MapContainer
        center={[26.855, 80.914]}
        zoom={13}
        className="h-full w-full"
        zoomControl={false}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        boxZoom={false}
        keyboard={false}
        touchZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Circle
          center={YOU}
          radius={2500}
          pathOptions={{
            color: '#059669',
            weight: 1.5,
            fillColor: '#059669',
            fillOpacity: 0.06,
            dashArray: '6 4',
          }}
        />
        <Polyline
          positions={[YOU, GIG_PINS[0] as [number, number], GIG_PINS[1] as [number, number]]}
          pathOptions={{
            color: '#059669',
            weight: 3,
            opacity: 0.9,
            dashArray: '2 6',
            lineCap: 'round',
          }}
        />
        <Marker position={YOU} icon={youIcon} keyboard={false} />
        {GIG_PINS.map((pos) => (
          <Marker key={`${pos[0]}-${pos[1]}`} position={pos} icon={gigIcon} keyboard={false} />
        ))}
      </MapContainer>
    </div>
  );
}
