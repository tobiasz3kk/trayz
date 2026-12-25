import { start } from './cubes.js?v=5'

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

/* Pył układa się w logo, a potem kostki reagują na mysz i kliknięcie */
const canvas = $('#cubes'), cubes = canvas && start(canvas, still)
if (cubes) {
  let last = performance.now(), age = 0
  const loop = now => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    age += dt
    cubes.draw(Math.min(1, age / 1.9), now / 1000, dt)
    if (!document.hidden) requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(loop) } })
  requestAnimationFrame(loop)
  addEventListener('pointerdown', e => { if (!e.target.closest('a, button')) cubes.hit() })
}
