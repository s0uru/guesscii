import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'

export type PopInfo = {
  /** Empty when the celebration itself spells the word. */
  text: string
  /** 0 when the round was lost. */
  points: number
  box: DOMRect
}

/** When a round ends, the answer pops up in huge letters over the picture and then goes away. */
export function Pop({ text, points, box }: PopInfo) {
  const width = Math.min(innerWidth, 1100)
  const style: CSSProperties = {
    left: box.x + box.width / 2,
    top: box.y + box.height / 2,
    fontSize: Math.min(120, (width * 1.35) / Math.max(text.length, 4)),
  }
  // Outside the screen of the old computer, so that it stays above the flying characters
  return createPortal(
    <div className={points ? 'pop' : 'pop lost'} style={style} aria-hidden="true">
      {!points && <em>It was</em>}
      {text && <strong>{text}</strong>}
      {points > 0 && <em>+{points}</em>}
    </div>,
    document.querySelector('.app')!,
  )
}
