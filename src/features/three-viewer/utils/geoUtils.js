const EARTH_RADIUS_KM = 6371

export function haversineKm(lon1, lat1, lon2, lat2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

export function nearestCooperatives(cooperatives, lon, lat, count = 2) {
  return cooperatives
    .map((coop) => ({
      ...coop,
      distance: haversineKm(lon, lat, coop.lon, coop.lat),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
}
