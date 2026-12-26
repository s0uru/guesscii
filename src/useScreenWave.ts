import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { MODES } from './modes'
import { currentRings } from './wave'

const css = (color: number[]) => `rgb(${color.join(' ')})`

/**
 * The wave of a new character set also crosses the screen of the old computer. Everything on it
 * keeps the old ink until the front gets there. The front itself is .screen::before in index.css.
 */
export function useScreenWave(screenRef: RefObject<HTMLElement | null>, mode: number, retro: boolean) {
  useLayoutEffect(() => {
    const screen = screenRef.current!
    const all = [...screen.querySelectorAll<HTMLElement>('*')]
    const clear = () => {
      for (const element of [screen, ...all]) element.style.removeProperty('--ink')
      screen.style.setProperty('--wave-display', 'none')
    }
    const wave = currentRings().at(-1)
    if (!retro || !wave) {
      clear()
      return
    }

    const old = css(MODES.find(({ ramp }) => ramp === wave.previous)!.color)
    const ink = css(wave.color)
    const frame = screen.getBoundingClientRect()
    let waiting = all.map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return { element, distance: Math.hypot(x + width / 2 - wave.x, y + height / 2 - wave.y) }
    })
    for (const { element } of waiting) {
      // During a quick second change, some already have a color of their own
      if (!element.style.getPropertyValue('--ink')) element.style.setProperty('--ink', old)
    }
    // The glass itself keeps the old color, and the wave paints the new one over it
    screen.style.setProperty('--ink', old)
    screen.style.setProperty('--wave-display', 'block')
    screen.style.setProperty('--wave-x', `${wave.x - frame.x}px`)
    screen.style.setProperty('--wave-y', `${wave.y - frame.y}px`)
    screen.style.setProperty('--wave-ink', ink)

    let request = 0
    const loop = () => {
      const ring = currentRings().find(({ start }) => start === wave.start)
      if (!ring) {
        clear()
        return
      }
      screen.style.setProperty('--wave-radius', `${ring.radius}px`)
      screen.style.setProperty('--wave-power', String(ring.strength))
      waiting = waiting.filter(({ element, distance }) => {
        if (distance > ring.radius) return true
        element.style.setProperty('--ink', ink)
        return false
      })
      request = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(request)
  }, [screenRef, mode, retro])
}
