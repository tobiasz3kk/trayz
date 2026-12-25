// Postać 3D z peleryną. Budowanie: patrz tools/README.md, wynik trafia do player.min.js
import * as T from 'three'
import { SkinViewer, IdleAnimation } from 'skinview3d'

const K = 16 // skala tekstury peleryny: siatka 64x32 razy K

export function mount(canvas, { skin, still }) {
  const s = new SkinViewer({ canvas, width: 520, height: 640, pixelRatio: Math.min(2, devicePixelRatio || 1), zoom: 0.8, fov: 32 })
  s.controls.enableZoom = false
  s.controls.enablePan = false
  s.controls.minPolarAngle = Math.PI * 0.35
  s.controls.maxPolarAngle = Math.PI * 0.58
  s.globalLight.intensity = 1.5
  s.cameraLight.intensity = 0.6
  const light = (c, i, x, y, z) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); s.scene.add(l); return l }
  light('#fff', 1.7, 30, 60, 50)
  light('#fff', 1.1, -30, 50, -50)
  const rim = light('#9B6BFF', 2.6, 50, 20, -30)
  const back = Math.PI + 0.45 // plecami do kamery, lekko bokiem
  let turn = 0, before = 0 // turn: 1 na początku obrotu, 0 na końcu
  s.playerWrapper.rotation.y = back
  if (!still) { s.animation = new IdleAnimation(); s.animation.speed = 0.9 }

  let src = null, color = '#222', next = 0, last = null
  const paint = () => {
    const c = s.capeCanvas, g = c.getContext('2d')
    if (c.width !== 64 * K) { c.width = 64 * K; c.height = 32 * K }
    g.fillStyle = color
    g.fillRect(0, 0, 22 * K, 17 * K)
    g.drawImage(src, K, K, 10 * K, 16 * K)
    g.drawImage(src, 12 * K, K, 10 * K, 16 * K)
    if (!s.capeTexture || !s.playerObject.cape.visible || s.capeTexture.image !== c) {
      s.loadCape(c)
      s.capeTexture.magFilter = s.capeTexture.minFilter = T.LinearFilter
    }
    s.capeTexture.needsUpdate = true
  }
  const draw = s.render.bind(s)
  s.render = () => {
    const t = performance.now() / 1000
    if (src && t >= next && (src !== last || !still)) { next = t + 1 / 25; last = src; paint() }
    const c = s.playerObject.cape
    if (!still) { c.rotation.x = 0.2 + Math.sin(t * 1.35) * 0.05 + Math.sin(t * 2.3 + 1) * 0.02; c.rotation.z = Math.sin(t * 0.9) * 0.015 }
    if (turn > 0) {
      turn = Math.max(0, turn - Math.min(0.05, t - before) / 0.95)
      const u = 1 - turn
      s.playerWrapper.rotation.y = back + Math.PI * 2 * u * u * u * (u * (u * 6 - 15) + 10)
    }
    before = t
    draw()
  }
  s.loadSkin(skin, { model: 'default' })
  return {
    /** src: obraz albo grający film z peleryną */
    cape(el, c) { src = el; color = `color-mix(in srgb, ${c} 45%, #000)`; rim.color.set(c); next = 0 },
    /** Jeden obrót wokół siebie przy zmianie peleryny. */
    spin() { turn = 1 },
    pause(v) { s.renderPaused = v }
  }
}
