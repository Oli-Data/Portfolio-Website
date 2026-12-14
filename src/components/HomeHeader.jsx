import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ThemeControl from './ThemeControl'

const sections = [
  ['#projects', 'Software'],
  ['#research', 'Research'],
  ['#about', 'About'],
  ['/Christian_Olivares_Rodriguez_Resume.pdf', 'Résumé'],
  ['#contact', 'Contact'],
]

const drawings = {
  Software: 'M3 5h18v14H3zM3 9h18m-13 3 2 2-2 2m5 0h3',
  Research: 'M4 4v16h16M8 15l4-5 3 2 5-7M16 5h4v4',
  About: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 20c1-7 15-7 16 0',
  Résumé: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h4',
  Contact: 'M3 5h18v14H3zM3 6l9 7 9-7',
}

function Wordmark({ homePath, onClick }) {
  return <a href={`${homePath}#home`} className="personal-wordmark" onClick={onClick}
    aria-label="Christian Olivares-Rodriguez, home">Christian O.</a>
}

function Destinations({ links, close }) {
  return links.map(([href, label]) => {
    const pdf = href.endsWith('.pdf')
    const external = pdf ? { target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Résumé (PDF, opens in a new tab)' } : {}
    return <a key={href} href={href} onClick={close} {...external}>
      {close && <svg className="drawer-icon" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22.5" opacity=".6" />
        <path d="M4 24A20 20 0 0 1 23 4M44 24A20 20 0 0 1 25 44" opacity=".35" />
        <path transform="translate(12 12)" d={drawings[label]} strokeWidth="1.65"/>
      </svg>}
      {label}
    </a>
  })
}

export default function HomeHeader({ homePath = '' }) {
  const links = sections.map(([href, label]) => [href.startsWith('#') ? homePath + href : href, label])
  const drawer = useRef(null)
  const opener = useRef(null)
  const closer = useRef(null)
  const [open, setOpen] = useState(false)

  // Cross-page fragments can resolve before React mounts the landing sections.
  // Only handle header sections. The atlas entry owns its own #ookla focus.
  useLayoutEffect(() => {
    const { hash } = window.location
    if (homePath || !hash || !sections.some(([href]) => href === hash)) return
    const section = document.getElementById(hash.slice(1))
    if (!section) return
    section.tabIndex = -1
    section.focus({ preventScroll: true })
    section.scrollIntoView({ behavior: 'instant' })
  }, [homePath])

  useEffect(() => {
    const desktop = matchMedia('(min-width: 761px)')
    const dismiss = () => drawer.current?.close()
    desktop.addEventListener('change', dismiss)
    window.addEventListener('hashchange', dismiss)
    window.addEventListener('pagehide', dismiss)
    return () => {
      desktop.removeEventListener('change', dismiss)
      window.removeEventListener('hashchange', dismiss)
      window.removeEventListener('pagehide', dismiss)
    }
  }, [])

  function show() {
    // Safari does not always focus a tapped button. Save a real return target.
    opener.current.focus({ preventScroll: true })
    drawer.current.showModal()
    setOpen(true)
    closer.current.focus({ preventScroll: true })
  }

  function close() {
    drawer.current.close()
  }

  return <header className="personal-header">
    <nav className="personal-bar" aria-label="Main navigation">
      <Wordmark homePath={homePath} />
      <div className="desktop-destinations">
        <ThemeControl />
        <Destinations links={links} />
      </div>
      <button className="drawer-key" aria-label="Open menu" type="button" ref={opener}
        aria-haspopup="dialog" aria-controls="portfolio-menu" aria-expanded={open} onClick={show}>
        <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2" y="4" width="20" height="16" rx="4" /><path d="M15.25 4v16" />
        </svg>
      </button>
    </nav>
    <dialog ref={drawer} id="portfolio-menu" className="personal-drawer" aria-label="Portfolio menu"
      onClose={() => setOpen(false)}
      onKeyDown={event => {
        if (event.key === 'Escape' && event.target.closest('.theme-control[data-open="true"]')) event.preventDefault()
      }}>
      <div className="personal-bar">
        <Wordmark homePath={homePath} onClick={close} />
        {open && <ThemeControl />}
        <button type="button" className="drawer-key" aria-label="Close menu" ref={closer} onClick={close}>
          <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <path d="m5 5 14 14M19 5 5 19" />
          </svg>
        </button>
      </div>
      <nav aria-label="Portfolio destinations" className="drawer-destinations">
        <Destinations links={links} close={close} />
      </nav>
    </dialog>
  </header>
}
