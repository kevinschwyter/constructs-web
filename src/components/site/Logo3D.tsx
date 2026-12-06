'use client'
import { useEffect, useRef, useState } from 'react'
import { LOGO_PATH } from '../../lib/logo'

/** Das CONSTRUCTS-Zeichen als Chrom-Objekt im Dunkeln, dreht sich zum Cursor (bzw. Finger). */
export function Logo3D() {
  const stage = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    let disposed = false
    let cleanup = () => {}
    const el = stage.current
    if (!el) return
    // 3D erst nach erster Interaktion oder wenn der Browser Leerlauf hat: schnelle Ladezeit, SVG ist sofort da
    const start = () => {
      if (started) return
      started = true
      ;['pointermove', 'touchstart', 'scroll', 'keydown'].forEach((ev) => removeEventListener(ev, start))
      init()
    }
    let started = false
    ;['pointermove', 'touchstart', 'scroll', 'keydown'].forEach((ev) => addEventListener(ev, start, { once: true, passive: true }))
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    // Auf Touch-Geräten erst beim ersten Wischen/Tippen starten (spart Akku und Ladezeit),
    // bei «Daten sparen» oder schwachen Geräten bleibt das SVG-Zeichen
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
    const weak = nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 2)
    const coarse = matchMedia('(pointer:coarse)').matches
    const timer = weak || coarse ? 0 : setTimeout(() => (idle ? idle(start, { timeout: 2000 }) : start()), 2500)
    if (weak) started = true
    const init = async () => {
      try {
        const THREE = await import('three')
        const { LOGO_SHAPE } = await import('../../lib/logo')
        if (disposed) return
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
        const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
        r.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.5 : 2))
        r.outputColorSpace = THREE.SRGBColorSpace
        r.toneMapping = THREE.ACESFilmicToneMapping
        r.toneMappingExposure = 1.1
        el.appendChild(r.domElement)
        const scene = new THREE.Scene()
        const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
        cam.position.set(0, 0, 5.4)
        // Studio-Umgebung: Softboxen auf dunkler Kugel
        const c = document.createElement('canvas'); c.width = 1024; c.height = 512
        const g = c.getContext('2d')!
        const sky = g.createLinearGradient(0, 0, 0, 512)
        sky.addColorStop(0, '#2a2a2a'); sky.addColorStop(0.5, '#0c0c0c'); sky.addColorStop(1, '#050505')
        g.fillStyle = sky; g.fillRect(0, 0, 1024, 512)
        g.fillStyle = '#fff'
        ;[[120, 150, 70, 200], [430, 60, 260, 40], [780, 170, 60, 180], [600, 300, 180, 26]].forEach((b) => g.fillRect(b[0], b[1], b[2], b[3]))
        g.fillStyle = '#bbb'; g.fillRect(0, 250, 1024, 6)
        const tex = new THREE.CanvasTexture(c)
        tex.mapping = THREE.EquirectangularReflectionMapping
        tex.colorSpace = THREE.SRGBColorSpace
        const pm = new THREE.PMREMGenerator(r)
        scene.environment = pm.fromEquirectangular(tex).texture
        tex.dispose()
        const shapes = LOGO_SHAPE.map((s) => {
          const sh = new THREE.Shape(s.o.map((p) => new THREE.Vector2(p[0], p[1])))
          s.h.forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1])))))
          return sh
        })
        const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.018, bevelSegments: 5, curveSegments: 6 })
        geo.center()
        const mat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 1, roughness: 0.24 })
        const mesh = new THREE.Mesh(geo, mat)
        scene.add(mesh)
        const spot = new THREE.PointLight(0xffffff, 2.2, 12, 0)
        spot.position.set(0, 0, 3)
        scene.add(spot)
        scene.add(new THREE.AmbientLight(0xffffff, 0.15))

        let rx = 0, ry = 0, mx = 0.5, my = 0.5, visible = true
        const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight }
        addEventListener('pointermove', onMove, { passive: true })
        const size = () => {
          const w = el.clientWidth, h = el.clientHeight
          if (!w || !h) return
          r.setSize(w, h, false)
          r.domElement.style.width = '100%'; r.domElement.style.height = '100%'
          cam.aspect = w / h
          const fit = 2.35, t = Math.tan((cam.fov * Math.PI) / 360)
          cam.position.z = Math.max(fit / (2 * t), fit / (2 * t * cam.aspect))
          cam.updateProjectionMatrix()
        }
        const ro = new ResizeObserver(size); ro.observe(el); size()
        const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting }); io.observe(el)
        const t0 = performance.now()
        let raf = 0
        const tick = (t: number) => {
          if (visible) {
            const s = (t - t0) / 1000
            const ty = (mx - 0.5) * 1.1 + (reduce ? 0 : Math.sin(s * 0.5) * 0.18)
            const tx = (my - 0.5) * 0.7
            ry += (ty - ry) * 0.06; rx += (tx - rx) * 0.06
            mesh.rotation.set(rx, ry, 0)
            spot.position.set((mx - 0.5) * 6, -(my - 0.5) * 4, 3)
            r.render(scene, cam)
          }
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        el.classList.add('ready')
        cleanup = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove)
          geo.dispose(); mat.dispose(); pm.dispose(); r.dispose(); r.domElement.remove()
        }
      } catch {
        setFallback(true)
      }
    }
    return () => {
      disposed = true
      clearTimeout(timer)
      ;['pointermove', 'touchstart', 'scroll', 'keydown'].forEach((ev) => removeEventListener(ev, start))
      cleanup()
    }
  }, [])

  return (
    <div className="stage" ref={stage}>
      {/* Server-gerendertes Zeichen: sofort sichtbar (LCP), wird vom 3D-Objekt ersetzt */}
      <svg viewBox="0 0 100 100" className={`stage-fallback${fallback ? ' keep' : ''}`} aria-hidden="true">
        <path d={LOGO_PATH} />
      </svg>
    </div>
  )
}
