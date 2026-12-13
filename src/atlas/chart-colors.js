// DOM-free. Pass the same 12 families used for the surrounding page.
export function resolveAppearance(families, date, preference, systemDark) {
  const index = date.getMonth()
  const mode = preference === 'night' || preference === 'day' ? preference : systemDark ? 'night' : 'day'
  return { month: index + 1, family: families[index], mode }
}
const clamp = (n) => Math.min(1, Math.max(0, n))
const toLinear = (n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
export function luminance(rgb, deutan = false) {
  let [r, g, b] = rgb.map((n) => toLinear(n / 255))
  // Machado et al., full deuteranopia, linear RGB. A simulation only.
  if (deutan)
    [r, g, b] = [
      0.367322 * r + 0.860646 * g - 0.227968 * b,
      0.280085 * r + 0.672501 * g + 0.047413 * b,
      -0.01182 * r + 0.04294 * g + 0.968881 * b,
    ].map(clamp)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function lightness(rgb, deutan = false) {
  const y = luminance(rgb, deutan)
  return y <= 216 / 24389 ? (y * 24389) / 27 : 116 * Math.cbrt(y) - 16
}
export function contrast(a, b, deutan = false) {
  const x = luminance(a, deutan) + 0.05,
    y = luminance(b, deutan) + 0.05
  return Math.max(x, y) / Math.min(x, y)
}
// Solve HSL lightness for a perceptual CIE L* target at the supplied hue.
// This avoids treating a HSL yellow as if it were as dark as a HSL violet.
function tone(hue, saturation, target) {
  function rgb(l) {
    const a = (Math.min(l, 1 - l) * saturation) / 100
    return [0, 8, 4].map((n) => {
      const k = (n + (hue + 360) / 30) % 12
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
    })
  }
  let lo = 0,
    hi = 1
  for (let j = 0; j < 16; j++) {
    const mid = (lo + hi) / 2
    if (lightness(rgb(mid)) < target) lo = mid
    else hi = mid
  }
  return [rgb(lo), rgb(hi)].sort(
    (x, y) => Math.abs(lightness(x) - target) - Math.abs(lightness(y) - target),
  )[0]
}
export function chartColors({ hue, secondary, saturation }, mode, steps = 5) {
  if (!Number.isInteger(steps) || steps < 2 || steps > 5) throw RangeError('Choose 2–5 classes')
  const day = mode === 'day'
  const h = (t) => secondary + (((hue - secondary + 540) % 360) - 180) * t
  const style = {
    background: tone(secondary, 32, day ? 97 : 8),
    glow: tone(hue, 46, day ? 94 : 12),
    plot: tone(h(0.7), 39, day ? 91 : 15),
    edge: tone(secondary, 32, day ? 72 : 22),
    axis: tone(hue, 42, day ? 41 : 68),
    guide: tone(secondary, 24, day ? 74 : 31),
    panel: tone(hue, 26, day ? 98 : 10),
    ink: tone(hue, 25, day ? 15 : 96),
    muted: tone(secondary, 19, day ? 32 : 79),
    accent: tone(hue, saturation, day ? 32 : 82),
    missing: tone(0, 0, day ? 38 : 70),
    ring: tone(hue, saturation, day ? 20 : 95),
    rim: tone(secondary, 20, day ? 99 : 5),
  }
  // Larger magnitudes move farther from the plot surface.
  // Reduce saturation only where necessary to preserve ordered lightness.
  for (let factor = 1; factor >= -0.001; factor -= 0.05) {
    const ramp = Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1)
      return tone(
        h(0.05 + 0.95 * t),
        Math.max(0, factor) * Math.min(90, saturation + 17),
        day ? 48 - 36 * t : 53 + 42 * t,
      )
    })
    const ok = [false, true].every((sim) =>
      ramp.every(
        (rgb, i) =>
          contrast(rgb, style.plot, sim) >= 3.3 &&
          (!i || (lightness(rgb, sim) - lightness(ramp[i - 1], sim)) * (day ? -1 : 1) >= 7),
      ),
    )
    if (ok) return { ...style, ramp, factor: +factor.toFixed(2) }
  }
  throw Error('Could not resolve an ordered chart palette')
}
