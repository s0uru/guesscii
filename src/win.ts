export type BigEffect = 'word' | 'vortex' | 'fireworks' | 'explosion'
export type SmallEffect = 'heart' | 'orbit' | 'coin' | 'fountain' | 'ripple' | 'melt'
export type Effect = BigEffect | SmallEffect

/** A right answer. Every new object starts a celebration. */
export type Win = {
  word: string
  effect: Effect
  /** All the points: the show takes the whole screen. Else it stays on the picture. */
  big: boolean
  /** From 0 to 1, bigger for early guesses. */
  power: number
  /** Where the picture is on the screen. */
  box: DOMRect
}

const EFFECTS: BigEffect[] = ['word', 'vortex', 'fireworks', 'explosion']
let wins = 0

/** Takes turns, so two right answers in a row never look the same. */
export const nextEffect = () => EFFECTS[wins++ % EFFECTS.length]

const SMALL_EFFECTS: SmallEffect[] = ['heart', 'orbit', 'coin', 'fountain', 'ripple', 'melt']
let lastSmall: SmallEffect | null = null

/** A random one, but never the same twice in a row. */
export function randomSmallEffect(): SmallEffect {
  const others = SMALL_EFFECTS.filter((effect) => effect !== lastSmall)
  lastSmall = others[Math.floor(Math.random() * others.length)]
  return lastSmall
}

/** Where the fireworks go off, in fractions of the screen, and when, in seconds. */
export const FIREWORKS = [
  { x: 0.2, y: 0.3, time: 0.5 },
  { x: 0.8, y: 0.24, time: 0.68 },
  { x: 0.5, y: 0.16, time: 0.9 },
  { x: 0.14, y: 0.66, time: 1.08 },
  { x: 0.86, y: 0.62, time: 1.24 },
]

/** When the big word made of characters flies apart, in seconds. */
export const WORD_END = 1.9

/** How long the whole picture waits for the celebration before it appears, in milliseconds. */
export const revealDelay = (effect: Effect) =>
  ({ explosion: 350, word: 1900, vortex: 1700, fireworks: 1600 })[effect as BigEffect] ?? 1450

export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
