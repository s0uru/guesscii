import { useEffect, useState } from 'react'
import { AsciiPicture } from './AsciiPicture'
import { ROUNDS } from './daily'
import { GUESSES, REVEAL_COLUMNS } from './game'
import type { Picture } from './pictures'
import { currentLook } from './wave'

const DEMO = ['parrot', 'strawberry', 'butterfly', 'guitar', 'watermelon', 'rainbow']
const DEMO_COLUMNS = [...GUESSES.map((guess) => guess.columns), REVEAL_COLUMNS, REVEAL_COLUMNS]
const DEMO_STEP = 1500

type StartProps = {
  ramp: string
  day: number
  pictures: Picture[]
  streak: number
  begun: boolean
  onStart: () => void
}

export function Start({ ramp, day, pictures, streak, begun, onStart }: StartProps) {
  const [step, setStep] = useState(3)
  // The demo must not give away a picture of the day
  const demo = DEMO.filter((word) => pictures.every((picture) => picture.word !== word))

  // The demo waits while a wave changes the characters
  useEffect(() => {
    const timer = setInterval(() => {
      if (!currentLook()) setStep((current) => current + 1)
    }, DEMO_STEP)
    return () => clearInterval(timer)
  }, [])

  return (
    <main className="start">
      <AsciiPicture
        word={demo[Math.floor(step / DEMO_COLUMNS.length) % demo.length]}
        ramp={ramp}
        columns={DEMO_COLUMNS[step % DEMO_COLUMNS.length]}
      />
      <p className="intro">
        Name the picture in one word. Every wrong guess zooms out and shows more characters. You
        get {GUESSES.length} guesses, and early ones score more.
      </p>
      <p className="today">
        <strong>Game #{day}</strong>
        <span>{ROUNDS} new pictures every day, the same for everyone.</span>
        {streak > 0 && (
          <span>
            Your streak: {streak} {streak === 1 ? 'day' : 'days'}
          </span>
        )}
      </p>
      <button type="button" className="go" onClick={onStart}>
        {begun ? 'Continue' : "Play today's game"}
      </button>
      <footer>
        Drawings: <a href="https://github.com/microsoft/fluentui-emoji">Fluent Emoji</a> (MIT)
      </footer>
    </main>
  )
}
