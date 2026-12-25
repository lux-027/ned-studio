import * as THREE from 'three';

export const TURKEY = { lat: 38.9, lng: 35.4 };

export const CITIES = [
  { name: 'İstanbul', lat: 41.01, lng: 28.97 },
  { name: 'Ankara', lat: 39.93, lng: 32.86 },
  { name: 'İzmir', lat: 38.42, lng: 27.14 },
  { name: 'Bursa', lat: 40.19, lng: 29.06 },
  { name: 'Antalya', lat: 36.88, lng: 30.70 },
  { name: 'Adana', lat: 37.00, lng: 35.32 },
  { name: 'Konya', lat: 37.87, lng: 32.48 },
  { name: 'Gaziantep', lat: 37.07, lng: 38.38 },
  { name: 'Trabzon', lat: 41.00, lng: 39.72 },
  { name: 'Diyarbakır', lat: 37.91, lng: 40.24 },
  { name: 'Samsun', lat: 41.29, lng: 36.33 },
  { name: 'Kayseri', lat: 38.73, lng: 35.49 },
  { name: 'Eskişehir', lat: 39.78, lng: 30.52 },
  { name: 'Mersin', lat: 36.80, lng: 34.63 },
  { name: 'Van', lat: 38.49, lng: 43.38 },
];

export function latLngToVec3(lat, lng, r) {
  const phi = (lat * Math.PI) / 180;
  const lam = (lng * Math.PI) / 180;
  return new THREE.Vector3(
    r * Math.cos(phi) * Math.cos(lam),
    r * Math.sin(phi),
    -r * Math.cos(phi) * Math.sin(lam)
  );
}
