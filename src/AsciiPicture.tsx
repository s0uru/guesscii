import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { createArrival, createReveal, createUnfold, renderAscii } from './ascii'
import { averageColor, loadDrawing } from './drawings'
import { currentLook } from './wave'
import { calmMotion } from './win'

const UNFOLD_TIME = 1400
// The shake after a wrong guess comes first
const UNFOLD_DELAY = 220
const REVEAL_TIME = 1200
const ARRIVE_TIME = 1500
const FRAME_INTERVAL = 1000 / 40

type AsciiPictureProps = {
  word: string
  columns: number
  ramp: string
  /** Set when the round is over: how long the whole picture waits before it appears. */
  reveal?: number
  boxRef?: RefObject<HTMLDivElement | null>
}

/**
 * Shows the picture as characters, with a glow in its own color. A new picture
 * settles in from the top while the one before it fades. When the columns grow, each of them unfolds into smaller ones. A new character set
 * comes with the wave that crosses the page. At the end of a round the whole picture opens from the middle.
 */
export function AsciiPicture({ word, columns, ramp, reveal, boxRef }: AsciiPictureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shownRef = useRef({ word: '', columns: 0 })

  useEffect(() => {
    const shown = shownRef.current
    let request = 0
    let cancelled = false

    async function show() {
      const drawing = await loadDrawing(word)
      if (cancelled) return
      const canvas = canvasRef.current!
      const arriving = shown.word !== word
      const from = arriving ? columns : shown.columns
      shown.word = word
      canvas.parentElement!.style.setProperty('--glow', averageColor(drawing))
      if (calmMotion()) {
        shown.columns = columns
        renderAscii(drawing, canvas, columns, ramp)
        return
      }

      let previous: HTMLCanvasElement | null = null
      if (arriving && shown.columns) {
        previous = document.createElement('canvas')
        previous.width = canvas.width
        previous.height = canvas.height
        previous.getContext('2d')!.drawImage(canvas, 0, 0)
      }
      const renderArrival = arriving && createArrival(drawing, columns, ramp, previous)
      const opening = !arriving && reveal !== undefined && from !== columns
      const unfolding = !arriving && !opening && from !== columns
      const renderReveal = opening && createReveal(drawing, from, columns, ramp)
      const renderUnfold = unfolding && createUnfold(drawing, from, columns, ramp)
      const time = arriving ? ARRIVE_TIME : opening ? REVEAL_TIME : UNFOLD_TIME
      const start = performance.now() + (opening ? reveal : unfolding ? UNFOLD_DELAY : 0)
      let last = -Infinity
      const loop = (now: number) => {
        const age = Math.min(1, Math.max(0, now - start) / time)
        // A new picture comes in the new characters right away
        const lookAt = arriving ? null : currentLook()
        const moving = lookAt !== null || (age < 1 && (arriving || from !== columns))
        if (moving) request = requestAnimationFrame(loop)
        if (moving && !((renderUnfold || renderArrival) && age < 1) && now - last < FRAME_INTERVAL - 2) return
        last = now
        if (renderReveal && age < 1) {
          renderReveal(canvas, age)
          return
        }
        if (renderUnfold && age < 1) {
          if (age > 0.5) shown.columns = columns
          renderUnfold(canvas, age)
          return
        }
        shown.columns = columns
        if (renderArrival && age < 1) renderArrival(canvas, age)
        else renderAscii(drawing, canvas, columns, ramp, lookAt)
      }
      request = requestAnimationFrame(loop)
    }

    void show()
    return () => {
      cancelled = true
      cancelAnimationFrame(request)
    }
  }, [word, columns, ramp, reveal])

  return (
    <div ref={boxRef} className="picture">
      <canvas ref={canvasRef} role="img" aria-label="Picture made of characters" />
    </div>
  )
}
