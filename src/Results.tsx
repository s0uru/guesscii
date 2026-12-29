import { useEffect, useState } from 'react'
import { CountUp } from './CountUp'
import { today, untilTomorrow } from './daily'
import { drawingUrl } from './drawings'
import { MAX_SCORE } from './game'
import type { Picture } from './pictures'
import { scoreOf } from './record'
import type { Round, Stats } from './record'
import { share, shareText } from './share'
import { hasWorld, sendResult } from './world'
import type { World } from './world'

const SHARE_TEXT = { idle: 'Share', shared: 'Share', copied: 'Copied!', failed: 'Could not copy' }

type ResultsProps = {
  day: number
  pictures: Picture[]
  rounds: Round[]
  stats: Stats
  onNewDay: () => void
  onReplay: () => void
}

export function Results({ day, pictures, rounds, stats, onNewDay, onReplay }: ResultsProps) {
  const score = scoreOf(rounds)
  const [world, setWorld] = useState<World | Error>()
  const [shared, setShared] = useState<keyof typeof SHARE_TEXT>('idle')

  useEffect(() => {
    if (!hasWorld) return
    let current = true
    sendResult(day, rounds.map(({ points }) => points ?? 0)).then(
      (result) => current && setWorld(result),
      (error: Error) => current && setWorld(error),
    )
    return () => {
      current = false
    }
  }, [day, rounds])

  return (
    <main className="results">
      <h2>
        <CountUp value={score} from={0} />
        <small>/{MAX_SCORE}</small>
      </h2>
      <dl className="own">
        {(
          [
            ['Streak', stats.streak],
            ['Played', stats.played],
            ['Best', stats.best],
          ] as const
        ).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ol className="cards">
        {pictures.map(({ word }, index) => {
          const { points, wrong } = rounds[index]
          return (
            <li
              key={word}
              className={points ? '' : 'missed'}
              style={{ animationDelay: `${150 + index * 80}ms` }}
            >
              <img src={drawingUrl(word)} alt="" />
              <span>{word}</span>
              <span className="won-points" title={points ? `Guess ${wrong.length + 1}` : undefined}>
                {points ? `+${points}` : 'missed'}
              </span>
            </li>
          )
        })}
      </ol>
      {hasWorld && <Everyone world={world} score={score} />}
      <button
        type="button"
        className="go"
        autoFocus
        onClick={async () => setShared(await share(shareText(day, rounds)))}
      >
        <span aria-live="polite">{SHARE_TEXT[shared]}</span>
      </button>
      <Next day={day} onNewDay={onNewDay} onReplay={onReplay} />
    </main>
  )
}

/** How all players did today, with the place of this one. */
function Everyone({ world, score }: { world: World | Error | undefined; score: number }) {
  if (world instanceof Error) {
    // The reason helps to find out what is wrong when a player sends a picture of it
    return <p className="everyone">Today's average could not be loaded ({world.message}).</p>
  }
  if (!world) return <p className="everyone">Counting today's players...</p>
  const { players, average, spread } = world
  const own = Math.min(spread.length - 1, Math.floor((score / MAX_SCORE) * spread.length))
  const most = Math.max(...spread)
  const step = MAX_SCORE / spread.length
  return (
    <section className="everyone" aria-label="Everyone today">
      <p>
        <strong>{players.toLocaleString('en')}</strong> {players === 1 ? 'player' : 'players'} today
        <br />
        Average <strong>{average.toLocaleString('en')}</strong>
      </p>
      <ol className="spread">
        {spread.map((count, index) => (
          <li
            key={index}
            className={index === own ? 'mine' : ''}
            title={`${index * step}–${(index + 1) * step} points: ${count}`}
            aria-label={`${index * step} to ${(index + 1) * step} points: ${count}${index === own ? ', you are here' : ''}`}
          >
            <i style={{ height: `${(count / most) * 100}%` }} />
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Counts down to the next pictures, then lets the player start them. */
function Next({ day, onNewDay, onReplay }: Pick<ResultsProps, 'day' | 'onNewDay' | 'onReplay'>) {
  const [left, setLeft] = useState(untilTomorrow)

  useEffect(() => {
    const timer = setInterval(() => setLeft(untilTomorrow()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (today() !== day) {
    return (
      <div className="next">
        <button type="button" onClick={onNewDay}>
          Play today's pictures
        </button>
      </div>
    )
  }
  const seconds = Math.floor(left / 1000)
  const time = [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':')
  return (
    <p className="next">
      Next pictures in <time>{time}</time>
      {/* Only on the own computer, for trying changes: players get one game a day */}
      {import.meta.env.DEV && (
        <button type="button" onClick={onReplay}>
          Play again (test)
        </button>
      )}
    </p>
  )
}
