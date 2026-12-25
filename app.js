import { start } from './cubes.js?v=3'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = x => Math.min(1, Math.max(0, x))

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
fetch('download/latest.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { info = j; version() }).catch(() => {})

/* Kostki idą za przewijaniem: każda scena ma swój kształt, a przejście trwa tam, gdzie jedna scena oddaje miejsce drugiej */
const cubes = start($('#cubes'), still), acts = $$('[data-at]'), mini = $('.mini')
let at = 0, last = performance.now(), born = last
function goal(vh) {
  let g = +acts[0].dataset.at
  for (let i = 1; i < acts.length; i++) {
    const top = acts[i].getBoundingClientRect().top
    if (top < vh) g = +acts[i - 1].dataset.at + clamp((vh * 0.95 - top) / (vh * 0.8))
    else break
  }
  return g
}
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000), vh = innerHeight
  last = now
  mini.classList.toggle('show', scrollY > vh * 0.6)
  const g = goal(vh), intro = clamp((now - born) / 1900)
  if (intro < 1 && g < 1.05) at = still ? 1 : intro
  else at += (g - at) * (still ? 1 : 1 - Math.exp(-dt * 7))
  cubes?.draw(at, now / 1000, dt, 1 - 0.72 * clamp(1 - Math.abs(at - 6) * 2))
  if (!document.hidden) requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(loop) } })
requestAnimationFrame(loop)
addEventListener('pointerdown', e => { if (!e.target.closest('a, button, summary')) cubes?.hit() })

// na telefonie tekst stoi pod kształtem, więc chowa się, zanim na niego najedzie
const io = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('in', e.isIntersecting || !!e.target.closest('.ask') && e.boundingClientRect.top < 0)), { rootMargin: innerWidth < innerHeight ? '-46% 0px -6% 0px' : '-10% 0px -8% 0px' })
$$('.act .say, .act .up, .ask .say').forEach(e => io.observe(e))
