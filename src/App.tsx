import { useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { Background } from './Background'
import { Burst } from './Burst'
import { ClickPop } from './ClickPop'
import { drawPictures } from './game'
import type { Category, Picture } from './pictures'
import { loadMode, MODES, saveMode } from './modes'
import { loadBest, saveBest } from './record'
import { Results } from './Results'
import { Room } from './Room'
import { Rounds } from './Rounds'
import { Start } from './Start'
import { useScreenWave } from './useScreenWave'
import { startWave } from './wave'
import type { Win } from './win'

type View =
  | { name: 'start' }
  | { name: 'game'; pictures: Picture[] }
  | { name: 'results'; pictures: Picture[]; points: number[]; record: boolean }

// Big windows show the old computer. Phones have no space for it, so they get the liquid drops.
const wide = matchMedia('(min-width: 821px) and (min-height: 480px)')
const hasWebgl = document.createElement('canvas').getContext('webgl2') !== null

function subscribeWide(update: () => void) {
  wide.addEventListener('change', update)
  return () => wide.removeEventListener('change', update)
}

export default function App() {
  const retro = useSyncExternalStore(subscribeWide, () => wide.matches) && hasWebgl
  const [view, setView] = useState<View>({ name: 'start' })
  const [category, setCategory] = useState<Category | null>(null)
  const [best, setBest] = useState(() => loadBest(null))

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

  function chooseCategory(next: Category | null) {
    setCategory(next)
    setBest(loadBest(next))
  }

  function start() {
    setView({ name: 'game', pictures: drawPictures(category) })
  }

  function finish(pictures: Picture[], points: number[]) {
    const score = points.reduce((sum, value) => sum + value, 0)
    const record = score > best
    if (record) {
      setBest(score)
      saveBest(category, score)
    }
    setView({ name: 'results', pictures, points, record })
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
          {(best > 0 || retro) && <p>Best {best || '–'}</p>}
        </header>
        {view.name === 'start' && (
          <Start ramp={ramp} category={category} onCategory={chooseCategory} onStart={start} />
        )}
        {view.name === 'game' && (
          <Rounds
            ramp={ramp}
            pictures={view.pictures}
            onWin={setWin}
            onFinish={(points) => finish(view.pictures, points)}
          />
        )}
        {view.name === 'results' && (
          <Results {...view} onAgain={start} onLeave={() => setView({ name: 'start' })} />
        )}
      </div>
    </div>
  )
}
