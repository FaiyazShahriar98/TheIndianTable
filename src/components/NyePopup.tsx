import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { track } from '../lib/analytics'
import { money, NYE, NYE_PACKAGES, nyeLive } from '../data/nye'
import { Fireworks } from './NewYear'

// Pages where a promo popup would be out of place: the New Year's Eve page itself, and the legal pages.
const QUIET = ['/new-years-eve', '/privacy', '/terms', '/cookies', '/allergens']
const SHOW_AFTER_MS = 1200
const DISMISSED = 'tit_nye_popup_dismissed'
const SEEN_THIS_SESSION = 'tit_nye_popup_seen'

const read = (store: Storage | undefined, k: string) => { try { return store?.getItem(k) ?? null } catch { return null } }
const write = (store: Storage | undefined, k: string, v: string) => { try { store?.setItem(k, v) } catch { /* storage unavailable */ } }

// Once per session, and once dismissed it stays away for a day.
function alreadyHandled() {
  if (read(window.sessionStorage, SEEN_THIS_SESSION)) return true
  const t = Number(read(window.localStorage, DISMISSED))
  return t > 0 && Date.now() - t < 86_400_000
}

/**
 * New Year's Eve promo popup. Accessible dialog: Esc and the overlay close it, focus is moved in and trapped,
 * background scroll is locked, and focus returns where it was.
 */
export default function NyePopup() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (QUIET.includes(pathname) || !nyeLive() || alreadyHandled()) return
    const t = window.setTimeout(() => {
      if (alreadyHandled()) return
      write(window.sessionStorage, SEEN_THIS_SESSION, '1')
      returnTo.current = document.activeElement as HTMLElement | null
      setOpen(true)
      track('nye_popup_view')
    }, SHOW_AFTER_MS)
    return () => window.clearTimeout(t)
  }, [pathname])

  const close = useCallback((how: 'x' | 'esc' | 'overlay' | 'cta') => {
    write(window.localStorage, DISMISSED, String(Date.now()))
    setOpen(false)
    track(how === 'cta' ? 'nye_popup_click' : 'nye_popup_dismiss', { how })
  }, [])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    card.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      document.body.style.overflow = prev
      returnTo.current?.focus?.()
    }
  }, [open])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close('esc'); return }
    if (e.key !== 'Tab' || !card.current) return
    const items = [...card.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
    if (!items.length) return
    const first = items[0], last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  if (!open) return null
  const [adult, child, family] = NYE_PACKAGES
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={e => { if (e.target === e.currentTarget) close('overlay') }}
    >
      <div
        ref={card} role="dialog" aria-modal="true" aria-labelledby="nye-popup-title" onKeyDown={onKeyDown}
        className="nye nye-pop relative isolate my-auto w-full max-w-sm overflow-hidden rounded-[22px] border-2 border-[#D6AF5C] text-center shadow-2xl"
      >
        <button
          type="button" onClick={() => close('x')} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-[#D6AF5C]/70 bg-black/50 text-3xl leading-none text-[#F3D68F] transition-colors hover:bg-black/70"
        >×</button>

        <img src="/nye-feast.webp" alt="Curries and rice served to share" width={1122} height={572} className="h-40 w-full border-b-2 border-[#D6AF5C] object-cover" />
        <div className="relative px-6 pb-7 pt-5">
          <Fireworks count={3} />
          <div className="relative">
            <p className="eyebrow">New Year's Eve • 31 December</p>
            <h2 id="nye-popup-title" className="mt-2 !text-head">{NYE.title}</h2>
            <p className="mt-2 font-display text-price font-bold leading-none text-[#F3D68F]" style={{ fontVariantNumeric: 'lining-nums' }}>{money(adult.price)}</p>
            <p className="text-micro font-bold uppercase tracking-[0.18em] text-page/80">per adult</p>
            <p className="mt-3 text-small text-page/90">Children {money(child.price)} (ages 4–11)<br />{family.label} {money(family.price)}</p>
            <Link to="/new-years-eve" data-autofocus onClick={() => close('cta')} className="btn-primary mt-5 !px-8 font-display !text-lead">Book your table</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
