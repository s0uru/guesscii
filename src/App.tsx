import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { Background } from './Background'
import { Burst } from './Burst'
import { ClickPop } from './ClickPop'
import { picturesOf, today } from './daily'
import { loadMode, MODES, saveMode } from './modes'
import { countGame, isDone, loadRounds, loadStats, saveRounds, scoreOf } from './record'
import type { Round } from './record'
import { Results } from './Results'
import { Room } from './Room'
import { Rounds } from './Rounds'
import { Start } from './Start'
import { useScreenWave } from './useScreenWave'
import { startWave } from './wave'
import type { Win } from './win'
import { sendAndForget } from './world'

// Big windows show the old computer. Phones have no space for it, so they get the liquid drops.
const wide = matchMedia('(min-width: 821px) and (min-height: 480px)')
const hasWebgl = document.createElement('canvas').getContext('webgl2') !== null

function subscribeWide(update: () => void) {
  wide.addEventListener('change', update)
  return () => wide.removeEventListener('change', update)
}

export default function App() {
  const retro = useSyncExternalStore(subscribeWide, () => wide.matches) && hasWebgl
  const [day, setDay] = useState(today)
  const pictures = useMemo(() => picturesOf(day), [day])
  const [rounds, setRounds] = useState(() => loadRounds(day))
  const [stats, setStats] = useState(() => loadStats(day))
  const [view, setView] = useState<'start' | 'game' | 'results'>(isDone(rounds) ? 'results' : 'start')

  const [mode, setMode] = useState(loadMode)
  const [hovered, setHovered] = useState<number | null>(null)
  const { ramp } = MODES[mode]
  const [win, setWin] = useState<Win | null>(null)

  const screenRef = useRef<HTMLDivElement>(null)
  useScreenWave(screenRef, mode, retro)

  function chooseMode(next: number, button: Element) {
    const { x, y, width, height } = button.getBoundingClientRect()
    startWave(x + width / 2, y + height / 2, ramp, MODES[next])
    setMode(next)
    saveMode(next)
  }

  function openDay() {
    const next = today()
    setDay(next)
    setRounds(loadRounds(next))
    setStats(loadStats(next))
  }

  function start() {
    // The page may have been open since yesterday
    openDay()
    setView('game')
  }

  function replay() {
    saveRounds(day, [])
    start()
  }

  function save(next: Round[]) {
    setRounds(next)
    saveRounds(day, next)
    if (!isDone(next)) return
    setStats(countGame(day, scoreOf(next)))
    // Right after the last picture, for players who leave without opening the results.
    // The results send it again, which also helps when this one fails.
    sendAndForget(day, next.map(({ points }) => points ?? 0))
  }

  return (
    <div className={retro ? 'app retro' : 'app'} style={{ '--ink': `rgb(${MODES[mode].color.join(' ')})` } as CSSProperties}>
      {retro ? <Room mode={mode} hovered={hovered} win={win} /> : <Background ramp={ramp} win={win} />}
      <Burst ramp={ramp} win={win} />
      <ClickPop ramp={ramp} />
      <div className="tabs modes" role="group" aria-label="Characters">
        {MODES.map(({ name, sample, color }, index) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-pressed={mode === index}
            onPointerEnter={() => setHovered(index)}
            onPointerLeave={() => setHovered(null)}
            onClick={(event) => chooseMode(index, event.currentTarget)}
            onMouseDown={(event) => event.preventDefault()}
          >
            <span aria-hidden="true" style={{ color: `rgb(${color.join(' ')})` }}>
              {sample}
            </span>
            {name}
          </button>
        ))}
      </div>
      <div ref={screenRef} className="screen">
        <header>
          <h1>Guesscii</h1>
          {(stats.best > 0 || retro) && <p>Best {stats.best || '–'}</p>}
        </header>
        {view === 'start' && (
          <Start
            ramp={ramp}
            day={day}
            pictures={pictures}
            streak={stats.streak}
            begun={rounds.length > 0}
            onStart={start}
          />
        )}
        {view === 'game' && (
          <Rounds
            ramp={ramp}
            pictures={pictures}
            saved={rounds}
            onSave={save}
            onWin={setWin}
            onFinish={() => setView('results')}
          />
        )}
        {view === 'results' && (
          <Results day={day} pictures={pictures} rounds={rounds} stats={stats} onNewDay={start} onReplay={replay} />
        )}
      </div>
    </div>
  )
}
