import { useEffect, useState } from 'react'
import { AsciiPicture } from './AsciiPicture'
import { GUESSES, REVEAL_COLUMNS, ROUNDS } from './game'
import { CATEGORIES } from './pictures'
import type { Category } from './pictures'
import { currentLook } from './wave'

const DEMO = ['parrot', 'strawberry', 'butterfly', 'guitar', 'watermelon']
const DEMO_COLUMNS = [...GUESSES.map((guess) => guess.columns), REVEAL_COLUMNS, REVEAL_COLUMNS]
const DEMO_STEP = 1500

type StartProps = {
  ramp: string
  category: Category | null
  onCategory: (category: Category | null) => void
  onStart: () => void
}

export function Start({ ramp, category, onCategory, onStart }: StartProps) {
  const [step, setStep] = useState(3)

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
        word={DEMO[Math.floor(step / DEMO_COLUMNS.length) % DEMO.length]}
        ramp={ramp}
        columns={DEMO_COLUMNS[step % DEMO_COLUMNS.length]}
      />
      <p className="intro">
        Name the picture in one word. Every wrong guess zooms out and shows more characters. You
        get {GUESSES.length} guesses, and early ones score more.
      </p>
      <div className="tabs" role="group" aria-label="Category">
        {[null, ...CATEGORIES].map((name) => (
          <button
            key={name ?? 'all'}
            type="button"
            aria-pressed={category === name}
            onClick={() => onCategory(name)}
          >
            {name ?? 'All'}
          </button>
        ))}
      </div>
      <button type="button" className="go" onClick={onStart}>
        Play {ROUNDS} rounds
      </button>
      <footer>
        Drawings: <a href="https://github.com/microsoft/fluentui-emoji">Fluent Emoji</a> (MIT) and{' '}
        <a href="https://game-icons.net">game-icons.net</a> (CC BY 3.0)
      </footer>
    </main>
  )
}
