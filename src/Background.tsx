import { useEffect, useRef } from 'react'
import { createDrops, createPushedPointer } from './drops'
import { currentLook, currentRings, randomChar } from './wave'
import { calmMotion, FIREWORKS, WORD_END } from './win'
import type { Effect, Win } from './win'

const FONT_SIZE = 13
const LINE_HEIGHT = 15
const FRAME_INTERVAL = 1000 / 72
const LIGHT = [-0.48, -0.58, 0.66]

const POINTER_RADIUS = 90
// Where the skin of a drop is: it glows, and the inside stays dark
const SKIN = 0.26
// The soft light behind the characters is a tiny copy of them, scaled up
const GLOW_SIZE = 7
const GLOW = 0.5
// How the drop of the pointer floats after it: never faster than FOLLOW_SPEED pixels per second,
// slower and slower when it gets near, and with a soft start
const FOLLOW = 0.8
const FOLLOW_SPEED = 230
const FOLLOW_EASE = 3
const DRIFT = 0.24

// After a right answer: waves that cross the screen, one in each color
const WIN_TIME = 3.2
const WAVE_LIFE = 2.2
const WIN_SPEED = 1150
const WIN_RINGS = [0.16, 0.36, 0.56]
const WIN_WIDTH = 105
const WAVE_RISE = 34

const CORAL = [255, 124, 92]
const TEAL = [70, 222, 208]
const PINK = [255, 122, 200]
// Only the pointer has this one
const LIME = [200, 255, 74]
const COLORS = [CORAL, TEAL, PINK]

type Blast = { effect: Effect; x: number; y: number; power: number; start: number }

/** Dark liquid drops with a glowing skin, made of characters. They melt into each other and are drawn to the pointer. */
export function Background({ ramp, win }: { ramp: string; win: Win | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rampRef = useRef(ramp)
  const blastRef = useRef<Blast>({ effect: 'explosion', x: 0, y: 0, power: 0, start: -Infinity })

  useEffect(() => {
    rampRef.current = ramp
  }, [ramp])

  useEffect(() => {
    if (!win?.big) return
    const { x, y, width, height } = win.box
    blastRef.current = {
      effect: win.effect,
      x: x + width / 2,
      y: y + height / 2,
      power: win.power,
      start: performance.now() / 1000,
    }
  }, [win])

  useEffect(() => {
    const canvas = canvasRef.current!
    const context = canvas.getContext('2d')!
    // One pixel per character. It colors the white text in one go.
    const paint = document.createElement('canvas')
    const paintContext = paint.getContext('2d')!
    const glowing = document.createElement('canvas')
    const glowContext = glowing.getContext('2d')!
    let image = paintContext.createImageData(1, 1)
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, speedX: 0, speedY: 0, strength: 0, targetStrength: 0 }
    const moveDrops = createDrops(COLORS)
    const pushPointer = createPushedPointer()
    let phase = 40
    let before = 0

    const draw = (seconds: number) => {
      const { clientWidth: width, clientHeight: height } = canvas
      if (!width || !height) return
      const step = Math.min(0.1, Math.max(0, seconds - before))
      before = seconds
      const scale = Math.min(devicePixelRatio, 1.5)
      const pixelWidth = Math.round(width * scale)
      const pixelHeight = Math.round(height * scale)
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight
      context.setTransform(scale, 0, 0, scale, 0, 0)
      context.clearRect(0, 0, width, height)
      context.font = `${FONT_SIZE}px Consolas, "Cascadia Mono", Menlo, monospace`
      context.textBaseline = 'top'
      const cellWidth = context.measureText('M').width
      const columns = Math.ceil(width / cellWidth)
      const rows = Math.ceil(height / LINE_HEIGHT)
      if (paint.width !== columns || paint.height !== rows) {
        paint.width = columns
        paint.height = rows
        glowing.width = Math.ceil(columns / GLOW_SIZE)
        glowing.height = Math.ceil(rows / (GLOW_SIZE / 2))
        image = paintContext.createImageData(columns, rows)
      }
      const { data } = image

      const ease = 1 - Math.exp(-step * FOLLOW_EASE)
      const fade = 1 - Math.exp(-step * 2.5)
      const wayX = pointer.targetX - pointer.x
      const wayY = pointer.targetY - pointer.y
      const pace = FOLLOW / Math.hypot(1, (Math.hypot(wayX, wayY) * FOLLOW) / FOLLOW_SPEED)
      pointer.speedX += (wayX * pace - pointer.speedX) * ease
      pointer.speedY += (wayY * pace - pointer.speedY) * ease
      pointer.x += pointer.speedX * step
      pointer.y += pointer.speedY * step
      pointer.strength += (pointer.targetStrength - pointer.strength) * fade

      const blast = blastRef.current
      const blastAge = seconds - blast.start
      const blasting = blastAge >= 0 && blastAge < WIN_TIME
      // The drops rush along their paths after a right answer, then calm down
      const rush = blasting ? 9 * (1 - blastAge / WIN_TIME) ** 2 : 0
      phase += step * DRIFT * (1 + rush)
      const rings = currentRings()
      const offset = pushPointer(step, width, pointer, rings)
      const shown = {
        x: pointer.x + offset.x,
        y: pointer.y + offset.y,
        strength: pointer.strength,
      }
      const drops = moveDrops(step, phase, rush, width, height, shown, rings).map(
        ({ x, y, radius, weight, color }) => ({ x, y, radius, weight, color }),
      )
      if (shown.strength > 0.01) {
        const { x, y, strength } = shown
        drops.push({ x, y, radius: POINTER_RADIUS, weight: strength, color: LIME })
      }

      const lookAt = currentLook()
      const lines: string[] = []
      for (let row = 0; row < rows; row++) {
        let line = ''
        for (let column = 0; column < columns; column++) {
          const x = (column + 0.5) * cellWidth
          const y = (row + 0.5) * LINE_HEIGHT

          let field = 0
          let slopeX = 0
          let slopeY = 0
          let red = 0
          let green = 0
          let blue = 0
          let total = 0
          let own = 0
          for (const drop of drops) {
            const awayX = (x - drop.x) / drop.radius
            const awayY = (y - drop.y) / drop.radius
            const inside = 1 - awayX * awayX - awayY * awayY
            if (inside <= 0) continue
            const amount = inside * inside * drop.weight
            field += amount
            slopeX += awayX * inside * drop.weight
            slopeY += awayY * inside * drop.weight
            // Squared, so that two colors only mix where the drops meet
            let share = amount * amount
            if (drop.color === LIME) {
              // Its color wins where it melts into other drops
              share *= 6
              own = amount
            }
            total += share
            red += drop.color[0] * share
            green += drop.color[1] * share
            blue += drop.color[2] * share
          }

          let bright = 0
          let shine = 0
          if (total > 0) {
            red /= total
            green /= total
            blue /= total
            // The slope of the liquid tells which way it faces, so it can be lit
            const length = Math.hypot(slopeX * 2.4, slopeY * 2.4, 0.75)
            const light =
              (slopeX * 2.4 * LIGHT[0] + slopeY * 2.4 * LIGHT[1] + 0.75 * LIGHT[2]) / length
            const lit = Math.max(0, light)
            const off = field - SKIN
            const skin = Math.exp(-((off / (off < 0 ? 0.09 : 0.11)) ** 2))
            const inside = smooth(off / 0.3)
            bright = skin * (0.16 + 0.46 * lit) + inside * 0.05 + 0.03 * smooth(field / 0.12)
            shine = inside * lit ** 22 * 0.35
            bright += shine * 0.5
            // Inside other drops the pointer is only a soft light, without an edge
            bright += 0.14 * smooth(own)
          }

          const look = lookAt?.(x, y)
          if (look && look.light > 0) {
            const { light, color } = look
            red += (color[0] - red) * light
            green += (color[1] - green) * light
            blue += (color[2] - blue) * light
            bright = Math.max(bright, light * 0.85)
            shine = Math.max(shine, look.hot * 0.85)
          }

          if (blasting) {
            const spark = sparkle(column, row, Math.floor(seconds * 12)) > 0.93 ? 0.8 : 0
            const passing = waveAt(blast, blastAge, x, y, width, height, spark)
            const strength = Math.min(1, passing.strength * (0.7 + 0.5 * blast.power))
            if (strength > 0) {
              const color = COLORS[passing.color]
              red += (color[0] - red) * strength
              green += (color[1] - green) * strength
              blue += (color[2] - blue) * strength
              bright = Math.max(bright, strength)
            }
          }

          if (bright < 0.03) {
            line += ' '
            data[(row * columns + column) * 4 + 3] = 0
            continue
          }
          bright = Math.min(1, bright)
          const chars = look ? look.ramp : rampRef.current
          line += look?.scramble ? randomChar(chars) : chars[Math.round(bright * (chars.length - 1))]
          const i = (row * columns + column) * 4
          data[i] = red + (255 - red) * shine
          data[i + 1] = green + (255 - green) * shine
          data[i + 2] = blue + (255 - blue) * shine
          data[i + 3] = 255 * bright ** 0.8
        }
        lines.push(line)
      }

      context.fillStyle = '#fff'
      lines.forEach((line, row) => {
        if (line.trim()) context.fillText(line, 0, row * LINE_HEIGHT)
      })
      paintContext.putImageData(image, 0, 0)
      context.globalCompositeOperation = 'source-in'
      context.imageSmoothingEnabled = false
      context.drawImage(paint, 0, 0, columns * cellWidth, rows * LINE_HEIGHT)
      context.globalCompositeOperation = 'destination-over'
      glowContext.clearRect(0, 0, glowing.width, glowing.height)
      glowContext.imageSmoothingQuality = 'high'
      glowContext.drawImage(paint, 0, 0, glowing.width, glowing.height)
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      context.globalAlpha = GLOW
      context.drawImage(glowing, 0, 0, columns * cellWidth, rows * LINE_HEIGHT)
      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
    }

    if (calmMotion()) {
      const redraw = () => draw(0)
      redraw()
      window.addEventListener('resize', redraw)
      return () => window.removeEventListener('resize', redraw)
    }

    const follow = (event: PointerEvent) => {
      pointer.targetX = event.clientX
      pointer.targetY = event.clientY
      if (pointer.strength < 0.01) {
        pointer.x = event.clientX
        pointer.y = event.clientY
        pointer.speedX = 0
        pointer.speedY = 0
      }
      pointer.targetStrength = 1
    }
    const release = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') pointer.targetStrength = 0
    }
    const leave = () => {
      pointer.targetStrength = 0
    }

    let request = 0
    let last = -Infinity
    const loop = (now: number) => {
      request = requestAnimationFrame(loop)
      if (now - last < FRAME_INTERVAL - 2) return
      last = now
      draw(now / 1000)
    }
    request = requestAnimationFrame(loop)
    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div className="background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}

const wave = { strength: 0, color: 0 }

/** The strongest wave that passes the given place. Each celebration has its own shape. */
function waveAt(
  { effect, x: centerX, y: centerY }: Blast,
  age: number,
  x: number,
  y: number,
  width: number,
  height: number,
  spark: number,
) {
  wave.strength = 0
  // A steep front, then sparks that die out behind it
  const add = (color: number, delay: number, reach: number, speed: number, thickness: number) => {
    const behind = (age - delay) * speed - reach
    if (age < delay || behind < 0) return
    const front = Math.max(0, 1 - behind / thickness) * Math.min(1, behind / WAVE_RISE)
    const fade = 1 - (age - delay) / WAVE_LIFE
    const strength = Math.max(front, spark * Math.exp(-behind / 380)) * fade
    if (strength > wave.strength) {
      wave.strength = strength
      wave.color = color
    }
  }

  if (effect === 'word') {
    // Curtains open up and down, and rings follow when the word flies apart
    const reach = Math.abs(y - centerY) + Math.sin(x * 0.02 + age * 6) * 22
    WIN_RINGS.forEach((delay, ring) => add(ring, delay, reach, 700, 70))
    const distance = Math.hypot((x - centerX) * 0.7, y - centerY)
    WIN_RINGS.forEach((delay, ring) => add(ring, WORD_END + delay - 0.16, distance, 1300, WIN_WIDTH))
  } else if (effect === 'fireworks') {
    FIREWORKS.forEach((firework, index) => {
      const distance = Math.hypot(x - firework.x * width, y - firework.y * height)
      if (distance < 420) add(index % 3, firework.time, distance, 620, 60)
    })
  } else if (effect === 'vortex') {
    // Three arms that turn around the picture
    const distance = Math.hypot(x - centerX, y - centerY)
    if (distance < age * WIN_SPEED) {
      const turns = (Math.atan2(y - centerY, x - centerX) + distance * 0.006 - age * 4) / (Math.PI * 2)
      const arm = (((turns * 3) % 3) + 3) % 3
      const inside = arm % 1
      const fade = Math.min(1, age * 3) * Math.max(0, 1 - age / 2.6)
      wave.color = Math.floor(arm)
      wave.strength = Math.max(Math.min(1 - inside * 2.6, inside * 14), spark * (1 - inside)) * fade
    }
  } else {
    const distance = Math.hypot(x - centerX, y - centerY)
    WIN_RINGS.forEach((delay, ring) => add(ring, delay, distance, WIN_SPEED, WIN_WIDTH))
  }
  return wave
}

function sparkle(column: number, row: number, tick: number): number {
  const value = Math.sin(column * 12.9898 + row * 78.233 + tick * 37.719) * 43758.5453
  return value - Math.floor(value)
}

const smooth = (value: number) => {
  const share = Math.min(1, Math.max(0, value))
  return share * share * (3 - 2 * share)
}
