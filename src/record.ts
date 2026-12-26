import type { Category } from './pictures'

const keyFor = (category: Category | null) => `guesscii:${category ?? 'all'}`

export function loadBest(category: Category | null): number {
  try {
    return Number(localStorage.getItem(keyFor(category))) || 0
  } catch {
    return 0
  }
}

export function saveBest(category: Category | null, score: number) {
  try {
    localStorage.setItem(keyFor(category), String(score))
  } catch {
    // Without storage the record lasts until the page is closed
  }
}
