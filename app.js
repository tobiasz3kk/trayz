const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b))

/* Język: polski jest w HTML, angielski w data-en */
const tr = $$('[data-en]').map(e => [e, e.textContent, e.dataset.en]), lang = $('#lang')
function speak(l) {
  document.documentElement.lang = l
  for (const [e, pl, en] of tr) e.textContent = l === 'en' ? en : pl
  lang.textContent = l === 'en' ? 'PL' : 'EN'
  lang.setAttribute('aria-label', l === 'en' ? 'Przełącz na polski' : 'Switch to English')
}
let saved = null
try { saved = localStorage.getItem('trayz-lang') } catch {}
if ((saved ?? (/^pl/i.test(navigator.language) ? 'pl' : 'en')) === 'en') speak('en')
lang.onclick = () => { const l = document.documentElement.lang === 'pl' ? 'en' : 'pl'; speak(l); version(); try { localStorage.setItem('trayz-lang', l) } catch {} }

/* Numer wersji i rozmiar z pliku, który czyta też launcher */
let info = null
function version() {
  if (!info?.version) return
  const mb = (info.size / 1048576).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 })
  $$('.ver').forEach(e => (e.textContent = info.size > 0 ? `${info.version}, ${mb} MB` : info.version))
}
fetch('download/latest.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { info = j; version() }).catch(() => {})

const nav = $('.nav'), onScroll = () => nav.classList.toggle('on', scrollY > 40)
addEventListener('scroll', onScroll, { passive: true }); onScroll()

/* Niebo: nowy film wchodzi na stary i dopiero potem stary znika */
let sky = $('#sky'), hero = true
const run = v => { if (still) v.pause(); else v.play().catch(() => {}) }
const skies = $$('[data-sky]')
skies.forEach(b => (b.onclick = () => {
  press(skies, b)
  document.documentElement.style.setProperty('--sky', b.dataset.c)
  const old = $$('.sky video'), v = document.createElement('video')
  Object.assign(v, { muted: true, loop: true, playsInline: true, className: 'new', poster: `media/${b.dataset.sky}.webp`, src: `media/${b.dataset.sky}.mp4` })
  $('.sky').append(v); sky = v; run(v)
  const im = new Image(); im.src = v.poster
  im.decode().catch(() => {}).then(() => { v.offsetWidth; v.classList.remove('new'); setTimeout(() => old.forEach(o => { o.pause(); o.removeAttribute('src'); o.load(); o.remove() }), 750) })
}))
if (still) { sky.removeAttribute('autoplay'); sky.pause() }
new IntersectionObserver(([e]) => { hero = e.isIntersecting; hero ? run(sky) : sky.pause() }).observe($('.hero'))

$('#cmp').oninput = e => e.target.parentElement.style.setProperty('--x', e.target.value + '%')

/* Galerie z jednym dużym obrazem */
$$('[data-view]').forEach(v => {
  const img = $(':scope > img', v), list = $$('[data-img]', v)
  let want = ''
  list.forEach(b => (b.onclick = async () => {
    press(list, b); want = b.dataset.img
    const n = new Image(); n.src = want; img.classList.add('wait')
    await n.decode().catch(() => {})
    if (want === b.dataset.img) { img.src = want; img.classList.remove('wait') }
  }))
})

/* Peleryny: jeden film naraz, nakładany na postać 3D */
const doll = $('.doll'), film = document.createElement('video'), capes = $$('[data-cape]')
Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto' })
let player = null, now = capes[0], near = false
function wear() {
  const { cape, c } = now.dataset
  doll.style.setProperty('--cape', c); $('#flat').src = `media/cape-${cape}.webp`
  if (!player) return
  const id = now, im = new Image(); im.src = `media/cape-${cape}.webp`
  im.decode().then(() => {
    if (id !== now) return
    player.cape(im, c); if (still) return
    film.src = `media/cape-${cape}.mp4`
    film.onplaying = () => { if (id === now) player.cape(film, c) }
    if (near) film.play().catch(() => {})
  }).catch(() => {})
}
capes.forEach(b => (b.onclick = () => { press(capes, b); now = b; wear() }))
new IntersectionObserver(async ([e]) => {
  near = e.isIntersecting
  if (near && !player && !doll.dataset.load) {
    doll.dataset.load = 1
    try { player = (await import('./player.min.js')).mount($('#doll'), { skin: 'media/steve.png', still }); wear(); setTimeout(() => doll.classList.add('ok'), 500) } catch { /* bez WebGL zostaje płaska peleryna */ }
  }
  player?.pause(!near); near && player && !still ? film.play().catch(() => {}) : film.pause()
}, { rootMargin: '300px' }).observe(doll)
