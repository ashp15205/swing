import { cityPlan, plan } from './minimap.js'
import { credit } from '../input/ink.js'

const ground = '#2e2c3a', ink = '#201b34', cool = '#47d8c7', arrow = '#ff7a4a', paper = '#ffedcf'
const backGlyph = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10.4 4.3 12.6 6 8.3 10.6l12.6-.5.1 3.4-12.8.3 4.6 4.3-2 2.1L2.7 12z"/></svg>'

const style = `
.ink-controls article.citymap .map-frame {
  position:relative;
  margin-top:8px;
  background:${ground};
  border:2px solid ${ink};
  box-shadow:-2px 2px 0 ${ink};
}
.ink-controls article.citymap canvas {
  display:block;
  width:100%;
  aspect-ratio:1 / 1;
}
.ink-controls article.citymap .compass {
  position:absolute;
  top:7px;
  right:9px;
  font:italic 800 15px/1 'Barlow Condensed',sans-serif;
  color:${paper};
  background:#161328d8;
  padding:3px 7px 4px;
  clip-path:polygon(4% 6%,98% 0,94% 94%,0 100%);
}
.ink-controls article.citymap .legend {
  display:flex;
  flex-wrap:wrap;
  gap:10px 14px;
  margin-top:10px;
  font-size:13px;
  color:#73444b;
}
.ink-controls article.citymap .legend span {
  display:inline-flex;
  align-items:center;
  gap:5px;
}
.ink-controls article.citymap .legend i {
  display:inline-block;
  width:10px;
  height:10px;
  border:1.5px solid ${ink};
  border-radius:50%;
}
.ink-controls article.citymap .legend i.you {background:${arrow};border-radius:2px;transform:rotate(45deg)}
.ink-controls article.citymap .legend i.tall {background:#ffce78}
.ink-controls article.citymap .legend i.next {background:${cool}}
`

const markup = `<style>${style}</style>
  <header>
    <h2 id="map-title">City Map</h2>
    <button type="button" class="back">${backGlyph}<span>Back</span></button>
  </header>
  <div class="map-frame">
    <canvas aria-label="Full map of the city showing your location"></canvas>
    <span class="compass" aria-hidden="true">N</span>
  </div>
  <div class="legend" aria-hidden="true">
    <span><i class="you"></i>You</span>
    <span><i class="tall"></i>Tallest towers</span>
    <span class="race-dot" hidden><i class="next"></i>Next sphere</span>
  </div>
  ${credit}`

// Compute world-to-canvas fit (North = +Z up, East = -X right) for a given
// set of building footprints and canvas pixel dimensions.
export function projectBounds(blocks, width, height, pad = 16) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (let i = 0; i < blocks.length; i += 6) {
    const r = Math.hypot(blocks[i + 2], blocks[i + 3])
    x0 = Math.min(x0, blocks[i] - r); x1 = Math.max(x1, blocks[i] + r)
    z0 = Math.min(z0, blocks[i + 1] - r); z1 = Math.max(z1, blocks[i + 1] + r)
  }
  const spanX = Math.max(1, x1 - x0), spanZ = Math.max(1, z1 - z0)
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanZ)
  const cx = width / 2, cz = height / 2
  const midX = (x0 + x1) / 2, midZ = (z0 + z1) / 2
  return {
    scale,
    sx: x => cx - (x - midX) * scale,
    sy: z => cz - (z - midZ) * scale
  }
}

export function cityMap({ host, blocks, water, view, read }) {
  host.innerHTML = markup
  const canvas = host.querySelector('canvas')
  const backBtn = host.querySelector('.back')
  const raceDot = host.querySelector('.race-dot')
  const c = canvas.getContext('2d')
  let origin = 'menu'

  function draw() {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1)
    const css = canvas.clientWidth || 300
    const size = Math.round(css * ratio)
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size
    }
    if (!c || !blocks?.length) return
    const { scale, sx, sy } = projectBounds(blocks, size, size, 12 * ratio)
    c.clearRect(0, 0, size, size)
    c.fillStyle = ground
    c.fillRect(0, 0, size, size)

    const city = cityPlan(blocks, water)
    if (city) {
      c.save()
      const m = scale * plan
      c.setTransform(-m, 0, 0, -m, sx(city.x0), sy(city.z0))
      c.drawImage(city.canvas, 0, 0)
      c.restore()
    }

    const info = read?.() || {}
    const racing = info.state === 'ready' || info.state === 'run'
    raceDot.hidden = !racing
    if (racing && info.course) {
      for (let j = info.mark > 0 ? 1 : 0; j >= 0; j--) {
        const ring = info.course[info.mark + j]
        if (!ring) continue
        c.save()
        c.globalAlpha = j ? 0.45 : 1
        c.beginPath()
        c.arc(sx(ring.x), sy(ring.z), (j ? 4 : 6) * ratio, 0, 2 * Math.PI)
        c.fillStyle = cool
        c.fill()
        c.lineWidth = 2 * ratio
        c.strokeStyle = ink
        c.stroke()
        c.restore()
      }
    }

    if (typeof info.x === 'number' && typeof info.z === 'number') {
      const px = sx(info.x), py = sy(info.z)
      const fx = info.fx ?? 0, fz = info.fz ?? -1
      const fl = Math.hypot(fx, fz) || 1
      const angle = Math.atan2(-fx / fl, fz / fl)
      const s = 7 * ratio

      c.save()
      c.beginPath()
      c.arc(px, py, s * 1.9, 0, 2 * Math.PI)
      c.strokeStyle = paper
      c.lineWidth = 1.6 * ratio
      c.globalAlpha = 0.7
      c.stroke()
      c.restore()

      c.save()
      c.translate(px, py)
      c.rotate(angle)
      c.beginPath()
      c.moveTo(0, -s * 1.35)
      c.lineTo(s * 0.85, s)
      c.lineTo(0, s * 0.45)
      c.lineTo(-s * 0.85, s)
      c.closePath()
      c.fillStyle = arrow
      c.fill()
      c.lineJoin = 'round'
      c.lineWidth = 2 * ratio
      c.strokeStyle = ink
      c.stroke()
      c.restore()
    }
  }

  function open(from = 'menu') {
    origin = from
    view('map')
    draw()
    backBtn.focus()
  }

  function back() {
    view(origin)
  }

  backBtn.onclick = back

  function navigate(step) {
    if (!step) backBtn.click()
  }

  return {
    open,
    back,
    draw,
    navigate,
    get showing() { return !host.hidden }
  }
}
