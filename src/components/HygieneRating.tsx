import { m, useInView, useReducedMotion } from '../lib/motion'
import { useRef } from 'react'

// Food Hygiene Rating 5 (Very Good). Drawn in-house, not the official FSA artwork.
// "band": full-width showcase strip with an animated ring, stars and shine (plays once in view).
// "compact": small static version for dark surfaces such as the footer.
const STARS = [0, 1, 2, 3, 4]

export function HygieneBand() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-15% 0px' })
  const reduce = useReducedMotion()
  const go = inView || !!reduce
  const t = (d: number) => (reduce ? { duration: 0 } : { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] as const })

  return (
    <section aria-label="Food hygiene rating" className="border-y border-line bg-sunken">
      <div ref={ref} className="wrap flex flex-col items-center gap-5 py-8 text-center sm:flex-row sm:justify-center sm:gap-8 sm:py-10 sm:text-left">
        <div role="img" aria-label="Food Hygiene Rating: 5 out of 5, Very Good" className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgb(var(--brand) / 0.12)" strokeWidth="6" />
            <m.circle
              cx="60" cy="60" r="54" fill="none" stroke="rgb(var(--gold))" strokeWidth="6" strokeLinecap="round"
              pathLength={1} strokeDasharray={1}
              initial={{ strokeDashoffset: reduce ? 0 : 1 }}
              animate={{ strokeDashoffset: go ? 0 : 1 }}
              transition={reduce ? { duration: 0 } : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <m.div
            aria-hidden="true"
            initial={{ scale: reduce ? 1 : 0.6, opacity: reduce ? 1 : 0 }}
            animate={go ? { scale: 1, opacity: 1 } : {}}
            transition={t(0.3)}
            className="absolute inset-[14px] flex items-center justify-center overflow-hidden rounded-full bg-brand font-display text-[3rem] font-bold leading-none text-gold shadow-lg"
          >
            5
            {!reduce && <span className="hyg-shine" />}
          </m.div>
        </div>
        <div>
          <p className="eyebrow mb-1">Food Hygiene Rating</p>
          <div aria-hidden="true" className="flex justify-center gap-1 text-title leading-none text-gold sm:justify-start">
            {STARS.map(i => (
              <m.span
                key={i}
                initial={{ opacity: reduce ? 1 : 0, scale: reduce ? 1 : 0.2, rotate: reduce ? 0 : -40 }}
                animate={go ? { opacity: 1, scale: 1, rotate: 0 } : {}}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 14, delay: 0.5 + i * 0.12 }}
              >★</m.span>
            ))}
          </div>
          <p className="mt-2 font-display text-head font-semibold text-brand">5 - Very Good</p>
          <p className="text-small text-ink/75">The highest food hygiene rating, so you can relax and enjoy your meal.</p>
        </div>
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
