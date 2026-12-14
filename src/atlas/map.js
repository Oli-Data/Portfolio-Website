import { breaks, bucket, heightScale } from './scale.js'
import { chartColors } from './chart-colors.js'
import { Deck, OrbitView, OrbitViewport } from '@deck.gl/core'
import { ColumnLayer, PathLayer, PolygonLayer, ScatterplotLayer } from '@deck.gl/layers'

export function startAtlas({ cells, outline, edges }, fail) {
  const $ = (selector) => document.querySelector(selector)
  const scene = $('#scene'),
    canvas = $('#map'),
    tip = $('#tip')
  const years = [2020, 2025]
  let palette, themeId
  function refreshAppearance() {
    const root = document.documentElement
    const id = root.dataset.month + '-' + root.dataset.theme
    if (themeId === id) return
    themeId = id
    const token = (name) => parseFloat(root.style.getPropertyValue('--month-' + name))
    palette = chartColors(
      { hue: token('hue'), secondary: token('secondary'), saturation: token('saturation') },
      root.dataset.theme,
      breaks.length,
    )
    const viewer = $('.viewer')
    viewer.dataset.palette = id
    const rgb = (c) => 'rgb(' + c.join(',') + ')'
    for (const [name, c] of Object.entries(palette)) {
      if (Array.isArray(c) && name !== 'ramp') viewer.style.setProperty('--plot-' + name, rgb(c))
    }
    const scale = $('.swatches')
    scale.setAttribute('role', 'list')
    scale.setAttribute('aria-label', 'Download speed in Mbps, lower bound inclusive')
    scale.replaceChildren(
      ...breaks.map((n, i) => {
        const label = document.createElement('span'),
          end = breaks[i + 1]
        label.style.setProperty('--ink', rgb(palette.ramp[i]))
        label.setAttribute('role', 'listitem')
        const interval = end ? n + ' to under ' + end + ' Mbps' : n + ' Mbps or more'
        label.title = interval
        label.setAttribute('aria-label', interval)
        label.textContent = n + (end ? '' : '+')
        return label
      }),
    )
    updateMap()
  }

  // Same plot-relative shading in both years. Caps use the exact legend swatch.
  function wall(cap, plot, index) {
    return cap.map((v, j) => Math.round(v + (plot[j] - v) * (0.035 + 0.032 * index)))
  }
  const count = (n) => n.toLocaleString('en-US')
  const color = (n) => palette.ramp[bucket(n)]
  const plural = (n, word) => count(n) + ' ' + word + (n === 1 ? '' : 's')
  const narrow = () => scene.clientWidth < 500
  let year = 2025,
    selected = null,
    deck,
    viewState,
    baseZoom,
    drag,
    spin = 8

  const allPoints = outline.coordinates.flat(2)
  const guides = [
    ['San Francisco', '-18,-2', -1, 120],
    ['Sacramento', '-11,5', 1, 224],
    ['Fresno', '1,-12', 1, 120],
    ['Los Angeles', '13,-37', -1, 144],
    ['San Diego', '22,-49', -1, 78],
  ].map(([name, id, dir, length]) => ({ name, cell: cells.find((c) => c.id === id), dir, length }))
  const keyed = [...cells].sort(
    (a, b) =>
      (a[2025] || a[2020]).counties[0].localeCompare((b[2025] || b[2020]).counties[0]) ||
      b.xy[1] - a.xy[1],
  )
  const grid = []
  for (let i = -1800; i <= 1800; i += 100)
    grid.push(
      [
        [i, -1800, -18],
        [i, 1800, -18],
      ],
      [
        [-1800, i, -18],
        [1800, i, -18],
      ],
    )
  function paths(geometry) {
    if (geometry.type === 'GeometryCollection') return geometry.geometries.flatMap(paths)
    if (geometry.type === 'LineString') return [geometry.coordinates]
    return geometry.type === 'MultiLineString' ? geometry.coordinates : []
  }
  const path = (id, data, getColor, getWidth) =>
    new PathLayer({ id, data, getPath: (d) => d, getColor, widthUnits: 'pixels', getWidth })
  const coast = outline.coordinates.map((poly) => poly[0])
  // Shade the side walls from base to cap without changing the geometry or values.
  class PrismLayer extends ColumnLayer {
    static layerName = 'PrismLayer'
    getShaders() {
      const base = super.getShaders()
      return {
        ...base,
        inject: {
          ...base.inject,
          'vs:#main-end':
            'float side = 0.5 * (1.0 - positions.z) * (0.90 + 0.10 * normals.x); vColor.rgb = mix(instanceFillColors.rgb, instanceLineColors.rgb, side);',
        },
      }
    }
  }
  const boundaries = edges.flatMap(paths)
  function land(p) {
    return [
      path('grid', grid, [...p.axis, 32], 1),
      new PolygonLayer({
        id: 'shelf',
        data: outline.coordinates,
        getPolygon: (d) => d.map((r) => r.map(([x, y]) => [x, y, -10])),
        extruded: true,
        getElevation: 9.8,
        getFillColor: p.edge,
        material: false,
      }),
      new PolygonLayer({
        id: 'land',
        data: outline.coordinates,
        getPolygon: (d) => d,
        stroked: false,
        getFillColor: p.plot,
        material: false,
      }),
      path('counties', boundaries, [...p.guide, 164], 0.85),
      path('halo', coast, [...p.axis, 25], 5),
      path('coast', coast, p.axis, 1.25),
    ]
  }
  function updateMap() {
    if (!deck) return
    const present = cells.filter((c) => c[year]),
      absent = cells.filter((c) => !c[year])
    const layers = [
      ...land(palette),
      new ScatterplotLayer({
        id: 'missing',
        data: absent,
        getPosition: (c) => c.xy,
        getRadius: 3.8,
        radiusMinPixels: 1.8,
        filled: false,
        stroked: true,
        getLineColor: palette.missing,
        lineWidthUnits: 'pixels',
        getLineWidth: 1.3,
        pickable: true,
      }),
      new PrismLayer({
        id: 'speeds',
        data: present,
        getPosition: (c) => c.xy,
        radius: 5.35,
        diskResolution: 4,
        angle: 45,
        getElevation: (c) => c[year].mbps,
        elevationScale: heightScale,
        flatShading: false,
        pickable: true,
        getFillColor: (c) => color(c[year].mbps),
        material: false,
        getLineColor: (c) => wall(color(c[year].mbps), palette.plot, bucket(c[year].mbps)),
        updateTriggers: {
          getElevation: year,
          getFillColor: [year, themeId],
          getLineColor: [year, themeId],
        },
      }),
    ]
    if (selected)
      for (const [id, width, stroke] of [
        ['rim', 5, palette.rim],
        ['ring', 2.5, palette.ring],
      ]) {
        layers.push(
          new ScatterplotLayer({
            id: 'selected-' + id,
            data: [selected],
            getPosition: (c) => [...c.xy, (c[year]?.mbps || 0) * heightScale],
            getRadius: 8,
            radiusMinPixels: 8,
            stroked: true,
            filled: false,
            lineWidthUnits: 'pixels',
            getLineWidth: width,
            getLineColor: stroke,
            parameters: { depthCompare: 'always' },
          }),
        )
      }
    deck.setProps({ layers })
  }
  function select(c) {
    selected = c || null
    tip.hidden = !selected
    if (c) {
      const r = c[year],
        a = r || c[year === 2025 ? 2020 : 2025]
      const label = a.counties.join(' / ') + (a.counties.length === 1 ? ' County' : ' counties')
      const element = (tag, text) => {
        const node = document.createElement(tag)
        node.textContent = text
        return node
      }
      $('#reading').replaceChildren(
        element('b', label),
        year + ' · 12 × 12 km cell · median download',
        element('strong', r ? r.mbps + ' Mbps' : 'No sample'),
        r
          ? plural(r.n, 'tile-quarter') + ' · ' + plural(r.tiles, 'distinct tile')
          : '0 qualifying tile-quarters',
        document.createElement('br'),
        element(
          'small',
          'Cell center · ' + c.lonlat[1].toFixed(3) + '° N, ' + Math.abs(c.lonlat[0]).toFixed(3) + '° W',
        ),
      )
    }
    updateMap()
    positionLabels()
  }
  function setYear(y) {
    year = y
    document
      .querySelectorAll('[data-year]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(+btn.dataset.year === year)))
    for (const row of $('#rows').rows) {
      years.forEach((yr, index) => row.cells[index + 1].classList.toggle('active', yr === year))
    }
    $('#count').textContent = year + ' · ' + cells.filter((c) => c[year]).length + ' sampled cells'
    select(selected)
  }
  document.querySelectorAll('[data-year]').forEach((btn) => {
    btn.onclick = () => setYear(+btn.dataset.year)
    btn.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        const y = e.key === 'ArrowLeft' ? 2020 : 2025
        setYear(y)
        $('[data-year="' + y + '"]').focus()
      }
    }
  })
  $('#close').onclick = () => {
    select(null)
    canvas.focus({ preventScroll: true })
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !selected) return
    // Escape in the navigation closes that layer without dismissing the map reading.
    if (e.target.closest?.('dialog[open], .theme-control[data-open="true"]')) return
    select(null)
  })
  refreshAppearance()
  new MutationObserver(refreshAppearance).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-month', 'data-theme'],
  })
  setYear(year)

  const camera = { orthographic: true, fovy: 8, far: 60, orbitAxis: 'Z' }
  function viewport(state) {
    return new OrbitViewport({
      ...state,
      ...camera,
      width: scene.clientWidth,
      height: scene.clientHeight,
    })
  }
  function fit() {
    if (!scene.clientWidth || !scene.clientHeight) return
    spin = narrow() ? -9 : 6
    const w = scene.clientWidth,
      h = scene.clientHeight
    const top = narrow() ? 61 : 55,
      bottom = narrow() ? 86 : 32
    const zero = { target: [0, 0, 0], zoom: 0, rotationOrbit: spin, rotationX: narrow() ? 48 : 44 }
    const v = viewport(zero)
    const pts = allPoints.map((p) => v.project(p))
    const ranges = [0, 1].map((i) => {
      const vals = pts.map((p) => p[i])
      return [Math.min(...vals), Math.max(...vals)]
    })
    const [[x0, x1], [y0, y1]] = ranges
    const scale = Math.min((w - (narrow() ? 40 : 74)) / (x1 - x0), (h - top - bottom) / (y1 - y0))
    const target = v.unproject([(x0 + x1) / 2, (y0 + y1) / 2 - (top - bottom) / (2 * scale)])
    baseZoom = Math.log2(scale)
    viewState = { ...zero, target, zoom: baseZoom }
    refresh()
  }
  function refresh() {
    deck?.setProps({ viewState })
    $('.viewer').classList.toggle('zoomed', viewState.zoom > baseZoom + 0.01)
    $('.compass').style.transform = 'rotate(' + -viewState.rotationOrbit + 'deg)'
    positionLabels()
  }
  function positionLabels() {
    if (!viewState || !scene.clientWidth || !scene.clientHeight) return
    const v = viewport(viewState)
    const w = scene.clientWidth,
      h = scene.clientHeight
    const labels = $('#labels')
    labels.textContent = ''
    for (const g of guides) {
      const [x, y] = v.project(g.cell.xy)
      if (Math.abs(viewState.rotationOrbit - spin) > 20) continue
      const el = document.createElement('div')
      el.className = 'geotag' + (g.dir === -1 ? ' left' : '')
      el.textContent = narrow() && g.name === 'San Francisco' ? 'SF' : g.name
      const gap = narrow() ? 6 : 14
      el.style.left = x + gap * g.dir + 'px'
      el.style.top = y + 'px'
      labels.append(el)
      const room = (g.dir === 1 ? w - x : x) - gap - el.offsetWidth - 10
      if (
        (narrow() && g.name === 'San Diego') ||
        room < 6 ||
        y < 54 ||
        y > h - 12 ||
        (x < w * 0.55 && y > h - 100 && g.dir === -1)
      )
        el.remove()
      else el.style.setProperty('--rule', Math.min(room, g.length * 2 ** baseZoom) + 'px')
    }
    if (selected) {
      const [x, y] = v.project([...selected.xy, (selected[year]?.mbps || 0) * heightScale])
      const tw = tip.offsetWidth,
        th = tip.offsetHeight
      tip.style.left = Math.max(10, Math.min(w - tw - 10, x > w / 2 ? x - tw - 20 : x + 20)) + 'px'
      tip.style.top =
        Math.max(
          10,
          Math.min(h - th - 10, narrow() ? (y > h / 2 ? 65 : h - th - 10) : Math.max(86, y - th / 2)),
        ) + 'px'
    }
  }
  function zoom(delta) {
    if (!viewState) return
    // Keep the 1:500,000 cartographic outline below 7.56 CSS px/km at 96 dpi.
    const zoom = Math.min(Math.log2(7.4), baseZoom + 4, viewState.zoom + delta)
    if (zoom <= baseZoom + 0.01) {
      fit()
      return
    }
    viewState = {
      ...viewState,
      zoom,
      target: selected ? [...selected.xy, (selected[year]?.mbps || 0) * heightScale] : viewState.target,
    }
    refresh()
  }
  $('#in').onclick = () => zoom(0.65)
  $('#out').onclick = () => zoom(-0.65)
  $('#home').onclick = () => {
    select(null)
    fit()
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') $('#home').click()
    else if (e.key === '+' || e.key === '=') zoom(0.65)
    else if (e.key === '-') zoom(-0.65)
    else if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      const direction = e.key === 'ArrowLeft' ? -1 : 1
      const index = selected ? keyed.indexOf(selected) : keyed.indexOf(guides[0].cell) - direction
      select(keyed[(index + direction + keyed.length) % keyed.length])
      if (viewState.zoom > baseZoom) {
        viewState.target = [...selected.xy, (selected[year]?.mbps || 0) * heightScale]
        refresh()
      }
    } else return
    e.preventDefault()
  }
  function pick(e) {
    const rect = canvas.getBoundingClientRect()
    return deck?.pickObject({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      radius: e.pointerType === 'touch' ? 7 : 3,
    })?.object
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, start: viewState, rotate: e.shiftKey, active: false }
  })
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) < 5 && !drag.active) return
    drag.active = true
    const s = drag.start
    if (drag.rotate)
      viewState = {
        ...s,
        rotationOrbit: s.rotationOrbit + dx * 0.3,
        rotationX: Math.max(20, Math.min(90, s.rotationX - dy * 0.3)),
      }
    else {
      const v = viewport(s)
      const center = v.project(s.target)
      const target = v.unproject([center[0] - dx, center[1] - dy])
      viewState = { ...s, target }
    }
    refresh()
  }
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return
    if (!drag.active) select(pick(e))
    drag = null
  }
  canvas.onpointercancel = () => {
    drag = null
  }
  fit()
  deck = new Deck({
    canvas,
    views: new OrbitView(camera),
    viewState,
    controller: false,
    useDevicePixels: true,
    getCursor: () => 'grab',
    onError: fail,
    touchAction: 'auto',
    parameters: { depthCompare: 'less-equal' },
  })
  updateMap()
  new ResizeObserver(fit).observe(scene)
}
