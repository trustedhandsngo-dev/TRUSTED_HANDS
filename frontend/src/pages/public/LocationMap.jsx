import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const AGARTALA = [23.8315, 91.2868];

const redIcon = L.divIcon({
  className: '',
  html: `<svg width="40" height="52" viewBox="0 0 24 32" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z" fill="#dc2626"/>
    <circle cx="12" cy="12" r="4.5" fill="#fff"/>
  </svg>`,
  iconSize: [40, 52],
  iconAnchor: [20, 52],
  popupAnchor: [0, -48],
});

export default function LocationMap() {
  const box = useRef(null);

  useEffect(() => {
    const map = L.map(box.current, { scrollWheelZoom: false }).setView(AGARTALA, 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      referrerPolicy: 'strict-origin-when-cross-origin',
    }).addTo(map);

    // Highlighted area around Agartala
    L.circle(AGARTALA, { radius: 2500, color: '#dc2626', weight: 2, fillOpacity: 0.15 }).addTo(map);

    L.marker(AGARTALA, { icon: redIcon, alt: 'Agartala, Tripura' })
      .addTo(map)
      .bindPopup('<b>Agartala</b><br>Tripura, India')
      .openPopup();

    return () => map.remove();
  }, []);

  return <div ref={box} className="isolate w-full" style={{ height: 384 }} />;
}