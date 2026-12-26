import { ROUNDS } from './daily'

/** One picture of the day. The points are there when its round is over, and 0 means missed. */
export type Round = { wrong: string[]; hint: boolean; points?: number }

export type Stats = { played: number; best: number; streak: number; lastDay: number }

const GAME = 'guesscii:today'
const STATS = 'guesscii:record'
const PLAYER = 'guesscii:player'

export const isDone = (rounds: Round[]) =>
  rounds.length === ROUNDS && rounds.every(({ points }) => points !== undefined)

export const scoreOf = (rounds: Round[]) => rounds.reduce((sum, { points }) => sum + (points ?? 0), 0)

export function loadRounds(day: number): Round[] {
  const saved = load<{ day: number; rounds: Round[] }>(GAME)
  return saved?.day === day ? saved.rounds : []
}

export function saveRounds(day: number, rounds: Round[]) {
  save(GAME, { day, rounds })
}

/** The streak is over when a whole day was skipped. */
export function loadStats(day: number): Stats {
  const stats = load<Stats>(STATS) ?? { played: 0, best: 0, streak: 0, lastDay: -Infinity }
  return stats.lastDay >= day - 1 ? stats : { ...stats, streak: 0 }
}

export function countGame(day: number, score: number): Stats {
  const stats = loadStats(day)
  if (stats.lastDay === day) return stats
  const next = {
    played: stats.played + 1,
    best: Math.max(stats.best, score),
    streak: stats.streak + 1,
    lastDay: day,
  }
  save(STATS, next)
  return next
}

/** A random name, so that nobody is counted twice. It says nothing about the player. */
export function playerId(): string {
  const saved = load<string>(PLAYER)
  if (saved) return saved
  const id = crypto.randomUUID()
  save(PLAYER, id)
  return id
}

function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Without storage the game lasts until the page is closed
  }
}
