import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { usePauseOffscreen } from './ui'

const BURSTS = [
  { x: '8%', y: '14%', size: 190, color: '#F3D68F', delay: 0 },
  { x: '88%', y: '10%', size: 230, color: '#FFFFFF', delay: 1.3 },
  { x: '72%', y: '58%', size: 140, color: '#D6AF5C', delay: 2.4 },
  { x: '22%', y: '70%', size: 150, color: '#FF9D7A', delay: 3.1 },
  { x: '52%', y: '6%', size: 120, color: '#8FE3C0', delay: 0.7 },
]

/** Fireworks bursting behind a section. Pure SVG + CSS, paused off-screen, still for reduced motion. Decorative only. */
export function Fireworks({ count = BURSTS.length }: { count?: number }) {
  const ref = usePauseOffscreen<HTMLDivElement>()
  return (
    <div ref={ref} className="fireworks" aria-hidden="true">
      {BURSTS.slice(0, count).map(b => (
        <svg key={b.x + b.y} viewBox="-50 -50 100 100" className="burst" style={{ left: b.x, top: b.y, width: b.size, height: b.size, color: b.color, '--delay': `${b.delay}s` } as CSSProperties}>
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 22.5})`} stroke="currentColor" strokeLinecap="round">
              <line y1={-18} y2={i % 2 ? -34 : -42} strokeWidth="1.3" />
              <line y1={i % 2 ? -40 : -48} y2={i % 2 ? -40.5 : -48.5} strokeWidth="2.6" />
            </g>
          ))}
        </svg>
      ))}
    </div>
  )
}

/** Balloons, ribbons, stars and gifts down both sides (cut from the client's mock-up). On desktop they stay
 *  on screen while the guest scrolls the form; on phones they sit in the top corners. Decorative only. */
export function PartySides() {
  return (
    <div className="party" aria-hidden="true">
      <div className="party-view">
        <img src="/nye/party-left.webp" alt="" width={318} height={846} loading="lazy" decoding="async" className="party-side party-left" />
        <img src="/nye/party-right.webp" alt="" width={306} height={846} loading="lazy" decoding="async" className="party-side party-right" />
      </div>
    </div>
  )
}

const MIDNIGHT = Date.UTC(2027, 0, 1) // the UK is on GMT in winter

/** Live countdown to midnight on New Year's Eve. */
export function Countdown({ className = '' }: { className?: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])
  const s = Math.max(0, Math.floor((MIDNIGHT - now) / 1000))
  const parts: [string, number][] = [['Days', Math.floor(s / 86400)], ['Hours', Math.floor(s / 3600) % 24], ['Mins', Math.floor(s / 60) % 60], ['Secs', s % 60]]
  return (
    <div className={className}>
      <p className="text-micro font-bold uppercase tracking-[0.18em] text-gold">Counting down to midnight</p>
      <div className="mt-2 inline-flex gap-2" role="timer" aria-label={`${parts[0][1]} days and ${parts[1][1]} hours until 2027`}>
        {parts.map(([label, value]) => (
          <span key={label} aria-hidden="true" className="w-16 rounded-btn border border-gold/50 bg-black/30 py-2 text-center">
            <span className="block font-display text-title font-bold text-page" style={{ fontVariantNumeric: 'tabular-nums lining-nums' }}>{String(value).padStart(2, '0')}</span>
            <span className="block text-micro uppercase tracking-wider text-page/70">{label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
