/* Logo jako cztery kryształy w czystym WebGL2, bez bibliotek i obrazków.
   Na starcie składają się w literę Y, potem zostają w jednym miejscu u góry strony.
   Osobne płótno rysuje miękkie światło w tle całej strony. */
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = x => x * x * x * (x * (x * 6 - 15) + 10)
const sub = (a, b) => a.map((x, i) => x - b[i])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }

/* Ścianki z pliku logo: punkty, kolor od i do, wysokość przodu zależna od x */
const FACES = [
  { p: [[14, 18], [38, 18], [60, 50], [49, 66]], c: ['#d9c6ff', '#9a63ff'], z: x => 0.1 + 0.2 * (1 - Math.abs(x - 60) / 46) },
  { p: [[106, 18], [82, 18], [60, 50], [71, 66]], c: ['#e27bff', '#8f43ff'], z: x => 0.1 + 0.2 * (1 - Math.abs(x - 60) / 46) },
  { p: [[49, 66], [60, 50], [60, 108], [49, 95]], c: ['#c9a8ff', '#7a3cff'], z: x => 0.1 + 0.2 * (1 - Math.abs(x - 60) / 11) },
  { p: [[71, 66], [60, 50], [60, 108], [71, 95]], c: ['#7c3cff', '#4316c9'], z: x => 0.1 + 0.2 * (1 - Math.abs(x - 60) / 11) }
]

/* Bryła z zaokrąglonymi krawędziami. Zwraca trójkąty: pozycja, normalna, kolor */
function solid({ p, c, z }) {
  let ring = p.map(([x, y]) => [(x - 60) / 48, (63 - y) / 48])
  const area = ring.reduce((s, a, i) => { const b = ring[(i + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
  if (area < 0) ring = ring.reverse()
  const edge = ring.map((a, i) => { const b = ring[(i + 1) % 4]; return unit([b[1] - a[1], a[0] - b[0], 0]) })
  const inset = d => ring.map((q, i) => {
    const m = edge[(i + 3) % 4], n = edge[i], k = d / (1 + m[0] * n[0] + m[1] * n[1])
    return [q[0] - (m[0] + n[0]) * k, q[1] - (m[1] + n[1]) * k]
  })
  const [from, to] = c.map(hex), ys = ring.map(q => q[1]), top = Math.max(...ys), tall = top - Math.min(...ys)
  const tint = y => from.map((v, i) => v + (to[i] - v) * clamp((top - y) / tall))
  const center = [0, 1].map(i => ring.reduce((s, q) => s + q[i], 0) / 4)
  const out = [], put = (q, n) => out.push(q[0] - center[0], q[1] - center[1], q[2], ...n, ...tint(q[1]))
  const quad = (a, b, d, e, na, nb = na, nd = na, ne = na) => { put(a, na); put(b, nb); put(d, nd); put(a, na); put(d, nd); put(e, ne) }
  const gap = 0.006, bevel = 0.032, steps = 5
  for (const side of [1, -1]) {
    const lift = ([x, y], d) => [x, y, side * (z(x * 48 + 60) * (side > 0 ? 1 : 0.7) - d)]
    const f = inset(gap + bevel).map(q => lift(q, 0))
    const n = unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))).map(v => v * side)
    side > 0 ? quad(f[0], f[1], f[2], f[3], n) : quad(f[3], f[2], f[1], f[0], n)
    for (let s = 0; s < steps; s++) {
      const [r, t] = [s, s + 1].map(k => (k / steps) * Math.PI / 2)
      const at = a => inset(gap + bevel * (1 - Math.sin(a))).map(q => lift(q, bevel * (1 - Math.cos(a))))
      const A = at(r), B = at(t)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, m = a => unit(n.map((v, k) => v * Math.cos(a) + edge[i][k] * Math.sin(a)))
        side > 0 ? quad(B[i], B[j], A[j], A[i], m(t), m(t), m(r), m(r)) : quad(A[i], A[j], B[j], B[i], m(r), m(r), m(t), m(t))
      }
    }
  }
  const o = inset(gap)
  for (let i = 0; i < 4; i++) {
    const a = o[i], b = o[(i + 1) % 4], h = q => z(q[0] * 48 + 60)
    quad([...a, -(h(a) * 0.7 - bevel)], [...b, -(h(b) * 0.7 - bevel)], [...b, h(b) - bevel], [...a, h(a) - bevel], edge[i])
  }
  return { data: out, center }
}

const vert = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c;
uniform mat4 proj; uniform mat3 rot; uniform vec4 place;
out vec3 pos, nor, col, own;
void main() { nor = rot * n; own = p; col = c; pos = rot * p * place.w + place.xyz; gl_Position = proj * vec4(pos, 1.); }`

/* Szkło: odbicie miękkich lamp studia, światło przechodzące przez środek i jasny brzeg */
const frag = `#version 300 es
precision highp float;
in vec3 pos, nor, col, own; uniform float flash; uniform vec2 aim; out vec4 o;
float lamp(vec3 d, vec3 at, vec2 size, float soft) {
  vec3 w = normalize(at), u = normalize(cross(vec3(0., 1., .01), w)), v = cross(w, u); float k = dot(d, w);
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / max(k, .001)) - size;
  return k > 0. ? 1. - smoothstep(0., soft, length(max(q, 0.))) : 0.;
}
vec3 room(vec3 d) {
  vec3 c = mix(vec3(.035, .015, .1), vec3(.3, .13, .75), smoothstep(-.7, .9, d.y));
  c += vec3(1., .95, 1.) * 1.7 * lamp(d, vec3(-.75 + aim.x, .75 + aim.y, .65), vec2(.42, .2), .5);
  c += vec3(1., .5, .95) * 1.1 * lamp(d, vec3(1., .15 + aim.y, .45), vec2(.1, .8), .45);
  c += vec3(.35, .4, 1.) * .9 * lamp(d, vec3(-.9, -.5, .3), vec2(.5, .14), .5);
  c += vec3(.75, .55, 1.) * .55 * lamp(d, vec3(aim.x, .1, 1.), vec2(.7, .06), .7);
  return c;
}
void main() {
  vec3 n = normalize(nor), v = normalize(-pos), r = reflect(-v, n);
  float nv = max(dot(n, v), 0.), f = .07 + .93 * pow(1. - nv, 4.);
  vec3 in1 = refract(-v, normalize(n + own * vec3(.55, .4, .3)), .66);
  vec3 deep = room(normalize(in1 * vec3(1., 1., -1.) + own * .8));
  float key = max(dot(n, normalize(vec3(-.5, .8, .75))), 0.);
  vec3 c = col * col * (.22 + .7 * key) + col * deep * .55 + room(r) * (f * 1.1 + .3) * (.55 + .45 * col);
  c += col * exp(-pow((own.x + own.y * .7 - flash) * 3.2, 2.)) * .8;
  c = 1. - exp(-c * 1.35);
  o = vec4(c, 1.);
}`

/* Tło: powolne, miękkie światło. Szum usuwa pasy na ciemnych przejściach */
const back = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), .9999, 1.); }`
const light = `#version 300 es
precision highp float; uniform vec2 size, logo; uniform float time, down, born; out vec4 o;
float blob(vec2 p, vec2 c, vec2 r) { p = (p - c) / r; return exp(-dot(p, p)); }
void main() {
  vec2 p = (gl_FragCoord.xy * 2. - size) / size.y; float w = size.x / size.y, t = time * .22;
  p += .1 * vec2(sin(p.y * 2.2 + t * 1.7), cos(p.x * 1.9 - t * 1.3));
  vec3 c = vec3(.031, .029, .038);
  c += vec3(.25, .1, .62) * .62 * blob(p, mix(logo, vec2(.5 * w, .75), down) + .08 * vec2(sin(t), cos(t * 1.3)), vec2(.95, .72)) * born;
  c += vec3(.5, .13, .5) * .26 * blob(p, mix(logo + vec2(.55, .1), vec2(-.75 * w, -.1), down) + .1 * vec2(cos(t * .8), sin(t)), vec2(.75, .6)) * born;
  c += vec3(.1, .13, .55) * .34 * blob(p, mix(vec2(-.7 * w, -.9), vec2(.1 * w, -1.1), down) + .12 * vec2(sin(t * .7), cos(t)), vec2(1.1, .55)) * born;
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  o = vec4(c + (g - .5) / 255., 1.);
}`

const turn = (x, y, z) => {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  return [c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c]
}
const times = (m, n) => Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((s, k) => s + m[k * 3 + (i % 3)] * n[Math.floor(i / 3) * 3 + k], 0))
const apply = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2])

/* Skąd przylatują: x i y w połowach ekranu, z, obrót */
const FROM = [[-1.5, 1.2, 1.5, 2.2, -2.4], [1.5, 1.3, 1, -2, 2.6], [-1.2, -1.6, 1.4, 1.8, 2.2], [1.3, -1.5, 1.8, -2.4, -2]]

function open(canvas, vs, fs, options) {
  const gl = canvas.getContext('webgl2', options)
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(k)
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s))
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  return { gl, u: new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(prog, k)) }) }
}

export function start(canvas, backdrop, still, floor) {
  const glass = open(canvas, vert, frag, { antialias: true, alpha: true, powerPreference: 'high-performance' })
  const sky = open(backdrop, back, light, { antialias: false, alpha: false })
  if (!glass || !sky) return null
  const gl = glass.gl, bg = sky.gl
  gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST)
  bg.bindVertexArray(bg.createVertexArray())

  const parts = FACES.map(face => {
    const { data, center } = solid(face), vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12) }
    return { vao, center, count: data.length / 9 }
  })

  const HALF = 6 * Math.tan(0.3)
  let w = 1, h = 1, ratio = 1
  const size = () => {
    const k = Math.min(devicePixelRatio || 1, 2)
    w = canvas.clientWidth; h = canvas.clientHeight; ratio = w / h
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k)
    const f = 1 / Math.tan(0.3), near = 1, far = 24
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniformMatrix4fv(glass.u.proj, false, [f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
    /* światło jest miękkie, więc wystarczy mu połowa rozdzielczości */
    backdrop.width = Math.ceil(backdrop.clientWidth / 2); backdrop.height = Math.ceil(backdrop.clientHeight / 2)
    bg.viewport(0, 0, backdrop.width, backdrop.height)
  }
  size(); addEventListener('resize', size)

  /* Logo mieści się między górnym paskiem a nagłówkiem */
  const spot = () => {
    const px = h / 2 / HALF, top = 70, room = Math.max(150, floor() - top - 26)
    return [HALF - (top + room / 2) / px, Math.min((room / 2 / px) * 0.94, HALF * ratio * 0.74, 1.05)]
  }

  /* Mysz działa tylko nad logo: całość się pochyla, a kryształy lekko się rozsuwają */
  const m = { tx: 0, ty: 0, on: 0, rx: 0, ry: 0, open: 0 }
  const leave = () => { m.tx = m.ty = m.on = 0 }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    const [y, k] = spot(), dx = ((e.clientX / w) * 2 - 1) * HALF * ratio / k, dy = ((1 - ((e.clientY + scrollY) / h) * 2) * HALF - y) / k
    if (Math.abs(dx) > 1.05 || Math.abs(dy) > 1.05) return leave()
    m.tx = dx; m.ty = dy; m.on = 1
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)

  return {
    /** age: sekundy od startu, down: 0 pierwszy ekran, 1 cennik (przesuwa tylko światło w tle) */
    draw(age, down, s, dt) {
      if (still) { age = 99; s = 0.9; dt = 1 }
      const [y, scale] = spot(), wide = HALF * ratio
      bg.uniform2f(sky.u.size, backdrop.width, backdrop.height); bg.uniform2f(sky.u.logo, 0, y / HALF)
      bg.uniform1f(sky.u.time, s); bg.uniform1f(sky.u.down, smooth(clamp(down))); bg.uniform1f(sky.u.born, smooth(clamp(age / 1.6)))
      bg.drawArrays(bg.TRIANGLES, 0, 3)

      if (scrollY > h) return
      const k = 1 - Math.exp(-dt * 6)
      m.rx += (m.tx - m.rx) * k; m.ry += (m.ty - m.ry) * k; m.open += (m.on - m.open) * k
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform2f(glass.u.aim, m.rx * 0.5 + 0.25 * Math.sin(s * 0.5), m.ry * 0.4)
      gl.uniform1f(glass.u.flash, age < 3.2 ? (age - 1.5) * 3 - 1.5 : ((s * 0.55) % 5) * 1.6 - 2)
      const group = turn(-m.ry * 0.34 + 0.05 * Math.sin(s * 0.9), 0.26 * Math.sin(s * 0.55) + m.rx * 0.5, 0)
      parts.forEach((part, i) => {
        const born = clamp((age - 0.15 - i * 0.11) / 1.5), r = Math.pow(1 - born, 5), [fx, fy, fz, fa, fb] = FROM[i]
        const [cx, cy] = part.center, push = 1 + m.open * 0.16
        const at = apply(group, [cx * push, cy * push, 0]).map((v, j) => v * scale + [fx * wide, fy * HALF, fz][j] * r)
        gl.uniformMatrix3fv(glass.u.rot, false, times(group, turn(fa * r, fb * r, r * 0.8)))
        gl.uniform4f(glass.u.place, at[0], at[1] + y, at[2] - 6, scale)
        gl.bindVertexArray(part.vao); gl.drawArrays(gl.TRIANGLES, 0, part.count)
      })
    }
  }
}
