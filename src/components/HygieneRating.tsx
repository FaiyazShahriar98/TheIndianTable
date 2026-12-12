import { m, useInView, useReducedMotion } from '../lib/motion'
import { useRef } from 'react'

// Food Hygiene Rating 5 (Very Good). Drawn in-house, not the official FSA artwork.
// "band": full-width showcase strip with an animated ring, stars and shine (plays once in view).
// "compact": small static version for dark surfaces such as the footer.
const STARS = [0, 1, 2, 3, 4]

export function HygieneBand() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10% 0px' })
  const reduce = useReducedMotion()
  const go = inView || !!reduce

  return (
    <section aria-label="Food hygiene rating" className="border-y border-line bg-sunken">
      <div
        ref={ref}
        role="img"
        aria-label="Food Hygiene Rating: 5 out of 5, Very Good"
        className="wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-3.5"
      >
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-display text-lead font-bold leading-none text-gold">5</span>
        <span aria-hidden="true" className="text-small font-bold uppercase tracking-[0.14em] text-brand">Food Hygiene Rating</span>
        <span aria-hidden="true" className="flex gap-0.5 text-lead leading-none text-gold">
          {STARS.map(i => (
            <m.span
              key={i}
              initial={{ opacity: reduce ? 1 : 0, scale: reduce ? 1 : 0.2 }}
              animate={go ? { opacity: 1, scale: 1 } : {}}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 14, delay: 0.15 + i * 0.1 }}
            >★</m.span>
          ))}
        </span>
      </div>
    </section>
  )
}

export default function HygieneRating({ className = '' }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Food Hygiene Rating: 5 out of 5, Very Good"
      className={`inline-flex items-center gap-3 rounded-card border border-gold/50 bg-page/10 px-4 py-2.5 ${className}`}
    >
      <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold font-display text-[1.75rem] font-bold leading-none text-brand">5</span>
      <span className="text-left leading-tight">
        <span className="block text-micro font-bold uppercase tracking-[0.18em] text-gold">Food Hygiene Rating</span>
        <span aria-hidden="true" className="block text-lead tracking-widest text-gold">★★★★★</span>
        <span className="block text-small font-semibold">5 - Very Good</span>
      </span>
    </div>
  )
}
