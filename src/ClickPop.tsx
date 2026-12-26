import { useEffect, useRef } from 'react'
import { randomChar } from './wave'
import { calmMotion } from './win'

const DROPS = 8
const SWELL = 110
const BREAK = 380

/** A little bubble that swells and bursts into characters where the player clicks. Only for a mouse, not for touch. */
export function ClickPop({ ramp }: { ramp: string }) {
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (calmMotion()) return
    const box = boxRef.current!
    const add = (text: string, x: number, y: number, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const element = document.createElement('i')
      element.textContent = text
      element.style.left = `${x}px`
      element.style.top = `${y}px`
      box.append(element)
      const animation = element.animate(frames, { fill: 'both', ...options })
      const remove = () => element.remove()
      animation.finished.then(remove, remove)
    }

    const click = ({ clientX: x, clientY: y, pointerType }: PointerEvent) => {
      if (pointerType !== 'mouse') return
      add(
        '',
        x,
        y,
        [
          { scale: 0.2, opacity: 1, easing: 'ease-out' },
          { scale: 1, opacity: 1, offset: 0.7 },
          { scale: 1.35, opacity: 0 },
        ],
        { duration: SWELL * 1.4 },
      )
      const turn = Math.random() * Math.PI
      for (let i = 0; i < DROPS; i++) {
        const angle = turn + ((i + Math.random() * 0.5) / DROPS) * Math.PI * 2
        const far = 22 + Math.random() * 16
        const at = (share: number, fall: number) =>
          `${Math.cos(angle) * far * share}px ${Math.sin(angle) * far * share + fall}px`
        add(
          randomChar(ramp),
          x,
          y,
          [
            { translate: at(0.4, 0), scale: 1, opacity: 1, easing: 'ease-out' },
            { translate: at(1, 8), scale: 0.3, opacity: 0 },
          ],
          { duration: BREAK, delay: SWELL, fill: 'forwards' },
        )
      }
    }
    window.addEventListener('pointerdown', click)
    return () => window.removeEventListener('pointerdown', click)
  }, [ramp])

  return <div ref={boxRef} className="click-pop" aria-hidden="true" />
}
