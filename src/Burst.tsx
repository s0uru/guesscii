import { useEffect, useRef } from 'react'
import { loadDrawing } from './drawings'
import { createShow, SPRITE, spriteScale } from './effects'
import { calmMotion } from './win'
import type { Win } from './win'

/** After a right answer, the characters of the picture fly over it, or over the whole screen for all the points. */
export function Burst({ win, ramp }: { win: Win | null; ramp: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rampRef = useRef(ramp)

  useEffect(() => {
    rampRef.current = ramp
  }, [ramp])

  useEffect(() => {
    if (!win || calmMotion()) return
    const canvas = canvasRef.current!
    const context = canvas.getContext('2d')!
    let request = 0
    let cancelled = false

    async function run({ word, effect, big, power, box }: Win) {
      const drawing = await loadDrawing(word)
      if (cancelled) return
      const { clientWidth: width, clientHeight: height } = canvas
      const ramp = rampRef.current
      const show = createShow(effect, { drawing, word, ramp, power, box, width, height })
      const scale = Math.min(devicePixelRatio, 1.5)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const place = { x: 0, y: 0, size: 0, angle: 0, alpha: 0 }
      const start = performance.now()

      const loop = (now: number) => {
        const seconds = Math.max(0, now - start) / 1000
        context.reset()
        context.clearRect(0, 0, canvas.width, canvas.height)
        if (seconds >= show.duration) return
        const shade = show.shade(seconds)
        if (!big) {
          // Small shows stay on the picture and hide it for a moment
          const { x, y, width: side } = box
          const edge = side * 0.05
          context.setTransform(scale, 0, 0, scale, 0, 0)
          context.beginPath()
          context.rect(x - edge, y - edge, side + edge * 2, side + edge * 2)
          context.clip()
          context.filter = `blur(${edge * scale}px)`
          context.fillStyle = `rgb(5 5 5 / ${shade})`
          context.fillRect(x, y, side, side)
          context.filter = 'none'
        } else if (shade > 0) {
          context.fillStyle = `rgb(5 5 5 / ${shade})`
          context.fillRect(0, 0, canvas.width, canvas.height)
        }

        for (const { sprite, move } of show.particles) {
          move(seconds, place)
          if (place.alpha <= 0) continue
          const size = spriteScale(place.size) * scale
          const sin = Math.sin(place.angle) * size
          const cos = Math.cos(place.angle) * size
          context.setTransform(cos, sin, -sin, cos, place.x * scale, place.y * scale)
          context.globalAlpha = Math.min(1, place.alpha)
          context.drawImage(sprite, -SPRITE / 2, -SPRITE / 2)
        }
        request = requestAnimationFrame(loop)
      }
      request = requestAnimationFrame(loop)
    }

    void run(win)
    return () => {
      cancelled = true
      cancelAnimationFrame(request)
      context.reset()
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [win])

  return <canvas ref={canvasRef} className="burst" aria-hidden="true" />
}
