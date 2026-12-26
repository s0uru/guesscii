import type { Ring } from './wave'

type Color = number[]
export type Pointer = { x: number; y: number; strength: number }

// Every drop wanders around its own home. The homes cover the screen evenly.
const COUNT = 26
const WANDER = 0.17
// The drop of the pointer holds the drops around it: they turn towards it, slow down and go along,
// until they are too far from home and let go
const HOLD_RADIUS = 360
const HOLD = 0.8
const HOLD_GAP = 125
const HOLD_SPEED = 90
const LET_GO = 0.24

// Speeds in pixels per second
const CRUISE = 80
// New drops and drops that a wave has moved float this slowly, and get back to CRUISE over CALM seconds
const SLOW = 32
const CALM = 14
const PUSH_SPEED = 80
// How long a wave carries a drop that stays on the screen, in seconds
const CARRY = 4
// Only drops this close to the edge leave the screen, as a part of its size
const LEAVE = 0.12
/** Rises and falls softly while `left` runs from `time` down to 0. */
const swell = (left: number, time: number) => Math.sin((Math.PI * left) / time) ** 2

// How quickly a drop takes up a new speed. Big ones are heavier.
const AGILITY = 1.1
// How long a drop stays away after a wave has pushed it off the screen, in seconds
const REST = 0.5

type Drop = {
  x: number
  y: number
  speedX: number
  speedY: number
  /** The speed it is changing to, itself changing softly, so no push starts with a jerk. */
  aimX: number
  aimY: number
  radius: number
  weight: number
  color: Color
  /** Drifting, pushed off the screen by a wave, or waiting outside. */
  state: 'drift' | 'pushed' | 'away'
  pushX: number
  pushY: number
  carry: number
  /** When it last came in or was moved by a wave. */
  calmed: number
  back: number
  wave: number
}

/** Drops with a mass. A wave pushes them softly. Those near the edge leave, and new ones float in. */
export function createDrops(colors: Color[]) {
  const paths = Array.from({ length: COUNT }, (_, index) => ({
    homeX: (0.06 + index * 0.7549) % 1,
    homeY: (0.3 + index * 0.5698) % 1,
    size: 0.07 + 0.075 * ((index * 0.618 + 0.2) % 1) ** 1.5,
    rateX: 0.3 + 0.3 * ((index * 0.381) % 1),
    rateY: 0.25 + 0.3 * ((index * 0.724) % 1),
    turnX: index * 2.4,
    turnY: index * 1.7 + 0.6,
  }))
  const drops: Drop[] = paths.map((_, index) => ({
    x: NaN,
    y: NaN,
    speedX: 0,
    speedY: 0,
    aimX: 0,
    aimY: 0,
    radius: 0,
    weight: 1,
    color: colors[index % colors.length],
    state: 'drift',
    pushX: 0,
    pushY: 0,
    carry: 0,
    calmed: -CALM,
    back: 0,
    wave: 0,
  }))
  let clock = 0
  let lastX = NaN
  let lastY = NaN

  /** Moves everything by `step` seconds. `phase` says how far along their paths the homes are. */
  return (
    step: number,
    phase: number,
    rush: number,
    width: number,
    height: number,
    pointer: Pointer,
    rings: Ring[],
  ): Drop[] => {
    clock += step
    const unit = Math.sqrt(width * height)
    const known = !Number.isNaN(lastX) && step > 0
    const pointerX = known ? Math.max(-300, Math.min(300, (pointer.x - lastX) / step)) : 0
    const pointerY = known ? Math.max(-300, Math.min(300, (pointer.y - lastY) / step)) : 0
    lastX = pointer.x
    lastY = pointer.y

    drops.forEach((drop, index) => {
      const path = paths[index]
      drop.radius = path.size * unit
      const targetX = (path.homeX + WANDER * Math.sin(phase * path.rateX + path.turnX)) * width
      const targetY = (path.homeY + WANDER * Math.sin(phase * path.rateY + path.turnY)) * height
      if (Number.isNaN(drop.x)) {
        drop.x = targetX
        drop.y = targetY
      }

      for (const ring of rings) {
        if (ring.start <= drop.wave || drop.state === 'away') continue
        const awayX = drop.x - ring.x
        const awayY = drop.y - ring.y
        const distance = Math.hypot(awayX, awayY) || 1
        if (distance > ring.radius + drop.radius * 0.5) continue
        drop.wave = ring.start
        drop.pushX = awayX / distance
        drop.pushY = awayY / distance
        drop.carry = CARRY
        drop.calmed = clock
        const aheadX = drop.x + drop.pushX * LEAVE * unit
        const aheadY = drop.y + drop.pushY * LEAVE * unit
        const leaves = aheadX < 0 || aheadX > width || aheadY < 0 || aheadY > height
        if (leaves) drop.state = 'pushed'
      }

      if (drop.state === 'pushed') {
        const outside =
          drop.x < -drop.radius ||
          drop.x > width + drop.radius ||
          drop.y < -drop.radius ||
          drop.y > height + drop.radius
        if (outside) {
          drop.state = 'away'
          drop.back = clock + REST + Math.random() * 6
        }
      }

      if (drop.state === 'away') {
        if (clock < drop.back) return
        // A new drop: it comes from another side, in another color
        const along = Math.random()
        const side = (index + Math.floor(clock)) % 4
        const gap = drop.radius * 1.05
        drop.x = side === 0 ? -gap : side === 1 ? width + gap : along * width
        drop.y = side === 2 ? -gap : side === 3 ? height + gap : along * height
        drop.speedX = 0
        drop.speedY = 0
        drop.aimX = 0
        drop.aimY = 0
        drop.carry = 0
        drop.calmed = clock
        drop.color = colors[Math.floor(Math.random() * colors.length)]
        drop.state = 'drift'
      }

      const lightness = 0.11 / path.size
      let wantedX: number
      let wantedY: number
      let held = 0
      if (drop.state === 'pushed') {
        wantedX = drop.pushX * PUSH_SPEED * lightness
        wantedY = drop.pushY * PUSH_SPEED * lightness
      } else {
        wantedX = (targetX - drop.x) * 0.45
        wantedY = (targetY - drop.y) * 0.45
        const speed = Math.hypot(wantedX, wantedY)
        const calm = Math.min(1, (clock - drop.calmed) / CALM)
        const limit = (SLOW + (CRUISE - SLOW) * calm * calm) * (1 + rush)
        if (speed > limit) {
          wantedX *= limit / speed
          wantedY *= limit / speed
        }
        const towardX = pointer.x - drop.x
        const towardY = pointer.y - drop.y
        const distance = Math.hypot(towardX, towardY) || 1
        const fromHome = Math.hypot(targetX - drop.x, targetY - drop.y) / (LET_GO * unit)
        held =
          HOLD *
          pointer.strength *
          Math.exp(-((distance / HOLD_RADIUS) ** 4)) *
          Math.exp(-(fromHome ** 4))
        const pull = Math.max(-0.4, Math.min(1, (distance - HOLD_GAP) / 130)) * HOLD_SPEED
        wantedX += ((towardX / distance) * pull + pointerX * 0.8 - wantedX) * held
        wantedY += ((towardY / distance) * pull + pointerY * 0.8 - wantedY) * held
        if (drop.carry > 0) {
          const share = swell(drop.carry, CARRY)
          wantedX += (drop.pushX * PUSH_SPEED * lightness - wantedX) * share
          wantedY += (drop.pushY * PUSH_SPEED * lightness - wantedY) * share
          drop.carry -= step
        }
      }
      const change = 1 - Math.exp(-step * AGILITY * (lightness + held))
      const aim = 1 - Math.exp(-step * AGILITY * (2.5 + held * 2))
      drop.aimX += (wantedX - drop.aimX) * aim
      drop.aimY += (wantedY - drop.aimY) * aim
      drop.speedX += (drop.aimX - drop.speedX) * change
      drop.speedY += (drop.aimY - drop.speedY) * change
      drop.x += drop.speedX * step
      drop.y += drop.speedY * step
    })
    return drops.filter((drop) => drop.state !== 'away')
  }
}

// The drop of the pointer flies away for this long, in seconds, and then returns
const FLIGHT = 3.4
const FLIGHT_SPEED = 130
const RETURN_SPEED = 70

/** How far a wave has pushed the drop of the pointer away from the pointer. */
export function createPushedPointer() {
  const offset = { x: 0, y: 0 }
  let speedX = 0
  let speedY = 0
  let aimX = 0
  let aimY = 0
  let pushX = 0
  let pushY = 0
  let left = 0
  let wave = 0

  return (step: number, width: number, pointer: Pointer, rings: Ring[]) => {
    for (const ring of rings) {
      if (ring.start <= wave) continue
      const awayX = pointer.x + offset.x - ring.x
      const awayY = pointer.y + offset.y - ring.y
      const distance = Math.hypot(awayX, awayY)
      if (distance > ring.radius) continue
      wave = ring.start
      left = FLIGHT
      // On the pressed button itself there is no way out, so it goes to the nearer side
      const near = distance < 90
      pushX = near ? (pointer.x < width / 2 ? -0.94 : 0.94) : awayX / distance
      pushY = near ? 0.34 : awayY / distance
    }
    left = Math.max(0, left - step)
    const distance = Math.hypot(offset.x, offset.y) || 1
    const back = Math.min(RETURN_SPEED, distance * 0.8) / distance
    const share = swell(left, FLIGHT)
    const wantedX = pushX * FLIGHT_SPEED * share - offset.x * back * (1 - share)
    const wantedY = pushY * FLIGHT_SPEED * share - offset.y * back * (1 - share)
    const aim = 1 - Math.exp(-step * 6)
    const change = 1 - Math.exp(-step * 3)
    aimX += (wantedX - aimX) * aim
    aimY += (wantedY - aimY) * aim
    speedX += (aimX - speedX) * change
    speedY += (aimY - speedY) * change
    offset.x += speedX * step
    offset.y += speedY * step
    return offset
  }
}
