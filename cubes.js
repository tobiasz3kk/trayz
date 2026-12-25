/* Kostki: jeden zbiór małych sześcianów, który układa się w kolejne kształty. Czysty WebGL2, bez bibliotek i bez obrazków. */
const N = 3400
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

/* Pływająca wyspa z wiśnią i księżycem */
function island() {
  const out = [], s = 0.075, g = [hex('#efe6ff'), hex('#a987ff')], r = [hex('#6a45c9'), hex('#24124f')], p = [hex('#ffd9f0'), hex('#ff8fd0')]
  const h = (x, z) => Math.round(1.6 * Math.sin(x * 0.42 + 1) + 1.3 * Math.cos(z * 0.5))
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) {
    const d = Math.hypot(x, z) / 12.2
    if (d > 1) continue
    const top = h(x, z), low = Math.round(-1 - (1 - d * d) * 9 - rand() * 1.5)
    for (let y = low; y <= top; y++) {
      if (y < top - 1 && d < 0.8 && y > low + 1) continue
      out.push([x * s, y * s - 0.22, z * s, s * 0.94, y === top ? ramp(g, rand() * 0.7) : ramp(r, (top - y) / 11)])
    }
  }
  const tx = -3, tz = 1, ty = h(tx, tz)
  for (let y = 1; y < 9; y++) out.push([tx * s, (ty + y) * s - 0.22, tz * s, s, hex('#4a2a68')])
  for (let x = -5; x <= 5; x++) for (let y = -3; y <= 3; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x / 5.3, y / 3.2, z / 5.3)
    if (d < 1 && d > 0.62 && rand() > 0.1) out.push([(tx + x) * s, (ty + 10 + y) * s - 0.22, (tz + z) * s, s * 0.94, ramp(p, rand())])
  }
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, y, z) < 3.4 && Math.hypot(x, y, z) > 2) out.push([0.72 + x * 0.06, 0.92 + y * 0.06, -0.5 + z * 0.06, 0.058, hex('#fffaf0')])
  return out
}

/* Miecz narysowany pikselami, każdy piksel to kilka kostek */
function sword() {
  const px = []
  for (let i = 0; i < 10; i++) { px.push([5 + i, 5 + i, 1], [6 + i, 5 + i, 0], [5 + i, 6 + i, 2]) }
  px.push([15, 15, 1])
  for (const [x, y] of [[2, 7], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2], [3, 7], [7, 3], [2, 8], [8, 2]]) px.push([x, y, 3])
  for (const [x, y] of [[3, 4], [4, 3], [3, 3], [4, 4], [2, 3], [3, 2], [2, 2]]) px.push([x, y, 4])
  for (const [x, y] of [[1, 1], [0, 1], [1, 0], [0, 0]]) px.push([x, y, 3])
  const col = [['#8d5bff', '#6a35f0'], ['#ffffff', '#d9c6ff'], ['#b99bff', '#9a73ff'], ['#e06bff', '#a83de0'], ['#3b2168', '#28144c']].map(a => a.map(hex))
  const out = [], u = 0.128, n = 4, s = u / n
  const seen = new Set()
  for (const [x, y, c] of px) {
    if (seen.has(x + ',' + y)) continue
    seen.add(x + ',' + y)
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) out.push([(x - 7.5) * u + (i - 1.5) * s, (y - 7.5) * u + (j - 1.5) * s, (k - 1.5) * s, s, ramp(col[c], rand())])
  }
  return out
}

/* Fala dźwięku: słupki ruszają się w shaderze */
function wave() {
  const out = [], c = [hex('#7a4bff'), hex('#c77bff'), hex('#ffd2f4')]
  for (let x = 0; x < 58; x++) for (let z = 0; z < 58; z++) {
    const a = x / 57 - 0.5, b = z / 57 - 0.5
    if (Math.hypot(a, b) < 0.5) out.push([a * 2.7, -0.1, b * 2.7, 0.034, ramp(c, 1 - Math.hypot(a, b) * 2)])
  }
  return out
}

/* Peleryna: płat materiału, który faluje w shaderze */
function cape() {
  const out = [], s = 0.041
  for (let x = 0; x < 32; x++) for (let y = 0; y < 50; y++) for (let z = 0; z < 2; z++) {
    const edge = x < 1 || x > 30 || y < 1 || y > 48, u = x / 31, v = y / 49
    out.push([(x - 15.5) * s, (24.5 - y) * s, (z - 0.5) * s, s, edge ? hex('#f2e6ff') : mix(hex('#3a1296'), hex('#c25bff'), Math.min(1, 0.5 + 0.5 * Math.sin(u * 5 + v * 9) * Math.cos(v * 6 - u * 3)))])
  }
  return out
}

const vert = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 a; layout(location=3) in vec3 ca; layout(location=4) in vec4 b; layout(location=5) in vec3 cb; layout(location=6) in vec4 r;
uniform mat4 proj; uniform mat3 ra, rb; uniform vec4 place; uniform float t, time, still; uniform vec2 kind, mouse; uniform vec3 burst; uniform float ratio;
out vec3 col, nor, pos; out float lit;
vec3 move(vec3 q, float k) {
  if (k > 3.5 && k < 4.5) { float d = length(q.xz); q.y += (.24 * sin(d * 7. - time * 3.4) + .13 * sin(q.x * 9. + time * 2.3) * cos(q.z * 6. - time * 1.7)) * (1.15 - d * .7); }
  if (k > 4.5 && k < 5.5) { float h = (1. - q.y) * .5; q.z += h * (.24 * sin(q.y * 3.6 + time * 2.6) + .10 * sin(q.x * 4. - time * 1.9) + .16); q.x += h * .05 * sin(time * 1.7 + q.y * 3.); }
  if (k < .5 || k > 5.5 && k < 6.5) { q += .12 * sin(time * .4 + r.xyz * 40.); }
  return q;
}
void main() {
  float e = clamp(t * 1.7 - r.x * .7, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  vec3 A = ra * move(a.xyz, kind.x), B = rb * move(b.xyz, kind.y), c = mix(A, B, e);
  float mid = e * (1. - e) * 4.;
  float w = (r.y - .5) * 5. * mid; c.xz = mat2(cos(w), -sin(w), sin(w), cos(w)) * c.xz;
  c += (r.yzw - .5) * mid * 1.3;
  float size = mix(a.w, b.w, e) * (1. - .35 * mid);
  // kliknięcie rozpycha kostki, które potem wracają na miejsce
  c += normalize(c + (r.yzw - .5) * .4) * burst.z * (.5 + r.w);
  vec3 v = c * place.w; v.xy += place.xy; v.z -= 6.;
  vec4 s = proj * vec4(v, 1.); vec2 d = (s.xy / s.w - mouse) * vec2(ratio, 1.); float near = exp(-dot(d, d) * 26.) * still;
  v += vec3(normalize(d + 1e-4) * near * .16, near * .55);
  float spin = mid * (r.z * 9. - 4.5) + near * (r.y - .5) * 3.; mat3 R = mat3(cos(spin), 0., -sin(spin), 0., 1., 0., sin(spin), 0., cos(spin)); mat3 T = mat3(1., 0., 0., 0., cos(spin * .7), sin(spin * .7), 0., -sin(spin * .7), cos(spin * .7));
  mat3 M = (e < .5 ? ra : rb) * R * T;
  nor = M * n; pos = v + M * p * size * place.w * .97; col = mix(ca, cb, e); lit = near + burst.z * .6;
  gl_Position = proj * vec4(pos, 1.);
}`
const frag = `#version 300 es
precision highp float; in vec3 col, nor, pos; in float lit; out vec4 o; uniform float dim;
void main() {
  vec3 n = normalize(nor), v = normalize(-pos), l = normalize(vec3(-.45, .8, .6)), h = normalize(l + v);
  float d = max(dot(n, l), 0.), s = pow(max(dot(n, h), 0.), 42.), f = pow(1. - max(dot(n, v), 0.), 3.);
  vec3 c = col * (.26 + .86 * d) + col * vec3(.75, .5, 1.) * max(dot(n, normalize(vec3(.9, -.2, .3))), 0.) * .35 + s * .5 + vec3(.72, .5, 1.) * f * .35 + col * lit * .6;
  float fog = clamp((-pos.z - 6.) * .16, 0., .75);
  o = vec4(mix(c, vec3(.035, .035, .045), fog) * dim, dim);
}`

const rot = (x, y, z) => {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  return new Float32Array([c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c])
}

export function start(canvas, still) {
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

  /* Kolejność kształtów na stronie. Sortowanie po x sprawia, że kostki lecą całymi falami, a nie każda w inną stronę */
  const Y = logo(), dust = scatter()
  const shapes = [dust, Y, island(), sword(), wave(), cape(), dust, Y].map(l => {
    const pick = l.length > N ? l.map(q => [rand(), q]).sort((a, b) => a[0] - b[0]).slice(0, N).map(q => q[1]) : [...l]
    const own = pick.length
    while (pick.length < N) { const q = pick[Math.floor(rand() * own)]; pick.push([q[0], q[1], q[2], 0, q[4]]) }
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

  let w = 0, h = 0, ratio = 1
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

  /* Mysz: kostki uciekają spod kursora, a cały kształt lekko się za nim obraca */
  const m = { x: 9, y: 9, tx: 0, ty: 0, rx: 0, ry: 0 }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; m.x = (e.clientX / w) * 2 - 1; m.y = 1 - (e.clientY / h) * 2; m.tx = m.x; m.ty = m.y }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { m.x = m.y = 9; m.tx = m.ty = 0 })
  let kick = 0, push = 0

  /* Ułożenie: strona ekranu na komputerze (-1 lewa, 1 prawa), wielkość oraz obrót każdego kształtu */
  const spot = [[0, 1], [1, 1.02], [-1, 1.05], [1, 1.08], [-1, 0.98], [1, 0.98], [0, 1], [0, 0.72]]
  const turn = (i, s) => {
    const my = m.rx * 0.45, mx = -m.ry * 0.28
    if (i === 0 || i === 6) return rot(mx * 0.3, s * 0.05 + my * 0.3, 0)
    if (i === 2) return rot(0.42 + mx, s * 0.32 + my, 0)
    if (i === 3) { const c = (s % 3.2) / 3.2, k = c < 0.22 ? Math.sin((c / 0.22) * Math.PI) : 0; return rot(mx - k * 0.5, 0.5 * Math.sin(s * 0.8) + my, 0.1 - k * 0.9) }
    if (i === 4) return rot(0.62 + mx, s * 0.14 + my, 0)
    if (i === 5) return rot(0.05 + mx, 0.5 + 0.28 * Math.sin(s * 0.6) + my, 0)
    return rot(mx, 0.42 * Math.sin(s * 0.7) + my, 0)
  }
  const where = i => {
    const [side, k] = spot[i], tall = ratio < 1, unit = 6 * Math.tan(0.3)
    if (tall) { const z = Math.min(1, ratio * 1.75) * k * (i === 3 || i === 4 ? 0.82 : 0.95); return i === 0 || i === 6 ? [0, 0, k] : [0, unit * (i === 7 ? 0.4 : 0.36), i === 7 ? z * 0.95 : z] }
    return [side * unit * ratio * 0.46, i === 7 ? unit * 0.38 : 0, k * Math.min(1, ratio / 1.5) * 1.12]
  }

  return {
    hit() { kick = 1 },
    /** at: 0 pył, 1 logo, 2 wyspa, 3 miecz, 4 fala, 5 peleryna, 6 pył, 7 logo; ułamki to przejścia */
    draw(at, s, dt, dim) {
      if (still) { at = Math.round(at); s = 1.4; dt = 1 }
      const i = Math.min(pairs.length - 1, Math.max(0, Math.floor(at))), t = at - i, e = t * t * (3 - 2 * t)
      const ease = 1 - Math.exp(-dt * 5)
      m.rx += (m.tx - m.rx) * ease; m.ry += (m.ty - m.ry) * ease
      push += (kick * 0.9 - push) * Math.min(1, dt * 14); kick *= Math.exp(-dt * 5)
      const p = where(i), q = where(i + 1)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(U.ra, false, turn(i, s)); gl.uniformMatrix3fv(U.rb, false, turn(i + 1, s))
      gl.uniform4f(U.place, p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e, 0, p[2] + (q[2] - p[2]) * e)
      gl.uniform1f(U.t, t); gl.uniform1f(U.time, s); gl.uniform1f(U.still, still ? 0 : 1); gl.uniform1f(U.dim, dim)
      gl.uniform2f(U.kind, i, i + 1); gl.uniform2f(U.mouse, m.x, m.y); gl.uniform3f(U.burst, 0, 0, push)
      gl.bindVertexArray(pairs[i]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N)
    }
  }
}
