import { calmMotion } from './win'

const TIME = 3000
// The front is sharp and white-hot, and a long colored trail fades behind it
const FRONT_WIDTH = 34
const TRAIL_WIDTH = 230
const HOT_WIDTH = 30
const SCRAMBLE_WIDTH = 14

/** How a character at some place looks while a wave passes. */
type Look = { ramp: string; light: number; color: number[]; hot: number; scramble: boolean }
export type LookAt = (x: number, y: number) => Look

/**
 * A new character set spreads over the page in a circle from the pressed button. The picture and
 * the background both ask here, so the wave crosses them as one. Positions are in screen pixels.
 */
type Wave = { x: number; y: number; start: number; previous: string; ramp: string; color: number[] }
let waves: Wave[] = []

export function startWave(
  x: number,
  y: number,
  previous: string,
  { ramp, color }: { ramp: string; color: number[] },
) {
  if (calmMotion() || previous === ramp) return
  waves.push({ x, y, start: performance.now(), previous, ramp, color })
}

export type Ring = {
  x: number
  y: number
  radius: number
  start: number
  /** The characters outside the ring and inside it. */
  previous: string
  ramp: string
  color: number[]
  strength: number
}

/** The waves on the page right now, from the oldest. */
export function currentRings(): Ring[] {
  const now = performance.now()
  waves = waves.filter((wave) => now - wave.start < TIME)
  return waves.map(({ x, y, start, previous, ramp, color }) => {
    const age = Math.max(0, now - start) / TIME
    const farthest = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const radius = (1 - (1 - age) ** 2) * (farthest + FRONT_WIDTH)
    return { x, y, radius, start, previous, ramp, color, strength: Math.min(1, (1 - age) * 2.5) }
  })
}

/** Null when no wave is on the page. */
export function currentLook(): LookAt | null {
  const rings = currentRings()
  if (!rings.length) return null

  const oldest = waves[0].previous
  const look: Look = { ramp: oldest, light: 0, color: rings[0].color, hot: 0, scramble: false }

  return (x, y) => {
    look.ramp = oldest
    look.light = 0
    look.hot = 0
    look.scramble = false
    // Later waves run over the earlier ones
    for (const ring of rings) {
      const offset = Math.hypot(x - ring.x, y - ring.y) - ring.radius
      if (offset < 0) look.ramp = ring.ramp
      const far = Math.abs(offset)
      if (far < SCRAMBLE_WIDTH) look.scramble = true
      const light = 1 - far / (offset < 0 ? TRAIL_WIDTH : FRONT_WIDTH)
      if (light > 0 && light * light * ring.strength > look.light) {
        look.light = light * light * ring.strength
        look.color = ring.color
        look.hot = Math.max(0, 1 - far / HOT_WIDTH) * ring.strength
      }
    }
    return look
  }
}

export const randomChar = (ramp: string) => ramp[Math.floor(Math.random() * ramp.length)]
