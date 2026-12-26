import { GUESSES, MAX_SCORE } from './game'
import { scoreOf } from './record'
import type { Round } from './record'

const ADDRESS = 'https://s0uru.github.io/guesscii/'

/** The result in colored squares, one row per picture, without the answers. */
export function shareText(day: number, rounds: Round[]): string {
  const rows = rounds.map(({ wrong, hint, points }) => {
    const squares = GUESSES.map((_, index) =>
      index < wrong.length ? '🟥' : index === wrong.length && points ? '🟩' : '⬛',
    )
    return squares.join('') + (hint ? ' 💡' : '')
  })
  return [`Guesscii #${day}: ${scoreOf(rounds)}/${MAX_SCORE}`, ...rows, ADDRESS].join('\n')
}

/** Opens the share sheet on phones and copies the text on computers. */
export async function share(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared'
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
