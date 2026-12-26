import { start } from './cubes.js?v=12'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

/* Nagłówki dzielą się na słowa, żeby każde mogło wjechać osobno */
function split() {
  for (const h of $$('.say')) {
    const text = h.textContent
    h.setAttribute('aria-label', text)
    h.replaceChildren(...text.split(' ').flatMap((word, i) => {
      const box = document.createElement('span'), inner = document.createElement('span')
      box.className = 'w'
      box.setAttribute('aria-hidden', 'true')
      inner.textContent = word
      inner.style.setProperty('--i', i)
      box.append(inner)
      return i ? [' ', box] : [box]
    }))
  }
}

/* Numer wersji i rozmiar z pliku, który czyta też launcher */
let info = null
function version() {
  if (!info?.version) return
  const mb = (info.size / 1048576).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 })
  $$('.ver').forEach(e => (e.textContent = info.size > 0 ? `${info.version}, ${mb} MB` : info.version))
}

/* Język: polski jest w HTML, angielski w data-en */
const tr = $$('[data-en]').map(e => [e, e.textContent, e.dataset.en]), lang = $('#lang')
function speak(l) {
  document.documentElement.lang = l
  for (const [e, pl, en] of tr) e.textContent = l === 'en' ? en : pl
  lang.textContent = l === 'en' ? 'PL' : 'EN'
  lang.setAttribute('aria-label', l === 'en' ? 'Przełącz na polski' : 'Switch to English')
  split()
  version()
}
let saved = null
try { saved = localStorage.getItem('trayz-lang') } catch {}
speak(saved ?? (/^pl/i.test(navigator.language) ? 'pl' : 'en'))
lang.onclick = () => {
  const l = document.documentElement.lang === 'pl' ? 'en' : 'pl'
  speak(l)
  try { localStorage.setItem('trayz-lang', l) } catch {}
}
if ($('.ver')) fetch('download/latest.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { info = j; version() }).catch(() => {})

/* Cennik wjeżdża przy pierwszym pokazaniu */
const price = $('#cennik')
if (price && !still) {
  price.classList.add('wait')
  const seen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    price.classList.remove('wait')
    seen.disconnect()
  }, { rootMargin: '0px 0px -18% 0px' })
  seen.observe(price)
}

/* Pył układa się w logo, a przy przewijaniu logo rozsypuje się w falę pod cennikiem */
const canvas = $('#cubes'), title = $('.hero h1')
/* Logo wypełnia miejsce nad nagłówkiem, więc nagłówek podaje, gdzie się zaczyna */
let edge = title?.offsetTop ?? 0
if (title) { const o = new ResizeObserver(() => { edge = title.offsetTop }); o.observe(title); o.observe($('.cta')); o.observe($('.hero')) }
const cubes = canvas && start(canvas, still, () => edge)
if (cubes) {
  let last = performance.now(), age = 0, at = 0, first = true
  const goal = () => Math.min(1, Math.max(0, scrollY / Math.max(1, price.offsetTop - innerHeight * 0.12)))
  const loop = now => {
    const dt = Math.min(0.1, (now - last) / 1000), to = goal()
    last = now
    age += dt
    at = first || still ? to : at + (to - at) * (1 - Math.exp(-dt * 7))
    first = false
    document.documentElement.style.setProperty('--p', at.toFixed(3))
    cubes.draw(Math.min(1, age / 1.9), at, now / 1000, dt)
    if (!document.hidden) requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(loop) } })
  requestAnimationFrame(loop)
}

/* Płynne przewijanie dopiero po wczytaniu, żeby link prosto do cennika działał też w karcie w tle */
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('soft'), 300))
