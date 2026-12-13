import { createRoot } from 'react-dom/client'
import Nav from '../components/Nav'
import ResearchSymbol from '../components/ResearchSymbol'
import './atlas.css'

const links = [
  ['#ookla', 'Selected work'],
  ['research/california-mobile-broadband-divide/', 'Read the analysis'],
  ['research/california-mobile-broadband-atlas/#sources', 'Sources'],
]
createRoot(document.getElementById('atlas-header')).render(<Nav homePath="/" links={links} />)
createRoot(document.getElementById('atlas-symbol')).render(<ResearchSymbol />)

function fallback(error) {
  console.warn('Atlas unavailable', error)
  document.querySelector('.viewer').classList.add('unavailable')
  document.getElementById('fallback').hidden = false
}

async function loadAtlas() {
  if (!document.createElement('canvas').getContext('webgl2')) {
    fallback('WebGL 2 is unavailable')
    return
  }
  const url = document.querySelector('#sources a[download]').href
  const [response, { startAtlas }] = await Promise.all([fetch(url), import('./map.js')])
  if (!response.ok) throw Error('Sample unavailable')
  startAtlas(await response.json(), fallback)
}

loadAtlas().catch(fallback)
