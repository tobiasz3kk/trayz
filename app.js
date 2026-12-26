import { start } from './crystal.js?v=1'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

/* Nagłówki dzielą się na litery, żeby każda mogła wjechać osobno */
function split() {
  for (const h of $$('.say')) {
    const text = h.textContent
    let n = 0
    h.setAttribute('aria-label', text)
    h.replaceChildren(...text.split(' ').flatMap((word, i) => {
      const box = document.createElement('span')
      box.className = 'w'
      box.setAttribute('aria-hidden', 'true')
      for (const c of word) {
        const letter = document.createElement('span')
        letter.textContent = c
        letter.style.setProperty('--i', n++)
        box.append(letter)
      }
      return i ? [' ', box] : [box]
    }))
  }
}

/* Ceny odliczają się od zera do wartości w tekście, np. „30 zł” albo „$8” */
function count(el) {
  const full = el.textContent, to = +full.match(/\d+/)[0], from = performance.now()
  if (!to || still) return
  const step = now => {
    const t = Math.min(1, (now - from) / 1300)
    if (el.dataset.full !== full) return
    el.textContent = full.replace(/\d+/, Math.round(to * (1 - (1 - t) ** 4)))
    if (t < 1) requestAnimationFrame(step)
  }
  el.dataset.full = full
  step(from)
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
  for (const [e, pl, en] of tr) { e.textContent = l === 'en' ? en : pl; delete e.dataset.full }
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
  document.documentElement.classList.add('quick')
  document.startViewTransition && !still ? document.startViewTransition(() => speak(l)) : speak(l)
  try { localStorage.setItem('trayz-lang', l) } catch {}
}
if ($('.ver')) fetch('download/latest.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { info = j; version() }).catch(() => {})

/* Każdy element wjeżdża, gdy sam pojawi się na ekranie */
const price = $('#cennik')
$$('.has, .pills, .cta').forEach(list => [...list.children].forEach((e, i) => e.style.setProperty('--n', i)))
if (!still) {
  const list = $$('.price .say, .soon, .card, .plan, .mods, footer.end, .text h2, .text p')
  $$('.plan').forEach((e, i) => e.style.setProperty('--d', 0.15 + i * 0.12))
  $$('.premium').forEach(e => e.style.setProperty('--d', 0.1))
  const seen = new IntersectionObserver(all => all.forEach(({ target: e, isIntersecting }) => {
    if (!isIntersecting) return
    seen.unobserve(e)
    e.classList.remove('hide')
    $$('.zero', e).concat(e.matches('.plan') ? $$('strong', e) : []).forEach(count)
    setTimeout(() => e.style.removeProperty('--d'), 1600)
  }), { rootMargin: '0px 0px -5% 0px' })
  for (const e of list) { e.classList.add('in', 'hide'); seen.observe(e) }
}

/* Karty pochylają się za myszą i świecą pod kursorem */
if (!still && matchMedia('(hover: hover)').matches) for (const c of $$('.card')) {
  c.addEventListener('pointermove', e => {
    const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height
    for (const [k, v] of [['--mx', x * 100 + '%'], ['--my', y * 100 + '%'], ['--tx', x * 2 - 1], ['--ty', y * 2 - 1]]) c.style.setProperty(k, v)
  })
  c.addEventListener('pointerleave', () => { c.style.setProperty('--tx', 0); c.style.setProperty('--ty', 0) })
}

/* Lista modułów */
const more = $('#more'), fold = $('#lists')
if (more) more.onclick = () => {
  const open = fold.classList.toggle('open')
  fold.inert = !open
  more.setAttribute('aria-expanded', open)
  if (open) setTimeout(() => fold.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }), 420)
}

/* Kryształy: logo na pierwszym ekranie, a po przewinięciu tło cennika */
const canvas = $('#logo'), title = $('.hero h1')
let edge = title?.offsetTop ?? 0
if (title) { const o = new ResizeObserver(() => { edge = title.offsetTop }); o.observe(title); o.observe($('.cta')); o.observe($('.hero')) }
const crystal = canvas && start(canvas, still, () => edge)
if (canvas && !crystal) document.body.classList.add('flat')
if (crystal) {
  let last = performance.now(), age = 0, at = scrollY, first = true
  const loop = now => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    age += dt
    at = first || still ? scrollY : at + (scrollY - at) * (1 - Math.exp(-dt * 8))
    first = false
    const way = Math.max(1, price.offsetTop - innerHeight * 0.08), down = Math.min(1, Math.max(0, at / way))
    document.documentElement.style.setProperty('--p', down.toFixed(3))
    crystal.draw(age, down, Math.max(0, at - way) / innerHeight, now / 1000, dt)
    if (!document.hidden) requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(loop) } })
  requestAnimationFrame(loop)
}

/* Płynne przewijanie dopiero po wczytaniu, żeby link prosto do cennika działał też w karcie w tle */
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('soft'), 300))
