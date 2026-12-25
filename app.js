const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x) }

/* Nagłówek wjeżdża słowo po słowie */
const h1 = $('h1')
function split() {
  const text = h1.textContent
  h1.setAttribute('aria-label', text)
  h1.replaceChildren(...text.split(' ').flatMap((word, i) => {
    const box = document.createElement('span'), inner = document.createElement('span')
    box.className = 'w'
    box.setAttribute('aria-hidden', 'true')
    inner.textContent = word
    inner.style.setProperty('--i', i)
    box.append(inner)
    return i ? [' ', box] : [box]
  }))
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

/* Filmy ładują się tuż przed wejściem na ekran i grają tylko wtedy, gdy je widać */
const size = matchMedia('(max-width: 760px)').matches ? '-s.mp4' : '.mp4' // telefon dostaje lżejsze filmy
const load = v => { if (!still && !v.getAttribute('src') && v.dataset.src) { v.preload = 'auto'; v.src = 'one' in v.dataset ? v.dataset.src : v.dataset.src.replace('.mp4', size) } }
const run = v => { if (still) return; load(v); if (v.paused) v.play().catch(() => {}) }
const seen = (el, f, margin = '0px') => new IntersectionObserver(l => f(l.at(-1).isIntersecting), { rootMargin: margin }).observe(el)
const heroFilm = $('.hero video'), endFilm = $('.end video')
if (still) { heroFilm.removeAttribute('autoplay'); heroFilm.pause() }
seen($('.hero'), on => (on ? run(heroFilm) : heroFilm.pause()))
seen($('.end'), on => (on ? run(endFilm) : endFilm.pause()), '300px')

/* Minecraft i Trayz to jeden film: u góry zwykła gra, pod nią ta sama scena z Trayz, więc obie strony zawsze są równo */
const wipe = $('.wipe'), wc = $('.wipe canvas'), g = wc.getContext('2d'), both = document.createElement('video'), first = new Image()
Object.assign(both, { muted: true, loop: true, playsInline: true, preload: 'none' })
let wipeX = 0, wipeOn = false
function drawWipe() {
  const s = both.readyState > 1 ? both : first.complete && first.naturalWidth ? first : null
  if (!s) return
  const w = s.videoWidth || s.naturalWidth, h = (s.videoHeight || s.naturalHeight) / 2, W = wc.width, H = wc.height
  // na telefonie obraz jest przycięty z boków, więc granica liczy się od widocznej części
  const see = Math.min(1, wc.clientWidth / wc.clientHeight / (W / H)), c = Math.round(W * (0.5 - see / 2 + see * wipeX))
  if (c < W) g.drawImage(s, 0, 0, w, h, 0, 0, W, H)
  if (c > 0) g.drawImage(s, 0, h, (w * c) / W, h, 0, 0, c, H)
}
first.onload = drawWipe
seen(wipe, on => {
  wipeOn = on
  if (on && !first.src) {
    first.src = 'media/both.webp'
    if (!still) { both.preload = 'auto'; both.src = 'media/both' + size }
  }
  if (on && !still) both.play().catch(() => {})
  else both.pause()
}, '600px')

/* Trzy sceny na jednym ekranie */
const stage = $('.stage'), reel = $$('.reel video'), acts = $$('.acts article'), bars = $$('.bars i')
let act = 0, stageOn = false
function show(n) {
  if (n === act) return
  act = n
  reel.forEach((v, i) => v.classList.toggle('on', i === n))
  acts.forEach((a, i) => a.classList.toggle('on', i === n))
  if (reel[n].readyState && !still) reel[n].currentTime = 0
  play()
}
function play() {
  reel.forEach((v, i) => {
    if (stageOn && i === act) run(v)
    else setTimeout(() => (i !== act || !stageOn) && v.pause(), 700)
  })
}
seen(stage, on => { stageOn = on; if (on) reel.forEach(load); play() }, '700px')

/* Jedna pętla dla przewijania. Wartości doganiają pasek miękko, więc kółko myszy nie szarpie obrazem */
const hero = $('.hero'), film = $('.film'), copy = $('.hero .copy'), tilt = $('.tilt'), shot = $('.tilt img'), mini = $('.mini'), pin = $('.wipe .pin')
const soft = {}
const go = (k, v, dt) => (soft[k] = still || soft[k] === undefined || Math.abs(v - soft[k]) < 0.0005 ? v : soft[k] + (v - soft[k]) * (1 - Math.exp(-dt * 11)))
const pass = (el, vh) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - vh)) }
const put = (el, k, v) => el.style.setProperty(k, v.toFixed(4))
let last = performance.now()
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000), vh = innerHeight
  last = now
  mini.classList.toggle('show', scrollY > vh * 0.7)
  if (scrollY < vh * 2) { const p = go('hero', pass(hero, vh), dt); put(film, '--p', p); put(copy, '--p', p) }
  if (wipeOn) {
    wipeX = ease((go('wipe', pass(wipe, vh), dt) - 0.14) / 0.62)
    put(pin, '--x', wipeX)
    put(pin, '--e', clamp(Math.min(wipeX * 30, (1 - wipeX) * 30)))
    put(pin, '--t', ease((wipeX - 0.42) / 0.2))
    drawWipe()
  }
  if (stageOn) {
    const p = go('stage', pass(stage, vh), dt) * reel.length
    show(Math.min(reel.length - 1, Math.floor(p)))
    bars.forEach((b, i) => put(b, '--b', clamp(p - i)))
  }
  const top = tilt.getBoundingClientRect().top
  if (top < vh * 1.3 && top > -vh * 2) put(shot, '--p', go('tilt', ease((vh - top) / (vh * 0.75)), dt))
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
$$('.up').forEach(e => io.observe(e))

/* Peleryny: jeden film naraz, nakładany na postać 3D. Dopóki nikt nie kliknie, zmieniają się same */
const doll = $('.doll'), cloth = document.createElement('video'), capes = $$('[data-cape]')
Object.assign(cloth, { muted: true, loop: true, playsInline: true, preload: 'auto' })
let player = null, now = capes[0], near = false, touched = still, wait = 0
function wear(spin) {
  const id = now, { cape, c } = id.dataset
  capes.forEach(b => b.setAttribute('aria-pressed', b === id))
  doll.style.setProperty('--cape', c)
  $('#flat').src = `media/cape-${cape}.webp`
  $('#cape-name').textContent = id.getAttribute('aria-label')
  if (!player) return
  const im = new Image()
  im.src = `media/cape-${cape}.webp`
  im.decode().then(() => {
    if (id !== now) return
    if (spin && !still) player.spin()
    // nowa peleryna wchodzi, gdy postać jest odwrócona przodem
    setTimeout(() => {
      if (id !== now) return
      player.cape(im, c)
      if (still) return
      cloth.src = `media/cape-${cape}.mp4`
      cloth.onplaying = () => { if (id === now) player.cape(cloth, c) }
      if (near) cloth.play().catch(() => {})
    }, spin && !still ? 470 : 0)
  }).catch(() => {})
}
capes.forEach(b => (b.onclick = () => { touched = true; if (b !== now) { now = b; wear(true) } }))
doll.addEventListener('pointerdown', () => (touched = true))
setInterval(() => {
  if (touched || !near || !player || document.hidden) { wait = 0; return }
  if (++wait < 4) return
  wait = 0
  now = capes[(capes.indexOf(now) + 1) % capes.length]
  wear(true)
}, 1000)
seen(doll, async on => {
  near = on
  if (on && !doll.dataset.load) {
    doll.dataset.load = 1
    try {
      player = (await import('./player.min.js?v=2')).mount($('#doll'), { skin: 'media/steve.png', still })
      wear()
      setTimeout(() => doll.classList.add('ok'), 500)
    } catch { /* bez WebGL zostaje płaska peleryna */ }
  }
  player?.pause(!near)
  if (near && player && !still) cloth.play().catch(() => {})
  else cloth.pause()
}, '300px')
