/* Kostki: jeden zbiór małych sześcianów, który układa się w logo. Czysty WebGL2, bez bibliotek i bez obrazków. */
const N = 5000
const rand = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 1), ((s ^= s >>> 13) >>> 0) / 4294967296))(7)
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const ramp = (list, t) => { const f = Math.min(0.9999, Math.max(0, t)) * (list.length - 1), i = Math.floor(f); return mix(list[i], list[i + 1], f - i) }

/* Każdy kształt to lista [x, y, z, rozmiar, [r, g, b]] w przybliżeniu od -1 do 1 */
function scatter() {
  return Array.from({ length: N }, () => {
    const a = rand() * 6.283, r = 1.6 + rand() * 3.4, y = (rand() - 0.5) * 5
    return [Math.cos(a) * r, y, Math.sin(a) * r - 1, 0.012 + rand() * 0.022, mix(hex('#4b2a9a'), hex('#c9a6ff'), rand())]
  })
}

/* Logo: cztery ścianki litery Y, środek wystaje jak w krysztale */
function logo() {
  const faces = [
    [[[14, 18], [38, 18], [60, 50], [49, 66]], ['#E9DCFF', '#BB9CFF', '#8650FF'], 1],
    [[[106, 18], [82, 18], [60, 50], [71, 66]], ['#8F5BFF', '#E06BFF'], 1],
    [[[49, 66], [60, 50], [60, 108], [49, 95]], ['#F3E8FF', '#B78CFF', '#6B2CFF'], 0],
    [[[71, 66], [60, 50], [60, 108], [71, 95]], ['#7A35FF', '#3A12B8'], 0]
  ].map(([p, c, d]) => ({ p, c: c.map(hex), d, x: Math.min(...p.map(q => q[0])), w: 0, y: Math.min(...p.map(q => q[1])), h: 0 }))
  for (const f of faces) { f.w = Math.max(...f.p.map(q => q[0])) - f.x; f.h = Math.max(...f.p.map(q => q[1])) - f.y }
  const inside = (p, x, y) => { let k = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) k = !k } return k }
  const s = 2.3, out = []
  for (let x = 14 + s / 2; x < 106; x += s) for (let y = 18 + s / 2; y < 108; y += s) {
    const f = faces.find(f => inside(f.p, x, y))
    if (!f) continue
    const u = (x - f.x) / f.w, v = (y - f.y) / f.h, c = ramp(f.c, f.d ? (u + v) / 2 : v)
    const deep = y > 50 ? 1 + 3 * Math.max(0, 1 - Math.abs(x - 60) / 11) : 1 + 3 * Math.max(0, 1 - Math.hypot(x - 60, y - 50) / 26)
    for (let k = -Math.floor(deep); k <= deep; k++) out.push([(x - 60) / 48, (63 - y) / 48, (k * s) / 48, s / 48, c])
  }
  return out
}

/* Fala: podłoga z kostek, która ciągnie się w głąb. Wysokość liczy shader */
function wave() {
  const cols = 100, rows = N / cols
  return Array.from({ length: N }, (_, i) => {
    const x = ((i % cols) - cols / 2) * 0.17, z = 1.9 - Math.floor(i / cols) * 0.21, far = Math.floor(i / cols) / rows
    return [x, -1.42, z, 0.15, mix(hex('#6a30e6'), hex('#34178a'), far)]
  })
}

const vert = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 a; layout(location=3) in vec3 ca; layout(location=4) in vec4 b; layout(location=5) in vec3 cb; layout(location=6) in vec4 r;
uniform mat4 proj; uniform mat3 ra, rb; uniform vec4 place; uniform float t, time, still; uniform vec2 kind, mouse; uniform float ratio;
out vec3 col, nor, pos; out float lit;
float hill(vec3 q) { return sin(q.x * .9 + time * .6) + .8 * sin(q.z * 1.25 - time * .8 + q.x * .45); }
vec3 move(vec3 q, float k) {
  if (k < .5) q += .12 * sin(time * .4 + r.xyz * 40.);
  if (k > 1.5) q.y += hill(q) * .2;
  return q;
}
void main() {
  float e = clamp(t * 1.7 - r.x * .7, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  vec3 A = ra * move(a.xyz, kind.x), B = rb * move(b.xyz, kind.y), c = mix(A, B, e);
  float mid = e * (1. - e) * 4.;
  float w = (r.y - .5) * 5. * mid; c.xz = mat2(cos(w), -sin(w), sin(w), cos(w)) * c.xz;
  c += (r.yzw - .5) * mid * 1.3;
  float size = mix(a.w, b.w, e) * (1. - .35 * mid);
  float top = kind.y > 1.5 ? e * (hill(b.xyz) * .28 + .5) : 0.; size *= 1. + (top - .5) * .3 * step(1.5, kind.y) * e;
  vec3 v = c * place.w; v.xy += place.xy; v.z -= 6.;
  vec4 s = proj * vec4(v, 1.); vec2 d = (s.xy / s.w - mouse) * vec2(ratio, 1.); float near = exp(-dot(d, d) * 26.) * still;
  v += vec3(normalize(d + 1e-4) * near * .16, near * .55);
  float spin = mid * (r.z * 9. - 4.5) + near * (r.y - .5) * 3.; mat3 R = mat3(cos(spin), 0., -sin(spin), 0., 1., 0., sin(spin), 0., cos(spin)); mat3 T = mat3(1., 0., 0., 0., cos(spin * .7), sin(spin * .7), 0., -sin(spin * .7), cos(spin * .7));
  mat3 M = (e < .5 ? ra : rb) * R * T;
  nor = M * n; pos = v + M * p * size * place.w * .97; col = mix(ca, cb, e); lit = near; col = mix(col, vec3(.8, .62, 1.), clamp(top - .35, 0., 1.) * .55);
  gl_Position = proj * vec4(pos, 1.);
}`
const frag = `#version 300 es
precision highp float; in vec3 col, nor, pos; in float lit; uniform float time, still; uniform vec2 kind; out vec4 o;
void main() {
  vec3 n = normalize(nor), v = normalize(-pos), l = normalize(vec3(-.45, .8, .6)), h = normalize(l + v);
  float d = max(dot(n, l), 0.), s = pow(max(dot(n, h), 0.), 42.), f = pow(1. - max(dot(n, v), 0.), 3.);
  vec3 c = col * (.26 + .86 * d) + col * vec3(.75, .5, 1.) * max(dot(n, normalize(vec3(.9, -.2, .3))), 0.) * .35 + s * .5 + vec3(.72, .5, 1.) * f * .35 + col * lit * .6;
  float g = pos.x * .8 + pos.y - (mod(time, 6.) * 2.6 - 5.); c += col * exp(-g * g * 9.) * .75 * still * step(kind.y, 1.5);
  float fog = clamp((-pos.z - 6.) * .16, 0., .75);
  o = vec4(mix(c, vec3(.035, .035, .045), fog), 1.);
}`

const rot = (x, y, z) => {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  return new Float32Array([c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c])
}

export function start(canvas, still, floor) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [k, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(k)
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null }
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE)
  const U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(prog, k)) })

  /* sześcian */
  const box = []
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const n = [0, 0, 0], u = (axis + 1) % 3, w = (axis + 2) % 3
    n[axis] = side
    const q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
    for (const [i, j] of side > 0 ? q : q.reverse()) { const p = [0, 0, 0]; p[axis] = side / 2; p[u] = i / 2; p[w] = j / 2; box.push(...p, ...n) }
  }
  const buf = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b }
  const cube = buf(box), noise = buf(Array.from({ length: N * 4 }, rand))

  /* Sortowanie po x sprawia, że kostki lecą całymi falami, a nie każda w inną stronę */
  const shapes = [scatter(), logo(), wave()].map(l => {
    const pick = l.length > N ? l.map(q => [rand(), q]).sort((a, b) => a[0] - b[0]).slice(0, N).map(q => q[1]) : [...l]
    const own = pick.length
    while (pick.length < N) {
      const q = pick[Math.floor(rand() * own)], mote = pick.length < own + 220, a = rand() * 6.283, d = 1.25 + rand() * 1.5
      pick.push(mote ? [Math.cos(a) * d, (rand() - 0.5) * 2.4, Math.sin(a) * d, 0.008 + rand() * 0.016, q[4]] : [q[0], q[1], q[2], 0, q[4]])
    }
    return buf(pick.map(q => [q[0] + rand() * 0.5, q]).sort((a, b) => a[0] - b[0]).flatMap(([, q]) => [q[0], q[1], q[2], q[3], ...q[4]]))
  })
  const attr = (b, i, n, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, div) }
  const pairs = shapes.slice(1).map((next, i) => {
    const v = gl.createVertexArray()
    gl.bindVertexArray(v)
    attr(cube, 0, 3, 6, 0, 0); attr(cube, 1, 3, 6, 3, 0)
    attr(shapes[i], 2, 4, 7, 0, 1); attr(shapes[i], 3, 3, 7, 4, 1); attr(next, 4, 4, 7, 0, 1); attr(next, 5, 3, 7, 4, 1); attr(noise, 6, 4, 4, 0, 1)
    return v
  })

  let w = 0, h = 0, ratio = 1, scrolled = 0
  const size = () => {
    const k = Math.min(devicePixelRatio || 1, 2)
    w = canvas.clientWidth; h = canvas.clientHeight; ratio = w / h
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k)
    gl.viewport(0, 0, canvas.width, canvas.height)
    const f = 1 / Math.tan(0.3), near = 1, far = 20
    gl.uniformMatrix4fv(U.proj, false, [f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
    gl.uniform1f(U.ratio, ratio)
  }
  size(); addEventListener('resize', size)

  /* Mysz: logo reaguje tylko wtedy, gdy kursor jest nad nim. Kostki uciekają spod kursora, a całość lekko się obraca */
  const m = { x: 9, y: 9, tx: 0, ty: 0, rx: 0, ry: 0 }
  const away = () => { m.x = m.y = 9; m.tx = m.ty = 0 }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    if (scrolled > 0.25) return away()
    const unit = 6 * Math.tan(0.3), [px, py, k] = where(1), x = (e.clientX / w) * 2 - 1, y = 1 - (e.clientY / h) * 2
    const dx = (x * unit * ratio - px) / k, dy = (y * unit - py) / k
    if (Math.abs(dx) > 1.1 || Math.abs(dy) > 1.1) return away()
    m.x = x; m.y = y; m.tx = dx * 0.6; m.ty = dy * 0.6
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', away)

  /* Ułożenie: 0 to pył na całym ekranie, 1 to logo na środku u góry, 2 to fala na dole */
  const turn = (i, s) => {
    const my = m.rx * 0.45, mx = -m.ry * 0.28
    if (i > 1) return rot(0, 0, 0)
    return i ? rot(mx, 0.42 * Math.sin(s * 0.7) + my, 0) : rot(mx * 0.3, s * 0.05 + my * 0.3, 0)
  }
  const where = i => {
    const unit = 6 * Math.tan(0.3)
    if (i !== 1) return [0, 0, 1]
    const px = h / 2 / unit, top = 64, room = Math.max(160, floor() - top - 14)
    return [0, unit - (top + room / 2) / px, Math.min((room / 2 / px) * 0.98, unit * ratio * 0.8, 0.95)]
  }

  return {
    /** born: od 0 (pył) do 1 (logo), down: od 0 (logo) do 1 (fala) */
    draw(born, down, s, dt) {
      if (still) { born = 1; s = 1.4; dt = 1 }
      scrolled = down
      if (down > 0.25) away()
      const i = born < 1 ? 0 : 1, at = i ? down : born
      const e = at * at * (3 - 2 * at)
      const ease = 1 - Math.exp(-dt * 5)
      m.rx += (m.tx - m.rx) * ease; m.ry += (m.ty - m.ry) * ease
      const p = where(i), q = where(i + 1)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(U.ra, false, turn(i, s)); gl.uniformMatrix3fv(U.rb, false, turn(i + 1, s))
      gl.uniform4f(U.place, p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e, 0, p[2] + (q[2] - p[2]) * e)
      gl.uniform1f(U.t, at); gl.uniform1f(U.time, s); gl.uniform1f(U.still, still ? 0 : 1)
      gl.uniform2f(U.kind, i, i + 1); gl.uniform2f(U.mouse, m.x, m.y)
      gl.bindVertexArray(pairs[i]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N)
    }
  }
}
