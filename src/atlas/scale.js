export const breaks = Object.freeze([0, 100, 200, 300, 400])
export function bucket(value) {
  if (!Number.isFinite(value) || value < 0) return -1
  return breaks.findLastIndex((start) => value >= start)
}
export const heightScale = 0.185 // visual km per Mbps in our Cartesian scene, identical in both years
