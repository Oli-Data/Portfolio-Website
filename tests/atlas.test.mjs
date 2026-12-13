import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chartColors, contrast, lightness } from '../src/atlas/chart-colors.js'
import { monthlyPalettes } from '../src/lib/appearance.js'
import { breaks, bucket, heightScale } from '../src/atlas/scale.js'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const { annual, cells, credits } = JSON.parse(read('public/data/california-atlas/sample.json'))
const page = read('research/california-mobile-broadband-atlas/index.html')

test('the table and mapped sample cover the same qualifying tile-quarters', () => {
  assert.equal(cells.length, 531)
  assert.equal(new Set(cells.map((cell) => cell.id)).size, cells.length)
  for (const [year, expected, total] of [
    [2020, 456, 12590],
    [2025, 425, 4403],
  ]) {
    const present = cells.filter((cell) => cell[year])
    assert.equal(present.length, expected)
    assert.equal(
      present.reduce((sum, cell) => sum + cell[year].n, 0),
      total,
    )
    assert.equal(
      Object.values(annual[year]).reduce((sum, r) => sum + r.n, 0),
      total,
    )
    for (const { mbps, n } of Object.values(annual[year])) {
      assert.ok(
        page
          .replace(/\s+/g, '')
          .includes('<td>' + mbps + '<span>n=' + n.toLocaleString('en-US') + '</span></td>'),
      )
    }
  }
  assert.ok(page.includes(credits.licenseUrl))
  assert.ok(page.includes(credits.dataset))
  assert.ok(page.replace(/\s+/g, ' ').includes('No sample does not mean no service'))
})

test('both years use a linear height and identical lower-inclusive download bins', () => {
  assert.equal(heightScale, 0.185)
  assert.deepEqual(breaks, [0, 100, 200, 300, 400])
  assert.deepEqual(
    [null, undefined, NaN, -1, 0, 99.999, 100, 199.999, 200, 299.999, 300, 399.999, 400, 1099.952].map(
      bucket,
    ),
    [-1, -1, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
  )
})

test('every monthly map has ordered lightness and sufficient contrast in both modes', () => {
  for (const family of monthlyPalettes)
    for (const mode of ['day', 'night']) {
      const p = chartColors(family, mode, breaks.length)
      for (const simulatedDeuteranopia of [false, true]) {
        const ratio = (a, b) => contrast(a, b, simulatedDeuteranopia)
        const L = (c) => lightness(c, simulatedDeuteranopia)
        assert.ok(ratio(p.ring, p.rim) >= 3 && ratio(p.missing, p.plot) >= 3)
        for (const c of [p.ink, p.muted, p.accent]) assert.ok(ratio(c, p.panel) >= 4.5)
        p.ramp.forEach((color, i) => {
          assert.ok(ratio(color, p.plot) >= 3.3)
          if (i) assert.ok((L(color) - L(p.ramp[i - 1])) * (mode === 'day' ? -1 : 1) >= 7)
        })
      }
    }
})
