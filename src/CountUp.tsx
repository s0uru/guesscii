import { useEffect, useRef, useState } from 'react'
import { calmMotion } from './win'

const TIME = 900

/** A number that runs up to its new value. */
export function CountUp({ value, from = value }: { value: number; from?: number }) {
  const [shown, setShown] = useState(from)
  const shownRef = useRef(from)

  useEffect(() => {
    const first = calmMotion() ? value : shownRef.current
    const start = performance.now()
    let request = 0
    const loop = (now: number) => {
      const age = Math.min(1, Math.max(0, now - start) / TIME)
      shownRef.current = Math.round(first + (value - first) * (1 - (1 - age) ** 3))
      setShown(shownRef.current)
      if (age < 1) request = requestAnimationFrame(loop)
    }
    request = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(request)
  }, [value])

  return shown
}
