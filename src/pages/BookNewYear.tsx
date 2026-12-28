import { useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, m } from '../lib/motion'
import { SITE } from '../config'
import { useSEO } from '../lib/seo'
import { track } from '../lib/analytics'
import { submitBooking, type BookingInput } from '../lib/supabase'
import { Countdown, Fireworks, PartySides } from '../components/NewYear'
import { money, NYE, NYE_COURSES, NYE_PACKAGES, NYE_SMALL_PRINT, nyeLive, timePassed, type NyePackageId } from '../data/nye'

type Errors = Partial<Record<'name' | 'phone' | 'email' | 'time' | 'cart' | 'deposit', string>>
type Cart = Record<NyePackageId, number>
const blank = { time: '', name: '', phone: '', email: '', notes: '', website: '', deposit: false }
const emptyCart: Cart = { adult: 0, child: 0, family: 0 }

const guestsIn = (c: Cart) => NYE_PACKAGES.reduce((s, p) => s + c[p.id] * p.guests, 0)

export default function BookNewYear() {
  useSEO("New Year's Eve", `Book ${NYE.title} at The Indian Table in Higher Walton, Preston: New Year's Eve, ${NYE.dateLabel}. £24.95 per adult, choose from our à la carte.`)
  const [f, setF] = useState(blank)
  const [cart, setCart] = useState<Cart>(emptyCart)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<'form' | 'review' | 'sending' | 'done'>('form')
  const [serverErr, setServerErr] = useState('')
  const [demo, setDemo] = useState(false)
  const started = useRef(false)
  const live = nyeLive()

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    if (!started.current) { started.current = true; track('book_start', { from: 'nye-form' }) }
    setF(p => ({ ...p, [k]: v }))
    setErrors(e => ({ ...e, [k]: undefined }))
  }

  // Reads the previous count inside the updater so rapid clicks each apply on top of the one before.
  const bump = (id: NyePackageId, delta: number) => {
    setCart(c => {
      const next = { ...c, [id]: Math.max(0, c[id] + delta) }
      return guestsIn(next) > NYE.maxGuests ? c : next
    })
    setErrors(e => ({ ...e, cart: undefined }))
  }

  const toBooking = (smooth = true) => document.getElementById('nye-form')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })

  // "Add" on a price card: add one, bring the form back if on the review step, scroll to it and highlight the row.
  const [flash, setFlash] = useState<NyePackageId | null>(null)
  const addFromCard = (id: NyePackageId) => {
    bump(id, 1)
    if (step === 'review') setStep('form')
    setFlash(id)
    window.setTimeout(() => setFlash(null), 2200)
    window.setTimeout(() => toBooking(), step === 'review' ? 350 : 0)
  }

  const chosen = NYE_PACKAGES.filter(p => cart[p.id] > 0)
  const guests = guestsIn(cart)
  const total = chosen.reduce((s, p) => s + cart[p.id] * p.price, 0)
  const summary = chosen.map(p => `${p.short} × ${cart[p.id]}`).join(', ')
  const timeLabel = NYE.times.find(t => t.value === f.time)?.label ?? ''

  const validate = (): boolean => {
    const e: Errors = {}
    if (!f.name.trim()) e.name = 'Please enter your name.'
    if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Please enter a valid mobile number.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = 'Please enter a valid email address.'
    if (!f.time) e.time = 'Please choose a time.'
    else if (NYE.times.find(t => t.value === f.time)?.full || timePassed(f.time)) e.time = 'Sorry, that time is no longer available. Please choose another.'
    if (!guests) e.cart = "Please add at least one guest -- you can't book with 0 guests."
    if (NYE.depositPercent && !f.deposit) e.deposit = 'Please acknowledge the deposit to continue.'
    setErrors(e)
    if (Object.keys(e).length) {
      setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus(), 0)
      return false
    }
    return true
  }

  const onReview = (ev: FormEvent) => { ev.preventDefault(); if (validate()) { setStep('review'); toBooking() } }

  const confirm = async () => {
    setStep('sending'); setServerErr('')
    const input: BookingInput = {
      name: f.name, phone: f.phone, email: f.email, party_size: guests, date: NYE.date, time: f.time,
      highchairs: 0, occasion: "New Year's Eve", notes: f.notes, marketing_consent: false,
      table: '', table_selections: `${summary} (total ${money(total)})`,
      children: chosen.reduce((s, p) => s + cart[p.id] * p.children, 0), website: f.website,
    }
    const res = await submitBooking(input)
    if (res.ok) { setDemo(!!res.demo); setStep('done'); track('book_complete', { party: guests, occasion: 'nye' }); toBooking(false) }
    else { setServerErr(res.error || 'Something went wrong.'); setStep('review') }
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`${k}-e`} className="err" role="alert">{errors[k]}</p>
  const aria = (k: keyof Errors) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-e` : undefined })

  return (
    <div className="nye">
      <section className="on-dark relative isolate overflow-hidden">
        <Fireworks />
        <div className="wrap relative grid items-center gap-8 py-10 md:py-14 lg:grid-cols-2">
          <div className="text-center lg:text-left">
            <p className="eyebrow mb-3">New Year's Eve • 31 December</p>
            <h1 className="!text-big md:!text-price">{NYE.title}</h1>
            <p className="mx-auto mt-4 max-w-xl text-page/85 lg:mx-0">Choose from our à la carte: poppadoms and chutney, a starter, a main, a side and a dessert. One clear price to see the year out.</p>
            {live && <Countdown className="mt-6" />}
            <p className="mt-5 text-small">
              Not booking for New Year's Eve? <a href={SITE.BOOKING_URL} className="font-bold underline" onClick={() => track('book_start', { from: 'nye-escape-hatch' })}>Book a regular table instead</a>
            </p>
          </div>
          <img src="/nye-feast.webp" alt="Balti dishes of curry and bowls of rice served to share" width={1122} height={572} className="w-full rounded-card border-2 border-[#D6AF5C] shadow-2xl" />
        </div>
      </section>

      <section className="on-dark relative isolate border-t border-gold/30 py-10 md:py-12">
        <div className="wrap">
          <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-display text-lead text-page">
            {NYE_COURSES.map((c, i) => <li key={c}>{i > 0 && <span aria-hidden="true" className="mr-3 text-gold">•</span>}{c}</li>)}
          </ul>
          <div className="mx-auto mt-6 grid max-w-4xl gap-4 sm:grid-cols-3">
            {NYE_PACKAGES.map(p => (
              <div key={p.id} className="card flex flex-col items-center !p-5 text-center">
                <h2 className="!text-lead">{p.label}</h2>
                <p className="mt-1 font-display text-price font-bold leading-none text-[#F3D68F]" style={{ fontVariantNumeric: 'lining-nums' }}>{money(p.price)}</p>
                <p className="mt-1 text-micro font-bold uppercase tracking-[0.18em] text-page/75">{p.unit}</p>
                <p className="mt-2 flex-1 text-small text-page/85">{p.id === 'adult' ? 'Choose from our à la carte' : p.sub}</p>
                {live && step !== 'done' && <button type="button" onClick={() => addFromCard(p.id)} className="btn-outline mt-4 w-full">Add to booking</button>}
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-small text-page/80">
            {NYE_SMALL_PRINT} • <a href="/menu/a-la-carte-menu.pdf" target="_blank" rel="noopener" className="font-bold text-[#F3D68F] underline" onClick={() => track('nye_menu_view')}>View the à la carte menu</a>
          </p>
        </div>
      </section>

      <section id="nye-form" className="on-dark nye-party relative isolate scroll-mt-16 overflow-clip border-t border-gold/30 pb-10 pt-44 md:pb-14 lg:pt-14">
        <PartySides />
        <Fireworks count={2} />
        {!live ? (
          <div className="wrap relative"><div className="card mx-auto max-w-xl text-center">
            <h2 className="!text-head">New Year's Eve has passed</h2>
            <p className="mt-4 text-page/85">Thank you for celebrating with us. We'd love to see you in the new year.</p>
            <a href={SITE.BOOKING_URL} className="btn-primary mt-6">Book a table</a>
          </div></div>
        ) : (
          <div className="wrap relative grid gap-6 lg:grid-cols-[1fr_320px]">
            <AnimatePresence mode="wait" initial={false}>
              {step === 'form' && (
                <m.form key="form" onSubmit={onReview} noValidate initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="card space-y-5 !p-5 md:!p-7">
                  <div>
                    <h2 className="!text-title">Book your table</h2>
                    <p className="text-small text-page/80">{NYE.dateLabel}</p>
                  </div>

                  <fieldset>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <legend className="label !mb-0">Who's coming?</legend>
                      <span className="text-small font-bold text-gold">{guests} {guests === 1 ? 'guest' : 'guests'} • {money(total)}</span>
                    </div>
                    <div className="space-y-2">
                      {NYE_PACKAGES.map(p => (
                        <div key={p.id} className="flex items-center gap-3 rounded-btn border border-gold/60 bg-black/20 px-3 py-2 transition-shadow duration-300"
                          style={{ boxShadow: flash === p.id ? '0 0 0 3px rgb(214 175 92), 0 0 22px rgb(214 175 92 / 0.55)' : 'none' }}>
                          <div className="min-w-0 flex-1">
                            <span className="block font-bold text-page">{p.label} <span className="font-normal text-gold">{money(p.price)}</span></span>
                            <span className="block text-small text-page/70">{p.id === 'adult' ? 'Five courses from the à la carte' : p.sub}</span>
                          </div>
                          <button type="button" aria-label={`Remove one ${p.label}`} onClick={() => bump(p.id, -1)} className="btn-outline !min-h-10 !w-10 shrink-0 !px-0">−</button>
                          <span className="w-6 text-center font-bold text-page">{cart[p.id]}</span>
                          <button type="button" aria-label={`Add one ${p.label}`} onClick={() => bump(p.id, 1)} disabled={guests + p.guests > NYE.maxGuests} className="btn-outline !min-h-10 !w-10 shrink-0 !px-0 disabled:opacity-40">+</button>
                        </div>
                      ))}
                    </div>
                    {guests + 1 > NYE.maxGuests && <p className="mt-2 text-small text-gold">For more than {NYE.maxGuests} guests, please call {SITE.phone}.</p>}
                    {err('cart')}
                  </fieldset>

                  <fieldset>
                    <legend className="label">Arrival time</legend>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {NYE.times.map(t => {
                        const off = t.full || timePassed(t.value)
                        return (
                          <label key={t.value} className="nye-choice">
                            <input type="radio" name="time" value={t.value} checked={f.time === t.value} disabled={off} onChange={() => set('time', t.value)} {...aria('time')} />
                            <span className={off ? 'line-through' : ''}>{t.label}</span>
                            {t.full && <span className="block text-micro uppercase">Full</span>}
                          </label>
                        )
                      })}
                    </div>
                    {err('time')}
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="name">Name</label>
                      <input id="name" autoComplete="name" className="field" value={f.name} onChange={e => set('name', e.target.value)} {...aria('name')} />
                      {err('name')}
                    </div>
                    <div>
                      <label className="label" htmlFor="phone">Mobile</label>
                      <input id="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" value={f.phone} onChange={e => set('phone', e.target.value)} {...aria('phone')} />
                      {err('phone')}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="email">Email</label>
                      <input id="email" type="email" autoComplete="email" className="field" value={f.email} onChange={e => set('email', e.target.value)} {...aria('email')} />
                      {err('email')}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="notes">Allergies or requests <span className="font-normal">(optional)</span></label>
                      <textarea id="notes" rows={2} maxLength={600} className="field" value={f.notes} onChange={e => set('notes', e.target.value)} />
                    </div>
                  </div>

                  {/* Honeypot: hidden from people, tempting to bots */}
                  <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} /></label></div>

                  {NYE.depositPercent > 0 && (
                    <div>
                      <label className="flex items-start gap-3 text-small text-page/90">
                        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 rounded" checked={f.deposit} onChange={e => set('deposit', e.target.checked)} {...aria('deposit')} />
                        <span>I acknowledge that a <strong className="text-gold">{NYE.depositPercent}% deposit</strong> is required to confirm this booking.</span>
                      </label>
                      {err('deposit')}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4">
                    <button type="submit" className="btn-primary !px-8 font-display !text-lead">Review your booking <span aria-hidden="true" className="ml-1">→</span></button>
                    <a href={SITE.phoneHref} className="btn-outline" onClick={() => track('phone_click', { from: 'book-nye' })}>Call to book</a>
                  </div>
                </m.form>
              )}

              {(step === 'review' || step === 'sending') && (
                <m.div key="review" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="card self-start">
                  <h2 className="!text-head">Check your booking</h2>
                  <dl className="mt-5 divide-y divide-gold/25">
                    {[
                      ['Date', NYE.dateLabel], ['Time', timeLabel],
                      ...chosen.map(p => [p.label, `${cart[p.id]} × ${money(p.price)}`]),
                      ['Guests', `${guests}`], ['Food total', money(total)], ['Name', f.name], ['Mobile', f.phone], ['Email', f.email],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 border-gold/25 py-3"><dt className="font-bold text-page">{k}</dt><dd className="break-all text-right text-page/85">{v}</dd></div>
                    ))}
                  </dl>
                  <p className="mt-2 text-small text-page/70">{NYE_SMALL_PRINT}</p>
                  {serverErr && (
                    <div role="alert" className="mt-5 rounded-btn border border-danger bg-page p-4 text-small font-semibold text-danger">
                      {serverErr} <a href={SITE.phoneHref} className="underline">Call {SITE.phone}</a> to book by phone.
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-4">
                    <button className="btn-primary" onClick={confirm} disabled={step === 'sending'}>{step === 'sending' ? 'Sending…' : 'Confirm my table'}</button>
                    <button className="btn-outline" onClick={() => setStep('form')} disabled={step === 'sending'}>Edit details</button>
                  </div>
                </m.div>
              )}

              {step === 'done' && (
                <m.div key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="card self-start text-center">
                  <p aria-hidden="true" className="text-price text-gold">✦</p>
                  <h2 className="!text-head">Thank you, {f.name.trim().split(' ')[0]}</h2>
                  <p className="mx-auto mt-4 max-w-md text-page/85">
                    We have your New Year's Eve request for <strong className="text-page">{guests}</strong> at <strong className="text-page">{timeLabel}</strong>: {summary}. The restaurant will confirm with you shortly.
                  </p>
                  {demo && <p className="mx-auto mt-4 max-w-md rounded-btn border border-dashed border-gold p-4 text-small font-semibold text-gold">Demo mode: Supabase is not connected yet, so no email was sent.</p>}
                  <p className="mt-5 text-small text-page/85">{SITE.address}<br />Need to change something? Call <a className="font-bold underline" href={SITE.phoneHref}>{SITE.phone}</a>.</p>
                  <a href={SITE.MAP_URL} target="_blank" rel="noopener" className="btn-primary mt-6" onClick={() => track('directions_click')}>Get directions</a>
                </m.div>
              )}
            </AnimatePresence>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div className="card !p-5">
                <h3 className="!text-lead">Your feast</h3>
                {chosen.length ? (
                  <ul className="mt-3 space-y-1 text-small text-page/85">
                    {chosen.map(p => <li key={p.id} className="flex justify-between gap-3"><span>{p.short} × {cart[p.id]}</span><span>{money(cart[p.id] * p.price)}</span></li>)}
                  </ul>
                ) : <p className="mt-2 text-small text-page/70">Add your guests to see the total.</p>}
                <p className="mt-3 flex justify-between border-t border-gold/40 pt-3 font-bold text-page"><span>Food total</span><span className="text-gold">{money(total)}</span></p>
                <p className="mt-1 text-micro uppercase tracking-wider text-page/60">Drinks & extras separate</p>
              </div>
              <div className="card !p-5 text-small text-page/85">
                <h3 className="!text-lead">Prefer to call?</h3>
                <p className="mt-2">Large party or a special request? Speak to us directly.</p>
                <a href={SITE.phoneHref} className="mt-2 inline-block font-bold text-page underline">{SITE.phone}</a>
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  )
}
