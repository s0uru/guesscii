import { PICTURES } from './pictures'
import type { Picture } from './pictures'

export const ROUNDS = 10

const DAY = 864e5
/** The day of game number 1. */
const FIRST_DAY = Date.UTC(2026, 11, 26) / DAY
/** How many days pass before a picture can come back. */
const CYCLE = Math.floor(PICTURES.length / ROUNDS)

/** The number of today's game. It changes at midnight on the clock of the player. */
export function today(): number {
  const now = new Date()
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY - FIRST_DAY + 1
}

export function untilTomorrow(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()
}

/**
 * The same pictures for everyone on that day. All pictures are shuffled once per cycle and dealt
 * out day by day, so changing the list in pictures.ts changes the pictures of every day.
 */
export function picturesOf(day: number): Picture[] {
  const cycle = Math.floor((day - 1) / CYCLE)
  const random = seeded(cycle + 1)
  const pool = [...PICTURES]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const start = (day - 1 - cycle * CYCLE) * ROUNDS
  return pool.slice(start, start + ROUNDS)
}

/** Random numbers that are the same on every computer (mulberry32). */
function seeded(seed: number): () => number {
  let state = Math.imul(seed, 0x9e3779b9)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32
  }
}
