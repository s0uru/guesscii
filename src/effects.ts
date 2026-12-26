import { sampleCells } from './ascii'
import { FIREWORKS, WORD_END } from './win'
import type { Effect } from './win'

const COLUMNS = 46
const GLYPH = 40
export const SPRITE = 56
// Some characters fly in these colors instead of the picture's own
const SPARKS = ['#ffffff', '#ff8465', '#4fe0d2', '#ff86cf']
const WORD_POINTS = 850

/** Where a character is at some moment. `size` is the font size, `alpha` 0 hides it. */
export type Place = { x: number; y: number; size: number; angle: number; alpha: number }
type Particle = { sprite: HTMLCanvasElement; move: (seconds: number, place: Place) => void }

export type Stage = {
  drawing: HTMLCanvasElement
  word: string
  ramp: string
  power: number
  box: DOMRect
  width: number
  height: number
}

export type Show = {
  duration: number
  particles: Particle[]
  /** How much the game is darkened behind the characters. */
  shade: (seconds: number) => number
}

/** A character of the picture at its starting place on the screen. */
type Start = { x: number; y: number; char: string; color: string }

export function createShow(effect: Effect, stage: Stage): Show {
  const { box, drawing, ramp } = stage
  const { cells, columns, rows } = sampleCells(drawing, COLUMNS, ramp)
  const starts = cells.map(({ column, row, char, color }) => ({
    x: box.x + ((column + 0.5) / columns) * box.width,
    y: box.y + ((row + 0.5) / rows) * box.height,
    char,
    color,
  }))
  return SHOWS[effect](stage, starts, (box.width / columns) * 1.9)
}

type Create = (stage: Stage, starts: Start[], size: number) => Show

/** The picture is pulled in, then thrown out past the player. */
const explosion: Create = ({ box, power }, starts, size) => {
  const spriteFor = createSprites()
  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2
  const force = 0.75 + power * 0.65
  const pullTime = 0.16
  return {
    duration: 2.1,
    shade: () => 0,
    particles: starts.map((start) => {
      const x = start.x - centerX
      const y = start.y - centerY
      const direction = Math.atan2(y, x) + spread(0.35)
      const speed = (160 + Math.random() * 620) * force
      const speedX = Math.cos(direction) * speed
      const speedY = Math.sin(direction) * speed - 60
      const speedZ = Math.random() ** 1.3 * 1.05 - 0.2
      const spin = spread(4.5)
      const life = 0.9 + Math.random()
      return {
        sprite: spriteFor(start.char, sparkOr(start.color, 0.3)),
        move(seconds, place) {
          const age = Math.max(0, seconds - pullTime)
          const travel = 1 - Math.exp(-age * 2.4)
          const squeeze = 1 - 0.3 * Math.sin((clamp(seconds / pullTime) * Math.PI) / 2)
          const depth = 1 - speedZ * travel
          place.alpha = depth < 0.12 ? 0 : (1 - age / life) * 1.6
          place.x = centerX + (x * squeeze + speedX * travel) / depth
          place.y = centerY + (y * squeeze + speedY * travel + 130 * age * age) / depth
          place.size = (size * (1 + 0.9 * travel)) / depth
          place.angle = spin * travel
        },
      }
    }),
  }
}

/** The characters build the answer in huge letters, which then fly at the player. */
const word: Create = (stage, starts, size) => {
  const spriteFor = createSprites()
  const { points, gap } = wordPoints(stage)
  const centerX = stage.width / 2
  const centerY = stage.box.y + stage.box.height / 2
  // From left to right, so that no character has to cross the whole screen
  const order = starts.toSorted((a, b) => a.x - b.x)
  return {
    duration: WORD_END + 0.9,
    shade: (seconds) => 0.72 * clamp(seconds / 0.4) * clamp((WORD_END + 0.5 - seconds) / 0.5),
    particles: points.map((point, index) => {
      const start = order[Math.floor((index / points.length) * order.length)]
      const targetX = centerX + point.x
      const targetY = centerY + point.y
      const delay = 0.05 + clamp((point.x / stage.width + 0.5) * 0.4) + Math.random() * 0.12
      const bend = spread(260)
      const spin = spread(7)
      const speedX = point.x * (0.6 + Math.random()) + spread(200)
      const speedY = point.y * 2 + spread(420)
      const speedZ = 0.3 + Math.random() * 0.75
      return {
        sprite: spriteFor(start.char, sparkOr(start.color, 0.12)),
        move(seconds, place) {
          const flight = overshoot(clamp((seconds - delay) / 0.65))
          const arc = Math.sin(clamp(flight) * Math.PI) * bend
          const leave = Math.max(0, seconds - WORD_END)
          const travel = 1 - Math.exp(-leave * 3)
          const depth = 1 - speedZ * travel
          // A bright bump runs along the finished word
          const bump = Math.max(0, 1 - Math.abs(targetX - (seconds - 0.95) * 2.2 * stage.width) / 110)
          place.x = mix(start.x, targetX, flight) + arc * 0.4 + (speedX * travel) / depth
          place.y = mix(start.y, targetY, flight) + arc - bump * 14 + (speedY * travel) / depth
          place.size = (mix(size, gap * 1.75, clamp(flight)) * (1 + bump * 0.5)) / depth
          place.angle = spin * (1 - clamp(flight)) + spin * travel * 0.4
          place.alpha = depth < 0.12 ? 0 : 1 - leave / 0.85
        },
      }
    }),
  }
}

/** A tornado sweeps the characters up and off the screen. */
const vortex: Create = ({ box, height, width, power }, starts, size) => {
  const spriteFor = createSprites()
  const centerX = box.x + box.width / 2
  const top = -height * 0.1
  const reach = Math.min(width * 0.45, 460) * (0.8 + power * 0.3)
  return {
    duration: 2.6,
    shade: (seconds) => 0.35 * clamp(seconds / 0.4) * clamp((2.3 - seconds) / 0.7),
    particles: starts.map((start) => {
      const level = Math.random()
      const targetY = mix(height * 1.02, top, level)
      const radius = 30 + reach * level ** 1.5 * (0.75 + Math.random() * 0.4)
      const turn = Math.random() * Math.PI * 2
      const speed = 11 - level * 5
      const delay = ((start.y - box.y) / box.height) * 0.35
      const spin = spread(5)
      return {
        sprite: spriteFor(start.char, sparkOr(start.color, 0.35)),
        move(seconds, place) {
          const join = smooth(clamp((seconds - delay) / 0.75))
          const leave = Math.max(0, seconds - 1.55)
          const angle = turn + seconds * speed
          const wide = radius * (1 + leave * 1.3)
          const sway = Math.sin(seconds * 3 + level * 4) * 40 * level
          const depth = 1 - Math.sin(angle) * Math.min(0.5, wide / 900) * join
          place.x = mix(start.x, centerX + sway + (Math.cos(angle) * wide) / depth, join)
          place.y = mix(start.y, targetY + Math.sin(angle) * wide * 0.16, join) - leave ** 2 * 900
          place.size = (size * (1 + 0.7 * join)) / depth
          place.angle = spin * join * seconds
          place.alpha = Math.min(1, 1.5 - depth * 0.6) * clamp((2.6 - seconds) / 0.5)
        },
      }
    }),
  }
}

/** The picture splits into rockets that go off all over the screen. */
const fireworks: Create = ({ box, width, height, power }, starts, size) => {
  const spriteFor = createSprites()
  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2
  const reach = Math.min(300, width * 0.42) * (0.8 + power * 0.4)
  const last = FIREWORKS[FIREWORKS.length - 1].time
  return {
    duration: last + 1.6,
    shade: (seconds) => 0.4 * clamp(seconds / 0.4) * clamp((last + 1.4 - seconds) / 0.7),
    particles: starts.map((start, index) => {
      const rocket = FIREWORKS[index % FIREWORKS.length]
      const lag = Math.random() * 0.13
      const launch = rocket.time - 0.42
      const direction = Math.random() * Math.PI * 2
      const lift = Math.random() * 2 - 1
      const flat = Math.sqrt(1 - lift * lift)
      const far = reach * (Math.random() < 0.25 ? 0.5 : 0.9 + Math.random() * 0.15)
      const life = 0.8 + Math.random() * 0.7
      const spin = spread(6)
      const color = sparkOr(start.color, 0.3, SPARKS[1 + (index % FIREWORKS.length) % 3])
      return {
        sprite: spriteFor(start.char, color),
        move(seconds, place) {
          const gather = smooth(clamp(seconds / Math.max(0.12, launch)))
          const flight = clamp((seconds - launch - lag) / 0.42)
          const age = Math.max(0, seconds - rocket.time - lag * 0.3)
          const travel = 1 - Math.exp(-age * 4)
          const depth = 1 - lift * 0.45 * travel
          const packed = flight > 0 ? 0.04 : mix(1, 0.3, gather)
          const eased = 1 - (1 - flight) ** 2
          place.x =
            mix(centerX + (start.x - centerX) * packed, rocket.x * width, eased) +
            (Math.cos(direction) * flat * far * travel) / depth
          place.y =
            mix(centerY + (start.y - centerY) * packed, rocket.y * height, eased) +
            (Math.sin(direction) * flat * far * travel) / depth +
            120 * age * age
          place.size = (size * (1 + 0.5 * travel)) / depth
          place.angle = spin * travel
          // Characters twinkle before they go out
          const twinkle = age > 0.45 && Math.sin(seconds * 40 + direction * 9) < -0.3 ? 0.25 : 1
          place.alpha = (1 - age / life) * 1.7 * twinkle
        },
      }
    }),
  }
}

// The small shows for fewer points. Each one starts from the picture and ends as the picture.
const SMALL_TIME = 2
const smallShade = (seconds: number) => 0.94 * calm(seconds)
/** 0 at both ends of a small show, and 1 in between. */
const calm = (seconds: number) => smooth(clamp(seconds / 0.35)) * smooth(clamp((SMALL_TIME - seconds) / 0.45))

type Bend = (place: Place, seconds: number, share: number) => void

/** `plan` gets a character from the middle of the picture, from -1 to 1, and tells how it moves. */
const small =
  (plan: (x: number, y: number, unit: number, power: number) => Bend): Create =>
  ({ box, power }, starts, size) => {
    const spriteFor = createSprites()
    const unit = box.width / 2
    const centerX = box.x + unit
    const centerY = box.y + unit
    return {
      duration: SMALL_TIME,
      shade: smallShade,
      particles: starts.map((start) => {
        const bend = plan((start.x - centerX) / unit, (start.y - centerY) / unit, unit, power)
        return {
          sprite: spriteFor(start.char, sparkOr(start.color, 0.1 * power)),
          move(seconds, place) {
            const share = calm(seconds)
            place.x = start.x
            place.y = start.y
            place.size = size
            place.angle = 0
            place.alpha = share
            bend(place, seconds, share)
          },
        }
      }),
    }
  }

/** The characters gather into a heart that beats. */
const heart = small((x, y, unit, power) => {
  const turn = Math.random() * Math.PI * 2
  const fill = Math.sqrt(0.25 + Math.random() * 0.75)
  const heartX = ((16 * Math.sin(turn) ** 3) / 19) * fill
  const heartY =
    (-(13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) / 19) * fill
  return (place, seconds, share) => {
    const beat = 1 + 0.16 * (0.5 + power / 2) * Math.max(0, Math.sin(seconds * 11)) ** 3
    place.x += (heartX * beat - x) * unit * share
    place.y += (heartY * beat - y) * unit * share
  }
})

/** The characters fly around the answer like a ring around a planet. */
const orbit = small((x, y, unit, power) => {
  const turn = Math.random() * Math.PI * 2
  const radius = 0.76 + Math.random() * 0.2
  const speed = 2.5 + power * 3
  return (place, seconds, share) => {
    const angle = turn + seconds * speed
    const near = 1 + 0.45 * Math.sin(angle)
    place.x += (Math.cos(angle) * radius - x) * unit * share
    place.y += (Math.sin(angle) * radius * 0.42 + Math.cos(angle) * 0.25 - y) * unit * share
    place.size *= mix(1, near, share)
    place.alpha *= mix(1, 0.35 + near * 0.6, share)
  }
})

/** The picture spins like a tossed coin. */
const coin = small((x, y, unit, power) => {
  const turns = power > 0.6 ? 3 : 2
  return (place, seconds) => {
    const done = clamp(seconds / (SMALL_TIME - 0.25))
    const angle = smooth(done) * turns * Math.PI * 2
    const depth = 1 - Math.sin(angle) * x * 0.35
    place.x += ((Math.cos(angle) * x) / depth - x) * unit
    place.y += (y / depth - y - 0.22 * Math.sin(done * Math.PI)) * unit
    place.size /= depth
  }
})

/** The characters jump up from below and rain back. */
const fountain = small((x, y, unit, power) => {
  const side = spread(0.85)
  const delay = Math.random() * 0.5
  const lift = 0.9 + Math.random() * (0.4 + power * 0.6)
  const spin = spread(6)
  return (place, seconds, share) => {
    const flight = ((seconds + delay) * 1.15) % 1
    place.x += (side * flight - x) * unit * share
    place.y += (0.95 - 4 * lift * flight * (1 - flight) - y) * unit * share
    place.angle = spin * flight * share
  }
})

/** Rings run through the picture as through water. */
const ripple = small((x, y, unit, power) => {
  const far = Math.hypot(x, y)
  return (place, seconds, share) => {
    const wave = Math.sin(far * 9 - seconds * 11) * share * (0.5 + power / 2)
    place.x += x * wave * unit * 0.14
    place.y += (y * 0.14 - 0.05) * wave * unit
    place.size *= 1 + wave * 0.55
  }
})

/** The picture melts, drips down and freezes back. */
const melt = small((x, y, unit, power) => {
  const drip = 0.5 + 0.5 * Math.sin(x * 14 + Math.sin(x * 31) * 2)
  return (place, seconds, share) => {
    const fall = Math.sin(clamp(seconds / SMALL_TIME) * Math.PI) ** 2 * (0.5 + power * 0.7)
    place.y += Math.min(0.95 - y, fall * (0.25 + drip) * (1.2 + y * 0.5)) * unit * share
    place.x += Math.sin(seconds * 7 + y * 6) * 0.025 * unit * share
  }
})

const SHOWS: Record<Effect, Create> = {
  explosion,
  word,
  vortex,
  fireworks,
  heart,
  orbit,
  coin,
  fountain,
  ripple,
  melt,
}

/** Points that cover the letters of the word, around its center, in screen pixels. */
function wordPoints({ word, width, height }: Stage) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const font = '800 120px "Onest Variable", "Segoe UI", sans-serif'
  const text = word.toUpperCase()
  context.font = font
  canvas.width = Math.ceil(context.measureText(text).width) + 8
  canvas.height = 130
  context.font = font
  context.textBaseline = 'middle'
  context.fillText(text, 4, 68)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  const inked = (x: number, y: number) =>
    data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] > 127

  let ink = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] > 127) ink++
  const step = Math.sqrt(ink / WORD_POINTS)
  const scale = Math.min((Math.min(width, 1300) * 0.92) / canvas.width, (height * 0.42) / 120)
  const points: { x: number; y: number }[] = []
  for (let x = step / 2; x < canvas.width; x += step) {
    for (let y = step / 2; y < canvas.height; y += step) {
      if (!inked(x, y)) continue
      points.push({ x: (x - canvas.width / 2) * scale, y: (y - canvas.height / 2) * scale })
    }
  }
  return { points, gap: step * scale }
}

function sparkOr(color: string, share: number, spark?: string): string {
  if (Math.random() >= share) return color
  return spark ?? SPARKS[Math.floor(Math.random() * SPARKS.length)]
}

/** Each colored character is drawn once and then reused as an image. */
function createSprites() {
  const sprites = new Map<string, HTMLCanvasElement>()
  return (char: string, color: string) => {
    const key = char + color
    const known = sprites.get(key)
    if (known) return known
    const canvas = document.createElement('canvas')
    canvas.width = SPRITE
    canvas.height = SPRITE
    const context = canvas.getContext('2d')!
    context.font = `700 ${GLYPH}px Consolas, "Cascadia Mono", Menlo, monospace`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = color
    context.fillText(char, SPRITE / 2, SPRITE / 2)
    sprites.set(key, canvas)
    return canvas
  }
}

export const spriteScale = (size: number) => size / GLYPH

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const mix = (from: number, to: number, share: number) => from + (to - from) * share
const smooth = (share: number) => share * share * (3 - 2 * share)
const spread = (range: number) => (Math.random() * 2 - 1) * range

/** Eases out and goes slightly too far before it settles. */
const overshoot = (share: number) => 1 + 2.2 * (share - 1) ** 3 + 1.2 * (share - 1) ** 2
