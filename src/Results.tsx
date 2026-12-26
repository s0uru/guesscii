import { CountUp } from './CountUp'
import { drawingUrl } from './drawings'
import type { Picture } from './pictures'

type ResultsProps = {
  pictures: Picture[]
  points: number[]
  record: boolean
  onAgain: () => void
  onLeave: () => void
}

export function Results({ pictures, points, record, onAgain, onLeave }: ResultsProps) {
  const score = points.reduce((sum, value) => sum + value, 0)
  return (
    <main className="results">
      <h2>
        <CountUp value={score} from={0} /> points
      </h2>
      <p className="results-text">
        You got {points.filter(Boolean).length} of {pictures.length} pictures.
        {record && ' That is your new best!'}
      </p>
      <ol className="cards">
        {pictures.map((picture, index) => (
          <li
            key={picture.word}
            className={points[index] ? '' : 'missed'}
            style={{ animationDelay: `${150 + index * 80}ms` }}
          >
            <img src={drawingUrl(picture.word)} alt="" />
            <span>{picture.word}</span>
            <span>{points[index] ? `+${points[index]}` : 'missed'}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="go" autoFocus onClick={onAgain}>
        Play again
      </button>
      <div className="help">
        <button type="button" onClick={onLeave}>
          Change category
        </button>
      </div>
    </main>
  )
}
