export type LatLng = { latitude: number; longitude: number };

/** Copenhagen (Nørrebro), where the neighbours live. The map starts here. */
export const COPENHAGEN: LatLng = { latitude: 55.692, longitude: 12.553 };

/** Further away than this from Copenhagen, the app uses COPENHAGEN instead. */
export const MAX_DISTANCE_FROM_COPENHAGEN_M = 20_000;

export function distanceMeters(a: LatLng, b: LatLng) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number) {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}
