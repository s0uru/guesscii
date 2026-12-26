import { PICTURES } from './pictures'
import type { Category, Picture } from './pictures'

export const ROUNDS = 10
export const HINT_COST = 200

/** Characters per line and points for each guess in a round. */
export const GUESSES = [
  { columns: 10, points: 1000 },
  { columns: 14, points: 850 },
  { columns: 20, points: 700 },
  { columns: 28, points: 550 },
  { columns: 42, points: 400 },
  { columns: 70, points: 250 },
]
export const REVEAL_COLUMNS = 120

export type Verdict = 'right' | 'close' | 'wrong'

const answersFor = ({ word, synonyms }: Picture) => [word, ...synonyms]
const KNOWN = new Set(PICTURES.flatMap(answersFor))

export function drawPictures(category: Category | null): Picture[] {
  const pool = PICTURES.filter((picture) => !category || picture.category === category)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, ROUNDS)
}

export function pointsFor(guess: number, hint: boolean): number {
  return GUESSES[guess].points - (hint ? HINT_COST : 0)
}

/** Ignores case and spaces, and forgives one typo in longer words. */
export function judge(guess: string, picture: Picture): Verdict {
  const typed = normalize(guess)
  const answers = answersFor(picture)
  if (answers.includes(typed)) return 'right'
  if (KNOWN.has(typed)) return 'wrong'
  const mistakes = Math.min(
    ...answers.map((answer) => distance(typed, answer) - (answer.length >= 5 ? 1 : 0)),
  )
  if (mistakes <= 0) return 'right'
  return mistakes === 1 && typed.length > 3 ? 'close' : 'wrong'
}

export function hintFor({ word }: Picture): string {
  return word[0].toUpperCase() + ' _'.repeat(word.length - 1)
}

export function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z]/g, '')
}

function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, swap)
    }
    previous = current
  }
  return previous[b.length]
}
