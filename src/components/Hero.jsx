import './Hero.css'

// A personal location mark, independent of the research data and map renderer.
function GlassWorld() {
  return <div className="glass-world" aria-hidden="true">
    <div className="orbital-ring ring-one" /><div className="orbital-ring ring-two" />
    <div className="world-orb">
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <defs>
          <linearGradient id="etched-coast" x1="0" y1="0" x2=".75" y2="1">
            <stop offset="0" /><stop offset="1" />
          </linearGradient>
          <pattern id="engraving" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
            <path d="M0 0v5" strokeWidth="1" opacity=".45" />
          </pattern>
          <path id="coast" d="M108 79H191V159L294 263l-4 10-5 7 2 6-7 5-1 11 4 4-3 5-56 6-1-12-8-14-7-3-4-8-8 1-6-8-7-1-9-7-18-4-1-8 3-3 1-8-9-10-3-12-5-5 2-8-5-6 5-6-3-6-10 1-7-12 3-5-2-7-4 3-4-6-3-12-5-6 2-10-5-11 3-8-7-9 7-13 1-7Z" />
        </defs>
        <g opacity=".32" transform="rotate(-18 200 200)">
          <circle cx="200" cy="200" r="183"/>
          {[50,97,139,170].map(r=><ellipse key={r} cx="200" cy="200" rx={r} ry="183"/>)}
          {[53,105,151].map(r=><ellipse key={r} cx="200" cy="200" ry={r} rx="183"/>)}
          <path d="M18 200h364M200 18v364" />
        </g>
        <use href="#coast" fill="url(#etched-coast)" fillOpacity=".66" strokeWidth="2" />
        <use href="#coast" fill="url(#engraving)" />
        <circle cx="198" cy="216" r="13" strokeWidth="2" />
        <circle cx="198" cy="216" r="6" fill="currentColor" />
      </svg>
      <span className="orb-highlight" />
    </div>
    <span className="world-satellite satellite-jade" />
    <span className="home-pin">Visalia, CA</span>
  </div>
}

function Direction({ external = false }) {
  return <svg className="direction" width="18" height="18" viewBox="0 0 20 20" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={external ? 'M4 16 16 4M5 4h11v11' : 'M4 4l12 12M5 16h11V5'} />
  </svg>
}

function StudyLinks() {
  return <nav className="study-links" aria-label="Research shortcuts">
    <span className="eyebrow">Research</span>
    <a href="#ookla">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="m3 7 9-3 9 3 8-3v21l-8 3-9-3-9 3zM12 4v21M21 7v21" />
        <path strokeDasharray="2 3" d="M7 12q7 1 9 6t9 2" />
      </svg>
      <span>California mobile broadband<small>Interactive atlas and analysis</small></span>
      <Direction />
    </a>
    <a href="#chicago">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 5h22v22H5zM16 5v22M5 16h22" />
        <path fill="currentColor" stroke="none" opacity=".5" d="M7 7h7v7H7zM18 18h7v7h-7z" />
      </svg>
      <span>Chicago arrest classification<small>Model evaluation and notebook</small></span>
      <Direction />
    </a>
  </nav>
}

export default function Hero() {
  return <section id="home" className="hero section-width">
    <div className="hero-copy">
      <p className="eyebrow"><span className="status-dot" /> OPEN TO DATA & APPLIED AI ROLES</p>
      <h1>Christian<br /><span>Olivares-Rodriguez.</span></h1>
      <h2>Curiosity, made useful.</h2>
      <p className="hero-subtitle">I’m an ASU data science graduate and founder of CO³ Labs. I work with Python, SQL, and machine learning. I’ve mapped mobile speeds and built tools for students and church volunteers.</p>
      <div className="hero-cta">
        <a href="#projects" className="button button-primary">View software</a>
        <a href="/Christian_Olivares_Rodriguez_Resume.pdf" className="text-link" target="_blank" rel="noopener noreferrer">View my résumé <Direction external /></a>
      </div>
    </div>
    <GlassWorld />
    <StudyLinks />
  </section>
}
