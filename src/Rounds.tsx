import { useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { AsciiPicture } from './AsciiPicture'
import { CountUp } from './CountUp'
import { GUESSES, HINT_COST, hintFor, judge, normalize, pointsFor, REVEAL_COLUMNS } from './game'
import type { Picture } from './pictures'
import { Pop } from './Pop'
import type { PopInfo } from './Pop'
import { scoreOf } from './record'
import type { Round } from './record'
import { calmMotion, nextEffect, randomSmallEffect, revealDelay } from './win'
import type { Win } from './win'

// Stops a double Enter from skipping the revealed picture
const NEXT_DELAY = 500
const SKIPPED = '–'
const NEW: Round = { wrong: [], hint: false }
const SHAKE = [0, -6, 5, -3, 2, 0].map((x) => ({ translate: `${x}px` }))

type RoundsProps = {
  ramp: string
  pictures: Picture[]
  /** What was already played today. */
  saved: Round[]
  /** Called after every guess, so that a reload does not give new guesses. */
  onSave: (rounds: Round[]) => void
  onWin: (win: Win | null) => void
  onFinish: () => void
}

export function Rounds({ ramp, pictures, saved, onSave, onWin, onFinish }: RoundsProps) {
  const [rounds, setRounds] = useState(() => (saved.length && saved.at(-1)!.points === undefined ? saved : [...saved, NEW]))
  const round = rounds.length - 1
  const { wrong, hint, points } = rounds[round]
  const [guess, setGuess] = useState('')
  const [message, setMessage] = useState('')
  const [reveal, setReveal] = useState<number>()
  const [pop, setPop] = useState<PopInfo | null>(null)
  const mainRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const endedRef = useRef(0)

  const picture = pictures[round]
  const over = points !== undefined
  const lastRound = round === pictures.length - 1
  const lastGuess = wrong.length >= GUESSES.length - 1
  const score = scoreOf(rounds)
  const columns = over ? REVEAL_COLUMNS : GUESSES[wrong.length].columns

  function update(change: Partial<Round>) {
    const next = [...rounds.slice(0, -1), { ...rounds[round], ...change }]
    setRounds(next)
    onSave(next)
  }

  function endRound(won: number, missed = wrong) {
    endedRef.current = performance.now()
    update({ wrong: missed, points: won })
    setGuess(picture.word)
    setMessage(won ? `Yes, ${picture.word}! +${won}` : `It was ${picture.word}.`)
    setReveal(0)
    const box = boxRef.current!.getBoundingClientRect()
    if (won) {
      const power = won / GUESSES[0].points
      const big = won === GUESSES[0].points
      const effect = big ? nextEffect() : randomSmallEffect()
      setReveal(revealDelay(effect))
      onWin({ word: picture.word, effect, big, power, box })
      // One celebration already spells the word
      setPop({ text: effect === 'word' && !calmMotion() ? '' : `${picture.word}!`, points: won, box })
    } else {
      setPop({ text: picture.word, points: 0, box })
    }
  }

  function miss(word: string) {
    const missed = [...wrong, word]
    setGuess('')
    setMessage('')
    if (!calmMotion()) mainRef.current!.animate(SHAKE, { duration: 380, easing: 'ease-out' })
    if (lastGuess) endRound(0, missed)
    else update({ wrong: missed })
  }

  function next() {
    if (performance.now() - endedRef.current < NEXT_DELAY) return
    onWin(null)
    setPop(null)
    setReveal(undefined)
    if (lastRound) {
      onFinish()
      return
    }
    setRounds([...rounds, NEW])
    setGuess('')
    setMessage('')
  }

  function submit(event: SyntheticEvent) {
    event.preventDefault()
    inputRef.current!.focus({ preventScroll: true })
    if (over) {
      next()
      return
    }
    const typed = guess.trim()
    if (!normalize(typed)) return
    const verdict = judge(typed, picture)
    if (verdict === 'right') endRound(pointsFor(wrong.length, hint))
    else if (verdict === 'close') setMessage('So close! Check the spelling, this one is free.')
    else miss(typed)
  }

  const status = message || (hint ? hintFor(picture) : '')
  const worth = over ? points : pointsFor(wrong.length, hint)

  return (
    <>
      <main ref={mainRef} className={points ? 'won' : ''}>
        <p className="facts">
          <span>
            Round {round + 1} of {pictures.length}
          </span>
          <span className="worth">Guess: {worth} pts</span>
          <span className="score">
            <CountUp value={score} /> pts
          </span>
        </p>
        <AsciiPicture word={picture.word} columns={columns} ramp={ramp} reveal={reveal} boxRef={boxRef} />
        <ol className="guesses" aria-label="Guesses">
          {GUESSES.map(({ columns: count }, index) => (
            <li
              key={count}
              className={index < wrong.length ? 'wrong' : index === wrong.length && !over ? 'now' : ''}
            >
              <span>{wrong[index] ?? count}</span>
            </li>
          ))}
        </ol>
        <p className={hint && !message ? 'status hint' : 'status'} role="status">
          <span key={status}>{status}</span>
        </p>
        <form autoComplete="off" onSubmit={submit}>
          <input
            ref={inputRef}
            id="guess"
            value={guess}
            readOnly={over}
            autoFocus
            maxLength={30}
            placeholder="One word"
            aria-label="Your guess"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(event) => setGuess(event.target.value)}
          />
          <button type="submit" className="go">
            {over ? (lastRound ? 'Results' : 'Next') : 'Guess'}
          </button>
        </form>
        <div className="help">
          <button type="button" disabled={over} onClick={() => miss(SKIPPED)}>
            {lastGuess ? 'Give up' : 'Skip a guess'}
          </button>
          <button
            type="button"
            disabled={over || hint}
            onClick={() => {
              update({ hint: true })
              setMessage('')
            }}
          >
            Hint, −{HINT_COST} pts
          </button>
        </div>
      </main>
      {pop && <Pop {...pop} />}
    </>
  )
}
