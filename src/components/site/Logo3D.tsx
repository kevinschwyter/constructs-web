'use client'
import { useEffect, useRef, useState } from 'react'
import { LOGO_PATH } from '../../lib/logo'

/**
 * Der eine grosse Moment der Seite: das CONSTRUCTS-Zeichen als Chrom-Objekt.
 * - Zuerst steht das SVG-Zeichen da (LCP, ohne JS, bei «Bewegung reduzieren»).
 * - three.js lädt erst nach erster Interaktion bzw. im Leerlauf (Desktop) und ersetzt das SVG deckungsgleich.
 * - Sticky-Szene: Zeichen und Text bleiben stehen, solange der zusätzliche Scrollweg des Hero läuft
 *   (CSS `--extra`, Handy kürzer). In dieser Zeit reisst das Zeichen fein auf und zerlegt sich kontrolliert;
 *   die Splitter driften seitlich/nach oben in die Tiefe und verblassen, bevor die Szene endet.
 *   Zurückscrollen setzt es exakt wieder zusammen. Text und Zeichen überlappen sich nie (eigene Grid-Zeilen),
 *   Splitter liegen hinter dem Text und werden vor dem Textblock und unter dem Header weich ausmaskiert.
 * - Ruhe: langsamer Lichtlauf, minimale Neigung zum Zeiger; Touch: kaum merkliche Eigenbewegung.
 * - Gerendert wird nur, solange die Szene sichtbar und der Tab aktiv ist.
 * - WebGL-Kontext: beim Verlassen der Seite sofort freigeben (sonst stauen sich Kontexte bei vielen Seitenwechseln);
 *   geht er verloren (Browser, iOS im Hintergrund), steht wieder das SVG da, bei Wiederherstellung baut sich das 3D neu auf.
 */
export function Logo3D() {
  const stage = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = stage.current
    const pin = el?.parentElement // .hero-pin: Bühne + Text, bleibt während der Szene stehen
    const hero = el?.closest('.hero') as HTMLElement | null // die hohe Sektion, die den Scrollweg der Szene liefert
    if (!el || !pin || !hero) return
    let disposed = false
    let started = false
    let cleanup = () => {}
    const EVTS = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown', 'wheel'] as const
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = matchMedia('(pointer:coarse)').matches
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
    const weak = nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 2)
    // Bei «Bewegung reduzieren» (CSS gibt dann keinen Szenen-Scrollweg) oder schwachen Geräten bleibt das ruhige SVG-Zeichen.
    if (reduce) return
    if (weak) { hero.classList.add('flat'); return }

    // Fortschritt der Szene 0..1 über den zusätzlichen Scrollweg (Sticky). Auch ohne 3D: das SVG blendet weich aus.
    let stickTop = parseFloat(getComputedStyle(pin).top) || 0
    const progress = () => {
      const extra = hero.offsetHeight - pin.offsetHeight
      if (extra < 8) return 0
      return Math.min(1, Math.max(0, (stickTop - hero.getBoundingClientRect().top) / extra))
    }
    let prog = progress()
    const setVar = () => hero.style.setProperty('--p', prog.toFixed(3))
    const onScrollVar = () => { prog = progress(); setVar() }
    const onResizeVar = () => { stickTop = parseFloat(getComputedStyle(pin).top) || 0; onScrollVar() }
    addEventListener('scroll', onScrollVar, { passive: true })
    addEventListener('resize', onResizeVar)
    setVar()

    const start = () => {
      if (started) return
      started = true
      EVTS.forEach((ev) => removeEventListener(ev, start))
      init()
    }
    EVTS.forEach((ev) => addEventListener(ev, start, { once: true, passive: true }))
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    // Desktop: im Leerlauf nachladen. Touch: erst beim ersten Wischen/Tippen (spart Daten und Akku).
    const timer = coarse ? 0 : window.setTimeout(() => (idle ? idle(start, { timeout: 2000 }) : start()), 2200)

    const init = async () => {
      try {
        const THREE = await import('three')
        const { LOGO_SHAPE } = await import('../../lib/logo')
        if (disposed) return
        const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2)
        const r = new THREE.WebGLRenderer({ antialias: dpr < 1.6, alpha: true, powerPreference: 'high-performance' })
        r.setPixelRatio(dpr)
        r.outputColorSpace = THREE.SRGBColorSpace
        r.toneMapping = THREE.ACESFilmicToneMapping
        r.toneMappingExposure = 1.25
        const canvas = r.domElement
        let lost = false
        let stale = false
        canvas.className = 'hero-gl'
        canvas.setAttribute('aria-hidden', 'true')
        pin.prepend(canvas)

        const scene = new THREE.Scene()
        const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80)

        // Studio-Umgebung für Chrom: dunkle Kuppel mit harten Softboxen und einer Horizontlinie.
        const c = document.createElement('canvas')
        c.width = 1024; c.height = 512
        const g = c.getContext('2d')!
        const sky = g.createLinearGradient(0, 0, 0, 512)
        sky.addColorStop(0, '#4a4a4a'); sky.addColorStop(0.36, '#1c1c1c'); sky.addColorStop(0.47, '#5c5c5c'); sky.addColorStop(0.5, '#8a8a8a'); sky.addColorStop(0.53, '#2a2a2a'); sky.addColorStop(1, '#040404')
        g.fillStyle = sky; g.fillRect(0, 0, 1024, 512)
        const box = (x: number, y: number, w: number, h: number, a = 1) => {
          const gr = g.createLinearGradient(x, y, x + w, y)
          gr.addColorStop(0, `rgba(255,255,255,${0.15 * a})`); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, `rgba(255,255,255,${0.15 * a})`)
          g.fillStyle = gr; g.fillRect(x, y, w, h)
        }
        box(110, 140, 80, 210); box(420, 50, 280, 44); box(790, 160, 64, 190, 0.85); box(590, 300, 200, 24, 0.7); box(250, 380, 120, 18, 0.5)
        g.fillStyle = '#9a9a9a'; g.fillRect(0, 252, 1024, 5)
        const tex = new THREE.CanvasTexture(c)
        tex.mapping = THREE.EquirectangularReflectionMapping
        tex.colorSpace = THREE.SRGBColorSpace
        const pm = new THREE.PMREMGenerator(r)
        const env = pm.fromEquirectangular(tex).texture
        scene.environment = env
        tex.dispose()

        // Geometrie: extrudiertes Zeichen, danach in Splitter zerlegen
        const shapes = LOGO_SHAPE.map((s) => {
          const sh = new THREE.Shape(s.o.map((p) => new THREE.Vector2(p[0], p[1])))
          s.h.forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1])))))
          return sh
        })
        const ext = new THREE.ExtrudeGeometry(shapes, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.018, bevelSegments: 4, curveSegments: 6 })
        ext.center()
        // Lange, dünne Dreiecke (Seitenwände, Triangulation) teilen, damit beim Zerlegen keine Streifen entstehen
        const geo = subdivide(THREE, ext.index ? ext.toNonIndexed() : ext, 0.09)
        addShards(THREE, geo)

        // Choreografie im Vertex-Shader (uBreak 0..1):
        //  1. Risse: Splitter rücken minimal auseinander und schrumpfen um 6 %, das Zeichen bleibt lesbar.
        //  2. Zerlegen: Splitter driften seitlich, leicht nach oben und in die Tiefe, drehen langsam, werden dunkler und transparent.
        // Maske im Fragment-Shader: Splitter in Bewegung verschwinden weich vor dem Textblock und unter dem Header.
        const mat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.2, envMapIntensity: 1.25, side: THREE.DoubleSide, transparent: true })
        const U = { uBreak: { value: 0 }, uMask: { value: new THREE.Vector4(0, 40, 9999, 9999) }, uSize: { value: new THREE.Vector3(1, 1, 1) } }
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U)
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', `#include <common>
uniform float uBreak;
attribute vec3 aCenter;
attribute vec3 aDir;
attribute vec3 aCrack;
attribute vec4 aRot;
attribute float aDelay;
varying float vK;
vec3 cxRot(vec3 v, vec3 a, float t){ float s = sin(t), co = cos(t); return v * co + cross(a, v) * s + a * dot(a, v) * (1.0 - co); }`)
            .replace('#include <beginnormal_vertex>', `float cxC = smoothstep(0.0, 0.22, uBreak);
float cxK = clamp((uBreak - aDelay) / 0.27, 0.0, 1.0);
cxK = cxK * cxK * (3.0 - 2.0 * cxK);
vK = cxK;
vec3 objectNormal = cxRot(vec3(normal), aRot.xyz, aRot.w * cxK);
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`)
            .replace('#include <begin_vertex>', `vec3 transformed = aCenter + aCrack * cxC + aDir * cxK + cxRot(position - aCenter, aRot.xyz, aRot.w * cxK) * (1.0 - 0.06 * cxC - 0.3 * cxK);`)
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
uniform vec4 uMask;
uniform vec3 uSize;
varying float vK;`)
            .replace('#include <dithering_fragment>', `#include <dithering_fragment>
float cxY = (uSize.y - gl_FragCoord.y) / uSize.z;
float cxX = gl_FragCoord.x / uSize.z;
float cxM = smoothstep(uMask.x, uMask.y, cxY) * (1.0 - smoothstep(uMask.z, uMask.w, cxY)) * smoothstep(0.0, 32.0, cxX) * smoothstep(0.0, 32.0, uSize.x / uSize.z - cxX);
float cxA = (1.0 - smoothstep(0.55, 1.0, vK)) * mix(1.0, cxM, smoothstep(0.0, 0.08, vK));
gl_FragColor.rgb *= 1.0 - 0.35 * vK;
gl_FragColor.a *= cxA;`)
        }
        const mesh = new THREE.Mesh(geo, mat)
        const group = new THREE.Group()
        group.add(mesh)
        scene.add(group)

        // Licht: Chrom lebt von Reflexen. Kalt von links oben, warm von rechts unten; das Führungslicht wandert sehr langsam.
        const key = new THREE.PointLight(0xffffff, 2.4, 16, 0)
        key.position.set(0, 0, 3)
        scene.add(key)
        const cold = new THREE.DirectionalLight(0xcfe0ff, 0.9)
        cold.position.set(-3, 3, 2)
        const warm = new THREE.DirectionalLight(0xffe6cf, 0.6)
        warm.position.set(3, -2, 2)
        scene.add(cold, warm, new THREE.AmbientLight(0xffffff, 0.12))

        // Grösse: Canvas deckt die ganze Szene (Bühne + Text) ab; die Kamera wird so verschoben,
        // dass das Objekt exakt auf dem SVG-Zeichen liegt.
        let W = 1, H = 1
        const copy = pin.querySelector('.hero-copy') as HTMLElement | null
        const size = () => {
          const hr = pin.getBoundingClientRect(), sr = el.getBoundingClientRect()
          W = Math.max(1, Math.round(hr.width)); H = Math.max(1, Math.round(hr.height))
          r.setSize(W, H, false)
          const S = Math.min(sr.width, sr.height * 0.78) // Kantenlänge des SVG-Zeichens in px
          const t = Math.tan((cam.fov * Math.PI) / 360)
          cam.aspect = W / H
          cam.position.set(0, 0, H / (Math.max(S, 1) * t))
          const dx = sr.left + sr.width / 2 - (hr.left + W / 2)
          const dy = sr.top + sr.height / 2 - (hr.top + H / 2)
          cam.setViewOffset(W, H, -dx, -dy, W, H)
          cam.updateProjectionMatrix()
          // Maske (CSS-px ab Oberkante Szene): oben 0–40 px weich, unten endet sie 16 px über dem Text
          const ct = copy ? copy.getBoundingClientRect().top - hr.top : H
          U.uMask.value.set(0, 40, ct - 72, ct - 16)
          U.uSize.value.set(W * dpr, H * dpr, dpr)
        }

        // Zustand
        let mx = 0.5, my = 0.5, rx = 0, ry = 0, brk = prog, visible = true, raf = 0, lastP = -1
        const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth; my = e.clientY / innerHeight } }
        const onScroll = () => wake()
        addEventListener('pointermove', onMove, { passive: true })
        addEventListener('scroll', onScroll, { passive: true })
        const ro = new ResizeObserver(size); ro.observe(pin); ro.observe(el); size()
        const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake() })
        io.observe(pin)
        const onVis = () => { if (!document.hidden) wake() }
        document.addEventListener('visibilitychange', onVis)

        const t0 = performance.now()
        const tick = (now: number) => {
          raf = 0
          if (lost || !visible || document.hidden) return
          const s = (now - t0) / 1000
          const rest = 1 - Math.min(1, prog * 3)
          // Ruhe: minimale Neigung zum Zeiger (Maus) bzw. kaum merkliche Eigenbewegung (Touch). Kein Dauer-Drehen.
          const ty = (coarse ? Math.sin(s * 0.3) * 0.06 : (mx - 0.5) * 0.3 + Math.sin(s * 0.22) * 0.04) * rest + prog * 0.35
          const tx = (coarse ? Math.cos(s * 0.26) * 0.035 : (my - 0.5) * 0.18) * rest + prog * 0.12
          ry += (ty - ry) * 0.06; rx += (tx - rx) * 0.06; brk += (prog - brk) * 0.14
          if (Math.abs(prog - brk) < 0.0005) brk = prog
          group.rotation.set(rx, ry, 0)
          U.uBreak.value = brk
          // Lichtlauf: das Führungslicht wandert in rund 25 s einmal über das Chrom
          const lx = Math.sin(s * 0.25) * 2.6 + (coarse ? 0 : (mx - 0.5) * 2)
          const ly = Math.cos(s * 0.19) * 1.4 - (coarse ? 0 : (my - 0.5) * 1.4)
          key.position.set(lx, ly, 3)
          const op = 1 - smooth(0.93, 0.999, brk)
          if (op !== lastP) { canvas.style.opacity = op < 1 ? String(op) : ''; lastP = op }
          if (op > 0) r.render(scene, cam)
          raf = requestAnimationFrame(tick)
        }
        const wake = () => { if (!raf && !lost) raf = requestAnimationFrame(tick) }
        // Kontextverlust: nicht ins Leere rendern, sofort wieder das SVG-Zeichen zeigen (kein dunkles Loch)
        const onLost = (e: Event) => {
          e.preventDefault() // erlaubt dem Browser, den Kontext wiederherzustellen
          lost = true
          cancelAnimationFrame(raf); raf = 0
          el.classList.remove('ready')
        }
        // Wiederhergestellt: alles frisch aufbauen (Umgebungs-Textur und Shader sind mit dem alten Kontext weg)
        const onRestored = () => {
          if (disposed) return
          stale = true // Puffer und Texturen gehörten zum alten Kontext: nicht mehr freigeben, nur verwerfen
          cleanup()
          cleanup = () => {}
          void init()
        }
        canvas.addEventListener('webglcontextlost', onLost)
        canvas.addEventListener('webglcontextrestored', onRestored)
        wake()
        // erst einblenden, wenn das erste Bild gerendert ist: kein Flackern
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ready')))

        cleanup = () => {
          cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect()
          removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll)
          document.removeEventListener('visibilitychange', onVis)
          canvas.removeEventListener('webglcontextlost', onLost)
          canvas.removeEventListener('webglcontextrestored', onRestored)
          if (!stale) {
            geo.dispose(); if (geo !== ext) ext.dispose(); mat.dispose(); env.dispose(); pm.dispose(); r.dispose()
            // Kontext sofort freigeben, nicht erst bei der Garbage Collection (Browser erlauben nur ~16 gleichzeitig)
            if (!lost) { try { r.forceContextLoss() } catch { /* schon weg */ } }
          }
          canvas.remove()
          el.classList.remove('ready')
        }
      } catch {
        setFallback(true)
      }
    }
    return () => {
      disposed = true
      clearTimeout(timer)
      EVTS.forEach((ev) => removeEventListener(ev, start))
      removeEventListener('scroll', onScrollVar)
      removeEventListener('resize', onResizeVar)
      cleanup()
    }
  }, [])

  return (
    <div className="stage" ref={stage}>
      {/* Server-gerendertes Zeichen mit Chrom-Verlauf: sofort sichtbar (LCP), wird vom 3D-Objekt deckungsgleich überblendet */}
      <svg viewBox="0 0 100 100" className={`stage-fallback${fallback ? ' keep' : ''}`} aria-hidden="true">
        <defs>
          <linearGradient id="cx-chrome" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#dcdcda" />
            <stop offset="0.38" stopColor="#8c8c8a" />
            <stop offset="0.5" stopColor="#3a3a3a" />
            <stop offset="0.56" stopColor="#bdbdba" />
            <stop offset="0.8" stopColor="#626260" />
            <stop offset="1" stopColor="#adadaa" />
          </linearGradient>
        </defs>
        <path d={LOGO_PATH} fill="url(#cx-chrome)" />
      </svg>
    </div>
  )
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Deterministischer Zufall, damit der Bruch bei jedem Besuch gleich aussieht. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

/**
 * Teilt die Dreiecke in rund 64 Splitter (nächster Keimpunkt in der Ebene) und schreibt pro Ecke:
 * Splitter-Mitte, Riss-Versatz, Driftrichtung (seitlich, leicht nach oben, in die Tiefe; nie nach unten zum Text),
 * Drehachse/-winkel (langsam) und Verzögerung (aussen beginnt es, die Mitte hält am längsten).
 */
function addShards(THREE: typeof import('three'), geo: import('three').BufferGeometry) {
  const pos = geo.getAttribute('position') as import('three').BufferAttribute
  const n = pos.count
  const tris = n / 3
  const rand = rng(23)
  const cx = new Float32Array(tris), cy = new Float32Array(tris), cz = new Float32Array(tris)
  for (let t = 0; t < tris; t++) {
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 3; k++) { x += pos.getX(t * 3 + k); y += pos.getY(t * 3 + k); z += pos.getZ(t * 3 + k) }
    cx[t] = x / 3; cy[t] = y / 3; cz[t] = z / 3
  }
  const K = 64
  const seeds: [number, number][] = []
  for (let i = 0; i < K; i++) { const t = Math.floor(rand() * tris); seeds.push([cx[t], cy[t]]) }
  const owner = new Int32Array(tris)
  const sum = Array.from({ length: K }, () => [0, 0, 0, 0])
  for (let t = 0; t < tris; t++) {
    let best = 0, bd = Infinity
    for (let i = 0; i < K; i++) { const dx = cx[t] - seeds[i][0], dy = cy[t] - seeds[i][1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i } }
    owner[t] = best
    const s = sum[best]; s[0] += cx[t]; s[1] += cy[t]; s[2] += cz[t]; s[3]++
  }
  const shard = sum.map((s) => {
    const m = Math.max(1, s[3])
    const c = [s[0] / m, s[1] / m, s[2] / m]
    const len = Math.hypot(c[0], c[1]) || 1
    const crackLen = 0.02 + rand() * 0.025
    const crack = [(c[0] / len) * crackLen, (c[1] / len) * crackLen, (rand() - 0.5) * 0.06]
    const sx = Math.abs(c[0]) < 0.12 ? (rand() < 0.5 ? -1 : 1) : Math.sign(c[0])
    const dir = [sx * (0.35 + rand() * 0.9) + c[0] * 0.3, 0.12 + rand() * 0.5 + Math.max(c[1], 0) * 0.25, -(1.5 + rand() * 4)]
    const ax = [rand() - 0.5, rand() - 0.5, rand() - 0.5]
    const al = Math.hypot(ax[0], ax[1], ax[2]) || 1
    const rot = [ax[0] / al, ax[1] / al, ax[2] / al, (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 1.0)]
    return { c, crack, dir, rot, delay: 0, key: -Math.hypot(c[0], c[1]) + rand() * 0.35 }
  })
  // Reihenfolge: aussen beginnt es, die Mitte hält am längsten. Start zwischen 0.12 und 0.68, Dauer 0.27.
  const order = shard.map((_, i) => i).sort((a, b) => shard[a].key - shard[b].key)
  order.forEach((i, r) => { shard[i].delay = 0.12 + (r / (K - 1)) * 0.56 })
  const aCenter = new Float32Array(n * 3), aCrack = new Float32Array(n * 3), aDir = new Float32Array(n * 3), aRot = new Float32Array(n * 4), aDelay = new Float32Array(n)
  for (let v = 0; v < n; v++) {
    const s = shard[owner[Math.floor(v / 3)]]
    aCenter.set(s.c, v * 3); aCrack.set(s.crack, v * 3); aDir.set(s.dir, v * 3); aRot.set(s.rot, v * 4); aDelay[v] = s.delay
  }
  geo.setAttribute('aCenter', new THREE.BufferAttribute(aCenter, 3))
  geo.setAttribute('aCrack', new THREE.BufferAttribute(aCrack, 3))
  geo.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3))
  geo.setAttribute('aRot', new THREE.BufferAttribute(aRot, 4))
  geo.setAttribute('aDelay', new THREE.BufferAttribute(aDelay, 1))
}

/** Teilt Dreiecke an der längsten Kante, bis keine Kante länger als `max` ist (alle Attribute werden interpoliert). */
function subdivide(THREE: typeof import('three'), src: import('three').BufferGeometry, max: number) {
  const names = Object.keys(src.attributes)
  const attrs = names.map((nm) => src.getAttribute(nm) as import('three').BufferAttribute)
  const sizes = attrs.map((a) => a.itemSize)
  const out: number[][] = names.map(() => [])
  const pos = src.getAttribute('position') as import('three').BufferAttribute
  const vert = (i: number) => attrs.map((a, k) => Array.from({ length: sizes[k] }, (_, c) => a.array[i * sizes[k] + c] as number))
  const mid = (a: number[][], b: number[][]) => a.map((arr, k) => arr.map((v, c) => (v + b[k][c]) / 2))
  const d2 = (a: number[][], b: number[][]) => (a[0][0] - b[0][0]) ** 2 + (a[0][1] - b[0][1]) ** 2 + (a[0][2] - b[0][2]) ** 2
  const pi = names.indexOf('position')
  const m2 = max * max
  const emit = (t: number[][][]) => t.forEach((v) => v.forEach((arr, k) => out[k].push(...arr)))
  for (let i = 0; i < pos.count; i += 3) {
    const stack: number[][][][] = [[vert(i), vert(i + 1), vert(i + 2)]]
    let guard = 0
    while (stack.length) {
      const [a, b, c] = stack.pop()!
      const P = (v: number[][]) => [v[pi]]
      const ab = d2(P(a), P(b)), bc = d2(P(b), P(c)), ca = d2(P(c), P(a))
      const m = Math.max(ab, bc, ca)
      if (m <= m2 || ++guard > 400) { emit([a, b, c]); continue }
      if (m === ab) { const x = mid(a, b); stack.push([a, x, c], [x, b, c]) }
      else if (m === bc) { const x = mid(b, c); stack.push([a, b, x], [a, x, c]) }
      else { const x = mid(c, a); stack.push([a, b, x], [x, b, c]) }
    }
  }
  const g = new THREE.BufferGeometry()
  names.forEach((nm, k) => g.setAttribute(nm, new THREE.Float32BufferAttribute(out[k], sizes[k])))
  return g
}
